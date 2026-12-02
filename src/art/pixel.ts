// Pixel art mode. The game still draws every texture with the painterly toolkit, then this
// pass turns each one into true pixel art: it shrinks the drawing onto a coarse pixel grid
// (area averaged, so brushwork becomes texture instead of noise), snaps every pixel to one
// shared palette, dithers big gradients, gives sprites a one pixel outline, and blows the
// result back up with hard edges. The painted look is still there: open the game with
// ?painted in the address to skip this pass.
import Phaser from 'phaser';

export const ART = {
  pixel: !new URLSearchParams(location.search).has('painted'),
  /** screen pixels per art pixel at camera zoom 1 */
  px: 4,
};

// one shared palette, warm and slightly desaturated so the whole game reads as one picture
const HEX = [
  // darks and neutrals
  '#14101a', '#1f1826', '#2a1f2d', '#3b2a3a', '#4a3440', '#5e4652', '#6b5560', '#8f7a7c', '#b8a59e', '#ddd0c2', '#f4ead6', '#fffaf0',
  // skin
  '#f6dcc4', '#f2d3b8', '#e8bfa2', '#e0b094', '#c08470', '#8f5a52',
  // hair (reddish brown)
  '#4a2418', '#5e2c18', '#7a3a1e', '#8a4526', '#a35530', '#b0623a', '#d98c4e',
  // wood and earth
  '#3a271f', '#4d3226', '#6e4a34', '#93684a', '#b98a5e', '#d8b384', '#ead2a4',
  // greens
  '#16281f', '#1f3a30', '#2c5240', '#3a6446', '#3f6b45', '#4e7a48', '#5c8a4c', '#6f9a50', '#82a95a', '#9bba62', '#b0c76a', '#cbd47e', '#dcd98a',
  // blues
  '#141c34', '#1e2a4a', '#263a5e', '#2e4870', '#3e6385', '#4c7496', '#5b86a8', '#6f98b6', '#86aec4', '#9fc2d2', '#b8d4dc', '#d4e6e6',
  // purples (dusk, space)
  '#221a3a', '#2c2448', '#3a2e5a', '#4a3c6e', '#574a82', '#6a5a94', '#7d6aa6', '#9384b6', '#a99cc5', '#d4c8e6',
  // warm lights
  '#5a2228', '#7a3034', '#9a3c38', '#b8483a', '#d05c48', '#d9715a', '#e8a06a', '#ecb070', '#f2c66d', '#f6d68a', '#f8e3a0', '#fbefc4',
  // pinks and muted reds
  '#a85a5e', '#c97a76', '#d99088', '#e6a7a0', '#f0c4bc',
  // sweater mustard
  '#8a5e22', '#ab7428', '#c98f34', '#dcab52',
  // muted sage greens (sofa, plants, Mom's dress)
  '#4f6352', '#5f7560', '#6f8778', '#7c9471', '#8fa58a', '#a9bb9c', '#c4cfb4',
  // tans and furniture browns
  '#8f6a48', '#a67c58', '#b8936c', '#c7a17e', '#d4b48e', '#e2c9a0', '#9a6a5a', '#b88a74',
  // teal
  '#2f5658', '#4f7a7c', '#6a9a94', '#7fb3a6', '#a8d0c0',
];
const PAL = HEX.map((h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
});

const cache = new Map<number, number>();
/** nearest palette entry by a perceptual (red-mean weighted) distance */
function nearest(r: number, g: number, b: number) {
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < PAL.length; i++) {
    const p = PAL[i];
    const rm = (r + p[0]) / 2;
    const dr = r - p[0];
    const dg = g - p[1];
    const db = b - p[2];
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  cache.set(key, best);
  return best;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);

/** keys that stay soft: light, haze, glows and screen overlays */
const SOFT = new Set(['p_spark', 'p_dust', 'p_flame', 'sunrays', 'tree_shade', 'paper', 'vignette', 'room_light', 'window_beam', 'tap_ring', 'bubble', 'glow_soft', 'haze', 'mote', 'shaft']);
/** big smooth gradients that get an ordered dither instead of hard colour bands */
const DITHER = new Set(['sky_day', 'sky_dusk', 'space_sky', 'space_far', 'hills', 'house_wall', 'house_wall_low', 'trees_far', 'rainbow', 'cloud', 'stove_close']);
/** keys that are scenery strips or UI and do not want a silhouette line */
const NO_LINE = new Set([
  'sky_day', 'sky_dusk', 'space_sky', 'space_far', 'hills', 'trees_far', 'house_wall', 'house_wall_low', 'house_floor', 'grass', 'fg_grass',
  'moon_ground', 'cloud', 'rug', 'rainbow', 'panel', 'card', 'pill', 'slot', 'stove_close', 'flame', 'p_leaf', 'p_drop', 'p_dirt', 'p_heart',
  'p_note', 'p_star', 'stardust_bit', 'prompt', 'arrow', 'crater_pad', 'puddle', 'fence', 'medal_0', 'medal_1', 'medal_2', 'medal_3',
]);

/** shrink, palette-snap, outline and re-enlarge one canvas in place */
export function pixelize(cv: HTMLCanvasElement, opts: { px?: number; dither?: boolean; line?: boolean } = {}) {
  const px = opts.px ?? ART.px;
  const W = cv.width;
  const H = cv.height;
  const w = Math.ceil(W / px);
  const h = Math.ceil(H / px);
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const src = ctx.getImageData(0, 0, W, H).data;
  const out = new Uint8ClampedArray(w * h * 4);
  const solid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0, ma = 0, n = 0;
      for (let yy = y * px; yy < Math.min(H, y * px + px); yy++) {
        for (let xx = x * px; xx < Math.min(W, x * px + px); xx++) {
          const i = (yy * W + xx) * 4;
          const a = src[i + 3];
          sr += src[i] * a;
          sg += src[i + 1] * a;
          sb += src[i + 2] * a;
          sa += a;
          if (a > ma) ma = a;
          n++;
        }
      }
      const o = (y * w + x) * 4;
      if (sa === 0) continue;
      let r = sr / sa;
      let g = sg / sa;
      let b = sb / sa;
      let a = sa / n;
      // hard edges where a solid shape is involved; stepped alpha for soft shadows and glass
      if (ma > 215) a = a >= 96 ? 255 : 0;
      else a = a < 20 ? 0 : Math.min(255, Math.round(a / 56) * 56 + 24);
      if (!a) continue;
      if (opts.dither) {
        const d = BAYER[(y & 3) * 4 + (x & 3)] * 14;
        r += d;
        g += d;
        b += d;
      }
      const p = PAL[nearest(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)))];
      out[o] = p[0];
      out[o + 1] = p[1];
      out[o + 2] = p[2];
      out[o + 3] = a;
      if (a === 255) solid[y * w + x] = 1;
    }
  }
  if (opts.line) {
    // selective outline: an empty pixel touching the sprite takes a deep shade of its neighbour
    const add: [number, number, number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (solid[i] || out[i * 4 + 3] > 0 && out[i * 4 + 3] > 160) continue;
        let best = -1;
        const near = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
        for (const j of near) if (j >= 0 && solid[j]) best = j;
        if (best < 0) continue;
        const r = out[best * 4] * 0.32 + 0x2a * 0.5;
        const g = out[best * 4 + 1] * 0.28 + 0x1f * 0.5;
        const b = out[best * 4 + 2] * 0.34 + 0x2d * 0.5;
        const p = PAL[nearest(r, g, b)];
        add.push([i, p[0], p[1], p[2]]);
      }
    }
    for (const [i, r, g, b] of add) {
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = b;
      out[i * 4 + 3] = 255;
    }
  }
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  small.getContext('2d')!.putImageData(new ImageData(out, w, h), 0, 0);
  // drawing code often leaves a translate behind on the context
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, w * px, h * px);
}

/** run the pixel pass over every texture the boot scene painted */
export function pixelizeAll(scene: Phaser.Scene, keys: string[]) {
  for (const k of keys) {
    if (SOFT.has(k)) continue;
    const t = scene.textures.get(k) as Phaser.Textures.CanvasTexture;
    const cv = t.getSourceImage() as HTMLCanvasElement;
    if (!(cv instanceof HTMLCanvasElement) || !t.refresh) continue;
    // particles and tiny icons get a finer grid so they keep their shape
    const small = cv.width * cv.height < 1600 || k.startsWith('p_');
    pixelize(cv, { px: small ? 2 : ART.px, dither: DITHER.has(k), line: !NO_LINE.has(k) && !k.startsWith('ui_') });
    t.refresh();
  }
}
