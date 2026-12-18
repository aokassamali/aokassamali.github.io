import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractFrontmatter, parseFrontmatter } from '@astrojs/markdown-remark';
import { parseDocument } from 'yaml';
import { files, slug } from '../src/journal.mjs';
import { projectFields } from '../src/projects.mjs';

const folder = join('content', 'projects');
const revision = (source) => createHash('sha256').update(source).digest('hex');

export function listProjects() {
  return files(folder).map((id) => {
    const source = readFileSync(join(folder, id + '.md'), 'utf8');
    const { frontmatter, content } = parseFrontmatter(source);
    return {
      id, ...projectFields.parse(frontmatter), revision: revision(source),
      body: content.replace(/^\r?\n(\r?\n)?/, '').replace(/\r?\n$/, ''),
    };
  }).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function saveProject(input) {
  const projects = listProjects();
  const previous = projects.find((project) => project.id === input.id);
  if (input.id && (!previous || previous.revision !== input.revision)) {
    return { error: 'This project changed elsewhere. Copy your edits before reloading.' };
  }
  const parsed = projectFields.safeParse({
    title: input.title, summary: input.summary, link: input.link, status: input.status,
    started: input.started || undefined, showcase: input.showcase,
    order: previous?.order ?? (projects.at(-1)?.order ?? 0) + 1,
  });
  if (!parsed.success || typeof input.body !== 'string' || typeof input.showcase !== 'boolean') {
    return { error: 'Check the title, start month, status and GitHub link.' };
  }
  if (parsed.data.link && projects.some((p) => p.id !== input.id && p.link &&
      p.link.replace(/\/$/, '').toLowerCase() === parsed.data.link.replace(/\/$/, '').toLowerCase())) {
    return { error: 'This repository is already listed. Choose the existing project to edit it.' };
  }

  const base = slug(parsed.data.title).slice(0, 72).replace(/-$/, '') || 'project';
  let id = previous?.id ?? base;
  if (!previous) {
    for (let n = 2; projects.some((project) => project.id === id); n++) id = base + '-' + n;
  }
  mkdirSync(folder, { recursive: true });
  const path = join(folder, id + '.md');
  const original = previous ? readFileSync(path, 'utf8') : '';
  if (previous && revision(original) !== input.revision) return { error: 'The project changed. Reload before saving.' };

  // Preserve the chart setting, comments and existing URL when a project is renamed.
  const doc = parseDocument(previous ? extractFrontmatter(original) : '{}');
  doc.contents.flow = false;
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value === undefined || (key === 'showcase' && value)) doc.delete(key);
    else if (value !== doc.get(key)) doc.set(key, value);
  }
  const source = '---\n' + doc.toString({ lineWidth: 0 }) + '---\n\n' + input.body + '\n';
  if (previous) {
    const temp = path + '.' + randomUUID() + '.tmp';
    writeFileSync(temp, source, { flag: 'wx' });
    renameSync(temp, path);
  } else {
    writeFileSync(path, source, { flag: 'wx' });
  }
  return { id, projects: listProjects() };
}
