// Painted artwork. These are real paintings (generated, then cut out and sized) stored in
// public/art. When they load, they take the place of the code-drawn textures of the same
// name, so the scenes do not need to know which kind they are showing. Add `?classic` to the
// address to see the code-drawn art instead.
import Phaser from 'phaser';

export const PAINTED_ON = !new URLSearchParams(location.search).has('classic') && !new URLSearchParams(location.search).has('pixel');

/** file in public/art -> the texture it replaces, and where it sits in that texture */
const SWAPS: { file: string; key: string; padLeft?: number }[] = [
  { file: 'tree', key: 'tree' },
  { file: 'house', key: 'house_back', padLeft: 59 },
  { file: 'wagon', key: 'wagon' },
  { file: 'sandbox', key: 'sandbox' },
  { file: 'box', key: 'box_rocket' },
  { file: 'tire', key: 'tire' },
  { file: 'dogbed', key: 'dogbed' },
  { file: 'sky', key: 'sky_day' },
];
/** paintings used under their own names by the scenes */
const EXTRA = ['far', 'fence'];

export function preloadPainted(scene: Phaser.Scene) {
  if (!PAINTED_ON) return;
  for (const s of SWAPS) scene.load.image(`ai_${s.file}`, `art/${s.file}.webp`);
  for (const f of EXTRA) scene.load.image(`ai_${f}`, `art/${f}.webp`);
}

/** swap the paintings in; returns the texture keys that must not be repainted by the brush pass */
export function applyPainted(scene: Phaser.Scene): string[] {
  const done: string[] = [];
  if (!PAINTED_ON) return done;
  const T = scene.textures;
  for (const s of SWAPS) {
    if (!T.exists(`ai_${s.file}`)) continue;
    const img = T.get(`ai_${s.file}`).getSourceImage() as HTMLImageElement;
    if (T.exists(s.key)) T.remove(s.key);
    const pad = s.padLeft || 0;
    const t = T.createCanvas(s.key, img.width + pad, img.height)!;
    t.getContext().drawImage(img, pad, 0);
    t.refresh();
    done.push(s.key);
  }
  if (T.exists('ai_house') && T.exists('door')) {
    // the painted house has its own door
    T.remove('door');
    T.createCanvas('door', 8, 8)!.refresh();
    done.push('door');
  }
  if (T.exists('ai_fence')) {
    // lawn that carries on below the fence painting: its bottom rows, stretched
    const img = T.get('ai_fence').getSourceImage() as HTMLImageElement;
    const t = T.createCanvas('ai_lawn', img.width, 240)!;
    const lc = t.getContext();
    lc.filter = 'blur(6px)';
    lc.drawImage(img, 0, img.height - 30, img.width, 28, -10, -10, img.width + 20, 260);
    lc.filter = 'none';
    t.refresh();
  }
  scene.game.registry.set('painted', T.exists('ai_far') && T.exists('ai_fence'));
  return done;
}

/** lay one painting end to end, flipping every other copy so the joins always match */
export function mirrorStrip(scene: Phaser.Scene, key: string, x0: number, x1: number, topY: number, depth: number, sf = 1, scale = 1) {
  const w = (scene.textures.get(key).getSourceImage() as HTMLImageElement).width * scale - 1;
  const out: Phaser.GameObjects.Image[] = [];
  let i = 0;
  for (let x = x0; x < x1; x += w, i++) out.push(scene.add.image(x + w / 2, topY, key).setOrigin(0.5, 0).setScale(scale).setFlipX(i % 2 === 1).setScrollFactor(sf, 1).setDepth(depth));
  return out;
}
