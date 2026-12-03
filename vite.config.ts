import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the build works under https://<you>.github.io/<repository>/ whatever the repository is called.
  base: './',
  // the painted (Ghibli-style) globe at the root, the first glossy one under classic/, and the old ghibli/ address
  build: { rollupOptions: { input: { main: 'index.html', classic: 'classic/index.html', ghibli: 'ghibli/index.html' } } },
});
