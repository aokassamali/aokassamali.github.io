import { defineConfig } from 'astro/config';
import listEditor from './editor/server.mjs';

export default defineConfig({
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [listEditor],
});
