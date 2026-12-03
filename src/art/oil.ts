// Oil paint pass (the default look). After the boot scene draws every texture, this runs a
// Kuwahara filter over each one: every pixel takes the average colour of whichever
// neighbouring patch is most even. Flat areas merge into broad paint dabs, edges stay
// sharp, and fine noise disappears, which is what makes a picture read as painted rather
// than drawn. Scenery gets big dabs, props medium ones, and characters small ones so faces
// stay readable. Light, glow and UI textures are left alone.
import Phaser from 'phaser';
import { brushPaint } from './brush';

const SKIP = new Set(['ball', 'frisbee', 'pond', 'hose', 'p_spark', 'p_dust', 'p_flame', 'p_drop', 'p_dirt', 'p_leaf', 'p_heart', 'p_note', 'p_star', 'sunrays', 'tree_shade', 'paper', 'vignette', 'room_light', 'window_beam', 'tap_ring', 'bubble', 'glow_soft', 'haze', 'mote', 'shaft', 'twinkle', 'panel', 'card', 'pill', 'slot', 'prompt', 'arrow', 'stardust_bit']);
const FIGURES = new Set(['kid', 'toddler', 'mom', 'dog', 'dog_space']);
const SCENERY = new Set(['sky_day', 'sky_dusk', 'space_sky', 'space_far', 'hills', 'trees_far', 'house_wall', 'house_wall_low', 'house_floor', 'grass', 'fg_grass', 'moon_ground', 'cloud', 'tree', 'bush', 'house_back', 'fence', 'rainbow', 'stove_close', 'moon_a', 'moon_b', 'moon_c', 'moon_s', 'desert_sky', 'mesas', 'buttes', 'sand', 'cabin']);

/** Kuwahara filter in place, using summed-area tables so the cost does not grow with radius */
export function oilPaint(cv: HTMLCanvasElement, r: number) {
  const W = cv.width;
  const H = cv.height;
  if (W < 8 || H < 8) return;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const SW = W + 1;
  const n = SW * (H + 1);
  // premultiplied colour, alpha, and summed squared colour for the evenness measure
  const sR = new Float64Array(n), sG = new Float64Array(n), sB = new Float64Array(n), sA = new Float64Array(n), sQ = new Float64Array(n);
  for (let y = 0; y < H; y++) {
    let rr = 0, gg = 0, bb = 0, aa = 0, qq = 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const a = d[i + 3] / 255;
      const R = d[i] * a, G = d[i + 1] * a, B = d[i + 2] * a;
      rr += R;
      gg += G;
      bb += B;
      aa += a;
      qq += R * R + G * G + B * B;
      const j = (y + 1) * SW + x + 1;
      const up = y * SW + x + 1;
      sR[j] = sR[up] + rr;
      sG[j] = sG[up] + gg;
      sB[j] = sB[up] + bb;
      sA[j] = sA[up] + aa;
      sQ[j] = sQ[up] + qq;
    }
  }
  const box = (t: Float64Array, x0: number, y0: number, x1: number, y1: number) => t[y1 * SW + x1] - t[y0 * SW + x1] - t[y1 * SW + x0] + t[y0 * SW + x0];
  const out = new Uint8ClampedArray(d.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const a0 = d[i + 3];
      if (a0 === 0) continue;
      let best = Infinity, br = 0, bg = 0, bb = 0, ba = 0;
      for (let q = 0; q < 4; q++) {
        const x0 = Math.max(0, q & 1 ? x : x - r);
        const x1 = Math.min(W, (q & 1 ? x + r : x) + 1);
        const y0 = Math.max(0, q & 2 ? y : y - r);
        const y1 = Math.min(H, (q & 2 ? y + r : y) + 1);
        const A = box(sA, x0, y0, x1, y1);
        if (A < 0.5) continue;
        const R = box(sR, x0, y0, x1, y1);
        const G = box(sG, x0, y0, x1, y1);
        const B = box(sB, x0, y0, x1, y1);
        const Q = box(sQ, x0, y0, x1, y1);
        // patches that run off the shape count as uneven, so silhouettes stay crisp
        const cnt = (x1 - x0) * (y1 - y0);
        const v = Q / A - (R * R + G * G + B * B) / (A * A) + (1 - A / cnt) * 6000;
        if (v < best) {
          best = v;
          br = R / A;
          bg = G / A;
          bb = B / A;
          ba = A;
        }
      }
      if (best === Infinity) {
        out.set(d.subarray(i, i + 4), i);
        continue;
      }
      out[i] = br;
      out[i + 1] = bg;
      out[i + 2] = bb;
      out[i + 3] = a0;
    }
  }
  img.data.set(out);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(img, 0, 0);
}

/**
 * Painter's light on a character sheet: the edges that face the sun (upper right) catch a
 * warm rim of light, and the edges facing away fall into a cool core shadow. This is what
 * turns flat cut-out shapes into rounded, lit forms.
 */
export function rimLight(cv: HTMLCanvasElement, strength = 1) {
  const W = cv.width;
  const H = cv.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3]);
  const out = new Uint8ClampedArray(d);
  const LIT = [255, 226, 170];
  const COOL = [52, 48, 96];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] < 200) continue;
      let sun = 0;
      let shade = 0;
      for (let k = 1; k <= 4; k++) {
        if (a(x + k, y - k) < 170) sun += (5 - k) / 10;
        if (a(x - k, y + k) < 170) shade += (5 - k) / 10;
      }
      if (!sun && !shade) continue;
      const lt = Math.min(1, sun) * 0.55 * strength;
      const sh = Math.min(1, shade) * 0.32 * strength;
      for (let c = 0; c < 3; c++) {
        let v = d[i + c];
        v += (LIT[c] - v) * lt;
        v += (COOL[c] - v) * sh;
        out[i + c] = v;
      }
    }
  }
  img.data.set(out);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(img, 0, 0);
}

/** big plain surfaces (walls, floors): the brush keeps to one direction so they stay quiet */
const CALM = new Set(['house_wall', 'house_wall_low', 'house_floor', 'house_back', 'moon_ground', 'sand']);
const SKIES = new Set(['sky_day', 'sky_dusk', 'space_sky', 'space_far', 'desert_sky']);

/** one job per texture, so the loading screen can show progress between them */
export function oilJobs(scene: Phaser.Scene, keys: string[]): (() => void)[] {
  let n = 0;
  const jobs: (() => void)[] = [];
  for (const k of ['kid', 'toddler', 'mom', 'dog', 'dog_space']) {
    if (!keys.includes(k)) continue;
    const seed = ++n;
    jobs.push(() => {
      const t = scene.textures.get(k) as Phaser.Textures.CanvasTexture;
      const cv = t.getSourceImage() as HTMLCanvasElement;
      rimLight(cv, k.startsWith('dog') ? 0.8 : 1);
      // small strokes on the figures: painted, but faces and hands stay clear
      brushPaint(cv, { size: k === 'mom' ? 5 : 4, layers: 2, vary: 0.05, impasto: 0.07, flow: 1.2, seed });
      t.refresh();
    });
  }
  for (const k of keys) {
    if (SKIP.has(k) || k.startsWith('ui_') || k.startsWith('medal_') || k.startsWith('col_') || k.startsWith('stk_') || k.startsWith('ico_')) continue;
    if (FIGURES.has(k)) continue;
    const t = scene.textures.get(k) as Phaser.Textures.CanvasTexture;
    const cv = t.getSourceImage() as HTMLCanvasElement;
    if (!(cv instanceof HTMLCanvasElement) || !t.refresh) continue;
    const seed = ++n;
    jobs.push(() => {
    // broad sweeps for skies, big strokes on the land and buildings, smaller ones on props
    if (SKIES.has(k)) brushPaint(cv, { size: 30, layers: 3, vary: 0.035, impasto: 0.05, flow: -0.12, wobble: 0.3, seed });
    else if (CALM.has(k)) brushPaint(cv, { size: 20, layers: 3, vary: 0.035, impasto: 0.06, flow: k === 'house_floor' ? 0.05 : -1.2, wobble: 0.22, seed });
    else if (SCENERY.has(k)) brushPaint(cv, { size: 18, layers: 3, vary: 0.08, impasto: 0.13, flow: -0.6, seed });
    else brushPaint(cv, { size: Math.max(5, Math.min(11, Math.min(cv.width, cv.height) / 14)), layers: 3, vary: 0.07, impasto: 0.12, flow: -0.9, seed });
    t.refresh();
    });
  }
  return jobs;
}

export function oilAll(scene: Phaser.Scene, keys: string[]) {
  for (const j of oilJobs(scene, keys)) j();
}
