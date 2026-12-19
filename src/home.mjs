import { z } from 'astro/zod';
import { webLink } from './library.mjs';

const text = z.string().trim().min(1);
const heading = text.regex(/^[^\r\n]+$/);

export const homeFields = z.strictObject({
  projects: heading,
  all_projects: heading,
  project_ids: z.array(text).refine(ids => new Set(ids).size === ids.length, 'Choose each project only once.'),
  log: heading,
  all_entries: heading,
  writing: heading,
  all_posts: heading,
  lately: heading,
});

export const latelyItems = z.array(z.strictObject({
  label: text, title: text, by: z.string().trim().nullish(),
  link: z.union([webLink, z.literal('')]).nullish(),
}));
