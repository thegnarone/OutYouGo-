import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';

const PARTS = ['head', 'torso', 'upper', 'fore', 'thigh', 'shin', 'shoe'];
const DOG = ['body', 'head', 'headopen', 'tail', 'fupper', 'flower', 'hthigh', 'hshank', 'hfoot'];
const puppets = ['kid', 'toddler', 'dog'].filter((k) => (k === 'dog' ? DOG : PARTS).every((p) => existsSync(`public/art/parts/${k}_${p}.webp`)));

// Relative base so the build works from any folder (GitHub Pages project sites included).
export default defineConfig({
  base: './',
  // stamped on picture addresses so a new build never shows pictures cached from an old one
  define: { __ART_V__: JSON.stringify(String(Date.now())), __PUPPETS__: JSON.stringify(puppets) },
  build: { chunkSizeWarningLimit: 2500 },
});
