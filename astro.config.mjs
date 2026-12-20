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
import { visit } from 'unist-util-visit';

const { address } = parse(readFileSync(new URL('./content/site.yaml', import.meta.url), 'utf8'));

// Some native MathML renderers ignore mathvariant="double-struck". Use the
// actual glyph in the displayed math, keeping KaTeX's TeX annotation intact.
function rehypeBlackboardBold() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const glyphs = Array.from('𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡');
  return tree => visit(tree, 'element', node => {
    if (node.properties.mathvariant !== 'double-struck') return;
    const text = node.children[0];
    if (text?.type !== 'text' || !/^[A-Za-z0-9]+$/.test(text.value)) return;
    text.value = Array.from(text.value, letter => glyphs[letters.indexOf(letter)]).join('');
    node.properties.mathvariant = 'normal';
  });
}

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
      rehypePlugins: [[rehypeKatex, { output: 'mathml' }], rehypeBlackboardBold],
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
