import { z } from 'astro/zod';
import { existsSync, readdirSync } from 'node:fs';

export function files(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter((file) => file.isFile() && file.name.endsWith('.md') && !file.name.startsWith('.'))
    .map((file) => file.name.slice(0, -3));
}

export function logCount() {
  return files('content/log').filter((id) => !id.startsWith('_')).length;
}

export const postFields = z.strictObject({
  title: z.string().trim().min(1),
  project: z.string().trim().min(1).optional(),
  figures: z.record(z.string().regex(/^[\w.-]+\.svg$/), z.string().min(1)).optional(),
  date: z.iso.date(),
  topics: z.array(z.string().trim().refine((topic) => !!slug(topic), 'Give this topic a name.')).default([]),
  minutes: z.number().int().positive().optional(),
});

export function slug(value) {
  return value.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export function logId(file) {
  const match = /^(\d{4}-\d\d-\d\d)(?:-([1-9]\d*))?\.md$/.exec(file);
  if (!match || !z.iso.date().safeParse(match[1]).success) {
    throw new Error('Invalid date in content/log/' + file + '. Use YYYY-MM-DD.md or YYYY-MM-DD-2.md.');
  }
  return file.slice(0, -3);
}

export function formatDate(iso, year = true) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: year ? 'numeric' : undefined, timeZone: 'UTC',
  }).format(new Date(iso));
}
