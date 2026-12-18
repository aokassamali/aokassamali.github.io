import { getCollection } from 'astro:content';
import { fromHtml } from 'hast-util-from-html';
import { SKIP, visit } from 'unist-util-visit';
import { files, logCount } from './journal.mjs';

// Use the author's first paragraph without markup, margin notes or footnote numbers.
export function excerpt(html = '') {
  const tree = fromHtml(html, { fragment: true });
  const paragraph = tree.children.find((node) => node.type === 'element' && node.tagName === 'p');
  if (!paragraph) return '';
  let text = '';
  visit(paragraph, (node) => {
    if (node.type === 'element' && (node.properties.role === 'note' ||
        node.properties.ariaControls || node.tagName === 'annotation')) return SKIP;
    if (node.type === 'text') text += node.value;
  });
  return text.replace(/\s+/g, ' ').trim();
}

// Astro warns on every page if asked to read an empty collection.
export async function getProjects() {
  if (!files('content/projects').length) return [];
  const projects = await getCollection('projects', ({ data }) => data.showcase !== false);
  return projects.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

export async function getLog() {
  if (!logCount()) return [];
  const entries = await getCollection('log', ({ body }) => !!body?.trim());
  return entries.sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }));
}

export async function getPosts(includeDrafts = import.meta.env.DEV) {
  if (!files('content/writing').length && !(includeDrafts && files('content/writing/drafts').length)) return [];
  const posts = await getCollection('writing', ({ id }) => includeDrafts || !id.startsWith('drafts/'));
  return posts.sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id));
}
