import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  // relative addresses, so the site works from any folder, such as https://<user>.github.io/<repository>/
  base: './',
  // the finished site goes to docs/, the folder GitHub Pages publishes
  build: { outDir: 'docs' },
});
