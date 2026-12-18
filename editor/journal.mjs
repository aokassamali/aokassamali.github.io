import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractFrontmatter, parseFrontmatter } from '@astrojs/markdown-remark';
import { z } from 'astro/zod';
import { files, logCount, postFields, slug } from '../src/journal.mjs';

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

function readDraft(id) {
  const source = readFileSync(join(drafts, id + '.md'), 'utf8');
  const { frontmatter, content } = parseFrontmatter(source);
  const date = frontmatter.date instanceof Date ? frontmatter.date.toISOString().slice(0, 10) : frontmatter.date;
  return {
    id, slug: slug(id), ...postFields.parse({ ...frontmatter, date }),
    body: content.replace(/^\r?\n(\r?\n)?/, '').replace(/\r?\n$/, ''),
    revision: createHash('sha256').update(source).digest('hex'),
  };
}

export function listDrafts() {
  return files(drafts).map(readDraft).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function changeDraft(input, publish) {
  mkdirSync(drafts, { recursive: true });
  const ids = files(drafts);
  const previous = ids.includes(input.id) ? readDraft(input.id) : null;
  if ((input.id || publish) && (!previous || previous.revision !== input.revision)) {
    return { error: 'This draft changed elsewhere. Copy your edits before reloading.' };
  }
  if (publish) {
    if (!previous.body.trim()) return { error: 'Write the post before adding it to the site.' };
    const target = join(writing, previous.id + '.md');
    if (existsSync(target)) return { error: 'A published post already uses that filename.' };
    renameSync(join(drafts, previous.id + '.md'), target);
    return { id: slug(previous.id) };
  }

  const fields = postFields.safeParse({ title: input.title, date: input.date, topics: input.topics });
  if (!fields.success || typeof input.body !== 'string') {
    return { error: 'Check the title, date and topic names.' };
  }
  const { title, date, topics } = fields.data;
  const base = slug(title).slice(0, 72).replace(/-$/, '') || 'post';
  let id = previous?.id ?? base;
  if (!previous) {
    for (let n = 2; ids.includes(id) || existsSync(join(writing, id + '.md')); n++) id = base + '-' + n;
  }
  const lines = ['---', 'title: ' + JSON.stringify(title), 'date: ' + date, 'topics: ' + JSON.stringify(topics)];
  if (previous?.minutes) lines.push('minutes: ' + previous.minutes);
  const source = [...lines, '---', '', input.body, ''].join('\n');
  const path = join(drafts, id + '.md');
  if (previous) {
    const temp = path + '.tmp';
    writeFileSync(temp, source, { flag: 'wx' });
    renameSync(temp, path);
  } else {
    writeFileSync(path, source, { flag: 'wx' });
  }
  return readDraft(id);
}
