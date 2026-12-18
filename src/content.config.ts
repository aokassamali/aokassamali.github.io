import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);

const settings = defineCollection({
  loader: glob({ base: './content', pattern: 'site.yaml' }),
  schema: z.strictObject({
    name: text,
    address: z.url(),
    email: z.email(),
    github: z.url(),
    linkedin: z.url(),
    first_chapter: z.number().int().min(1).max(6),
    tabs: z.array(z.enum(['log', 'writing', 'projects', 'movies', 'tv', 'games', 'about'])),
    lion_note: text,
    lion_artist: z.strictObject({ name: text, link: z.url() }),
    labels: z.strictObject({
      projects: text,
      movies: text,
      tv: text,
      games: text,
      about: text,
      contact: text,
      email: text,
      github: text,
      linkedin: text,
      rss: text,
      about_lion: text,
      artist: text,
      choose_chapter: text,
      chapters: z.array(text).length(6),
    }),
  }),
});

const pages = defineCollection({
  loader: glob({ base: './content', pattern: 'about.md' }),
  schema: z.strictObject({}),
});

export const collections = { settings, pages };
