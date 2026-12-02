import { defineConfig } from 'vite';

// Relative base so the build works from any folder (GitHub Pages project sites included).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2500 },
});
