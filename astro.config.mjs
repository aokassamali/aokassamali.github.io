import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import sitemap from '@astrojs/sitemap';
import { checkLinks } from './src/check-links.mjs';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import remarkNotes from './src/remark-notes.mjs';
import rehypeKatex from 'rehype-katex';

const { address } = parse(readFileSync(new URL('./content/site.yaml', import.meta.url), 'utf8'));

const listEditor = {
  name: 'local-list-editor',
  hooks: {
    'astro:server:setup': ({ server, refreshContent }) => {
      // Load editor code through the dev server so changes take effect while it runs.
      server.middlewares.use('/edit', async (req, res, next) => {
        try {
          const { default: editor } = await server.ssrLoadModule('/editor/server.mjs');
          await editor(req, res, refreshContent);
        } catch (error) {
          next(error);
        }
      });
    },
  },
};

export default defineConfig({
  site: address,
  output: 'static',
  markdown: {
    syntaxHighlight: 'prism',
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkMath, remarkDirective, remarkNotes],
      remarkRehype: { allowDangerousHtml: false },
      rehypePlugins: [[rehypeKatex, { output: 'mathml' }]],
    }),
  },
  devToolbar: { enabled: false },
  integrations: [
    listEditor,
    sitemap(),
    {
      name: 'check-internal-links',
      hooks: {
        'astro:build:done': ({ dir, logger }) => checkLinks(dir, address, logger),
      },
    },
  ],
});
