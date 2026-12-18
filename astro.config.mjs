import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import remarkNotes from './src/remark-notes.mjs';
import rehypeKatex from 'rehype-katex';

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
  integrations: [listEditor],
});
