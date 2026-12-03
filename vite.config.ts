import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the build works under https://<you>.github.io/<repository>/ whatever the repository is called.
  base: './',
  // two pages: the original globe, and the painted (Ghibli-style) one
  build: { rollupOptions: { input: { main: 'index.html', ghibli: 'ghibli/index.html' } } },
});
