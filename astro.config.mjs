import { defineConfig } from 'astro/config';

const listEditor = {
  name: 'local-list-editor',
  hooks: {
    'astro:server:setup': ({ server }) => {
      // Load editor code through the dev server so changes take effect while it runs.
      server.middlewares.use('/edit', async (req, res, next) => {
        try {
          const { default: editor } = await server.ssrLoadModule('/editor/server.mjs');
          await editor(req, res);
        } catch (error) {
          next(error);
        }
      });
    },
  },
};

export default defineConfig({
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [listEditor],
});
