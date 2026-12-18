import { getCollection } from 'astro:content';
import { files, logCount } from './journal.mjs';

// Astro warns on every page if asked to read an empty collection.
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
