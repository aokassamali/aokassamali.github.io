import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractFrontmatter, parseFrontmatter } from '@astrojs/markdown-remark';
import { parseDocument } from 'yaml';
import { z } from 'astro/zod';
import { files, logCount, postFields, slug } from '../src/journal.mjs';
import { postFigures } from '../src/post-figures.mjs';

const writing = join('content', 'writing');
const drafts = join(writing, 'drafts');
const log = join('content', 'log');

export function addLog({ date, body }) {
  if (!z.iso.date().safeParse(date).success || typeof body !== 'string' || !body.trim()) {
    return { error: 'Choose a date and enter a note.' };
  }
  if (extractFrontmatter(body) !== undefined) {
    return { error: 'Start the log with your note. The date goes in the date field.' };
  }
  mkdirSync(log, { recursive: true });
  const sameDay = files(log).filter((id) => id === date || id.startsWith(date + '-'));
  const last = sameDay.reduce((n, id) => Math.max(n, Number(id.slice(11)) || 1), 0);
  const id = last ? date + '-' + (last + 1) : date;
  writeFileSync(join(log, id + '.md'), body + '\n', { flag: 'wx' });
  return { id, count: logCount() };
}

function readPost(id, folder = drafts) {
  const source = readFileSync(join(folder, id + '.md'), 'utf8');
  const { frontmatter, content } = parseFrontmatter(source);
  const date = frontmatter.date instanceof Date ? frontmatter.date.toISOString().slice(0, 10) : frontmatter.date;
  return {
    id, slug: slug(id), ...postFields.parse({ ...frontmatter, date }),
    body: content.replace(/^\r?\n(\r?\n)?/, '').replace(/\r?\n$/, ''),
    revision: createHash('sha256').update(source).digest('hex'),
  };
}

export function listDrafts() {
  return files(drafts).map(id => readPost(id)).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function publicPosts() {
  return files(writing).map(id => {
    const { title, project, revision, slug } = readPost(id, writing);
    return { id, title, project, revision, slug };
  });
}

function projectError(project) {
  if (!project) return;
  if (!files('content/projects').includes(project)) return 'Choose an existing project.';
  if (publicPosts().some(post => post.project === project)) return 'This project already links to a post. Unlink it in Projects first.';
}

// A post owns its project association. Changing a link never changes the post body.
export function linkPost({ id, revision, project }) {
  const post = publicPosts().find(item => item.id === id);
  if (!post || post.revision !== revision) return { error: 'This post changed. Reload before linking it.' };
  if (project !== null && (!project || post.project)) return { error: 'Choose an unlinked post.' };
  const error = projectError(project);
  if (error) return { error };
  const file = join(writing, post.id + '.md');
  const source = readFileSync(file, 'utf8');
  const doc = parseDocument(extractFrontmatter(source));
  if (project) doc.set('project', project);
  else doc.delete('project');
  const updated = '---\n' + doc.toString({ lineWidth: 0 }) + '---' + parseFrontmatter(source).content;
  const temp = file + '.tmp';
  writeFileSync(temp, updated, { flag: 'wx' });
  renameSync(temp, file);
  return publicPosts();
}

export function changeDraft(input, publish) {
  mkdirSync(drafts, { recursive: true });
  const ids = files(drafts);
  const previous = ids.includes(input.id) ? readPost(input.id) : null;
  if ((input.id || publish) && (!previous || previous.revision !== input.revision)) {
    return { error: 'This draft changed elsewhere. Copy your edits before reloading.' };
  }
  if (publish) {
    if (!previous.body.trim()) return { error: 'Write the post before adding it to the site.' };
    const error = projectError(previous.project);
    if (error) return { error };
    const target = join(writing, previous.id + '.md');
    if (existsSync(target)) return { error: 'A published post already uses that filename.' };
    renameSync(join(drafts, previous.id + '.md'), target);
    return { id: slug(previous.id) };
  }

  const fields = postFields.safeParse({ title: input.title, date: input.date, topics: input.topics,
    project: input.project === undefined ? previous?.project : input.project || undefined });
  if (!fields.success || typeof input.body !== 'string') {
    return { error: 'Check the title, date and topic names.' };
  }
  const { title, date, topics, project } = fields.data;
  let figures, body;
  try {
    ({ figures, body } = postFigures(input.body, input.figures ?? previous?.figures));
  } catch (error) { return { error: error.message }; }
  if (project && !files('content/projects').includes(project)) return { error: 'Choose an existing project.' };
  const base = slug(title).slice(0, 72).replace(/-$/, '') || 'post';
  let id = previous?.id ?? base;
  if (!previous) {
    for (let n = 2; ids.includes(id) || existsSync(join(writing, id + '.md')); n++) id = base + '-' + n;
  }
  const lines = ['---', 'title: ' + JSON.stringify(title), 'date: ' + date, 'topics: ' + JSON.stringify(topics)];
  if (project) lines.push('project: ' + JSON.stringify(project));
  if (figures) lines.push('figures: ' + JSON.stringify(figures));
  if (previous?.minutes) lines.push('minutes: ' + previous.minutes);
  const source = [...lines, '---', '', body, ''].join('\n');
  const path = join(drafts, id + '.md');
  if (previous) {
    const temp = path + '.tmp';
    writeFileSync(temp, source, { flag: 'wx' });
    renameSync(temp, path);
  } else {
    writeFileSync(path, source, { flag: 'wx' });
  }
  return readPost(id);
}
