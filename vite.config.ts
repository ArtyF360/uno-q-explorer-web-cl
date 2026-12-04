import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// GitHub Pages serves the site under /<repository-name>/.
export const BASE = '/uno-q-explorer-web-cl/';

export default defineConfig({
  base: BASE,
  plugins: [svelte()],
  // Only src/ and public/ feed the build; reference/ is never imported.
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
