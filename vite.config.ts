import { defineConfig } from 'vite';

// Relative base so the build works from any folder (GitHub Pages project sites included).
export default defineConfig({
  base: './',
  // stamped on picture addresses so a new build never shows pictures cached from an old one
  define: { __ART_V__: JSON.stringify(String(Date.now())) },
  build: { chunkSizeWarningLimit: 2500 },
});
