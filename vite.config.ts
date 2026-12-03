import { defineConfig } from 'vite';
import { existsSync, readdirSync } from 'node:fs';

const PARTS = ['head', 'torso', 'upper', 'fore', 'thigh', 'shin', 'shoe'];
const DOG = ['body', 'head', 'headopen', 'tail', 'fupper', 'flower', 'hthigh', 'hshank', 'hfoot'];
const puppets = ['kid', 'toddler', 'dog'].filter((k) => (k === 'dog' ? DOG : PARTS).every((p) => existsSync(`public/art/parts/${k}_${p}.webp`)));

// Relative base so the build works from any folder (GitHub Pages project sites included).
export default defineConfig({
  base: './',
  // stamped on picture addresses so a new build never shows pictures cached from an old one
  define: { __ART_V__: JSON.stringify(String(Date.now())), __PUPPETS__: JSON.stringify(puppets), __PARTS__: JSON.stringify(existsSync('public/art/parts') ? readdirSync('public/art/parts').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : []) },
  build: { chunkSizeWarningLimit: 2500 },
});
