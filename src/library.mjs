import { readFileSync } from 'node:fs';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
export const webLink = z.string().trim().refine((value) => {
  if (!/^https?:\/\/[^\s/]/i.test(value) || /[\s\\]/.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
}, 'Use an HTTP or HTTPS link without login details.');

export const entry = z.strictObject({
  url: webLink,
  type: z.enum(['paper', 'video', 'article', 'book']),
  title: text,
  by: text.optional(),
  subjects: z.array(text).optional(),
  note: text.optional(),
});

export const librarySchema = z.strictObject({
  filters: z.strictObject({ all: text, paper: text, video: text, article: text, book: text }),
  items: z.array(entry.extend({ date: z.iso.date() })),
});

export function readLibrary() {
  const file = 'content/library.json';
  const source = readFileSync(file, 'utf8');
  const data = librarySchema.parse(JSON.parse(source));
  return { file, source, data };
}

// Match common alternate links without rewriting the URL the reader will open.
export function identify(value) {
  const url = new URL(value);
  const host = url.hostname.replace(/^(www|m)\./, '');
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = host === 'youtu.be' ? url.pathname.slice(1) :
      url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    if (id) return { key: 'youtube:' + id, type: 'video', youtube: id };
  }
  const arxiv = host === 'arxiv.org'
    ? url.pathname.match(/^\/(?:abs|pdf|html)\/(.+?)(?:\.pdf)?\/?$/i)?.[1]
    : host === 'doi.org' && url.pathname.match(/^\/10\.48550\/arxiv\.(.+)$/i)?.[1];
  if (arxiv && /^(?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?$/i.test(arxiv)) {
    return { key: 'arxiv:' + arxiv, type: 'paper', arxiv };
  }
  let type = 'article';
  if (['youtube.com', 'youtu.be', 'vimeo.com', 'player.vimeo.com'].includes(host)) type = 'video';
  if (['arxiv.org', 'doi.org', 'dx.doi.org', 'openreview.net', 'semanticscholar.org', 'pubmed.ncbi.nlm.nih.gov'].includes(host)
      || /\.pdf$/i.test(url.pathname)) type = 'paper';
  if (['goodreads.com', 'books.google.com', 'openlibrary.org'].includes(host)) type = 'book';
  for (const name of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(name)) url.searchParams.delete(name);
  }
  return { key: url.href, type };
}

export function uniqueLinks(existing, links) {
  const seen = new Set(existing.map((item) => identify(item.url).key));
  const items = [];
  let invalid = 0;
  let duplicates = 0;
  for (const link of links) {
    if (!webLink.safeParse(link.url).success) {
      invalid++;
      continue;
    }
    const { key, type } = identify(link.url);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    items.push({ type, ...link });
  }
  return { items, invalid, duplicates };
}
