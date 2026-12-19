import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { readFileSync } from 'node:fs';
import { extractFrontmatter } from '@astrojs/markdown-remark';
import { parse } from 'yaml';
import { logId, postFields, slug } from './journal.mjs';
import { librarySchema } from './library.mjs';
import { homeFields, latelyItems } from './home.mjs';
import { projectFields, parseRuns, runFields } from './projects.mjs';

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
    tabs: z.array(z.enum(['log', 'writing', 'library', 'projects', 'movies', 'tv', 'games', 'about'])),
    lion_note: text,
    lion_artist: z.strictObject({ name: text, link: z.url() }),
    labels: z.strictObject({
      home: text,
      not_found: text,
      lately: text,
      all_entries: text,
      all_posts: text,
      all_projects: text,
      log: text,
      log_intro: text,
      writing: text,
      sections: text,
      draft: text,
      all: text,
      reading_time: text,
      back_to_top: text,
      library: text,
      projects: text,
      projects_intro: text,
      since: text,
      code_link: text,
      win_rate: text,
      training_steps: text,
      chart_description: text,
      goal: text,
      at: text,
      show_numbers: text,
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

const homeSettings = defineCollection({
  loader: glob({ base: './content', pattern: 'home.yaml' }),
  schema: homeFields,
});

const pages = defineCollection({
  loader: glob({ base: './content', pattern: ['about.md', 'home.md'] }),
  schema: z.strictObject({}),
});

const optionalText = z.string().trim().nullish();
const lately = defineCollection({
  loader: file('content/lately.yaml', {
    parser: (source) => ({ lately: { items: parse(source) ?? [] } }),
  }),
  schema: z.strictObject({ items: latelyItems }),
});

const group = z.strictObject({
  name: text,
  layout: z.enum(['titles', 'ranks']),
  lead: optionalText,
  after: optionalText,
  items: z.array(z.strictObject({ title: text, note: optionalText })),
});

const lists = defineCollection({
  loader: glob({ base: './content/lists', pattern: ['movies.yaml', 'tv.yaml', 'games.yaml'] }),
  schema: z.strictObject({
    title: text,
    intro: optionalText,
    groups: z.array(group).transform((groups) => groups.filter((group) => group.items.length > 0)),
  }),
});

const library = defineCollection({
  loader: glob({ base: './content', pattern: 'library.json' }),
  schema: librarySchema,
});

const projects = defineCollection({
  loader: glob({ base: './content/projects', pattern: '*.md' }),
  schema: projectFields,
});

const runs = defineCollection({
  loader: file('content/data/sts2-runs.csv', { parser: parseRuns }),
  schema: runFields,
});

const log = defineCollection({
  loader: glob({
    base: './content/log',
    pattern: ['*.md', '!_*.md'],
    generateId: ({ entry }) => logId(entry),
  }),
  schema: z.strictObject({}),
});

const writing = defineCollection({
  loader: glob({
    base: './content/writing',
    pattern: import.meta.env.DEV ? ['*.md', 'drafts/*.md'] : '*.md',
    generateId: ({ entry, base, data }) => {
      // YAML dates can silently roll over (Feb 30 becomes March). Validate the original text.
      if (data.date instanceof Date) {
        const raw = extractFrontmatter(readFileSync(new URL(entry, base), 'utf8'));
        data.date = parse(raw ?? '').date;
      }
      const id = entry.slice(0, -3).split('/').map(slug).join('/');
      if (!id || id.endsWith('/')) throw new Error('Invalid post name in content/writing/' + entry);
      return id;
    },
  }),
  schema: postFields,
});

export const collections = { settings, homeSettings, pages, lately, lists, library, projects, runs, log, writing };
