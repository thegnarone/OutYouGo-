// Painterly drawing toolkit. Everything in src/art draws placeholder art onto canvases
// and registers it under a texture key. To swap in real art later, load PNGs with the
// same keys (and frame sizes) instead of calling these generators.
import Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;

export class Rng {
  private s: number;
  constructor(seed = 1) {
    this.s = seed >>> 0;
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
  int(a: number, b: number) {
    return Math.floor(this.range(a, b + 1));
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
}

export function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex: string, a: number) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
const toHex = (v: number[]) => '#' + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
/** amt < 0 darkens, amt > 0 lightens */
export function shade(hex: string, amt: number) {
  const c = rgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  return toHex(c.map((v) => v + (t - v) * p));
}
export function mix(a: string, b: string, t: number) {
  const A = rgb(a);
  const B = rgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
export function num(hex: string) {
  return parseInt(hex.slice(1), 16);
}

/** ellipse subpath */
export function E(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}
/** rounded rect subpath */
export function R(c: Ctx, x: number, y: number, w: number, h: number, r = 0) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
}
/** polygon subpath from flat coordinate list */
export function P(c: Ctx, pts: number[]) {
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
}
/** wobbly organic blob subpath */
export function blobPath(c: Ctx, x: number, y: number, rx: number, ry: number, r: Rng, wobble = 0.22, n = 9) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + r.range(-wobble, wobble);
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  c.closePath();
}

export interface PaintOpts {
  dabs?: number;
  edge?: number;
  lw?: number;
  light?: number;
}

/**
 * Watercolor-style fill: flat colour, mottled translucent dabs clipped inside the shape,
 * a soft top light, and a slightly darker edge like pooled pigment.
 */
export function paint(c: Ctx, r: Rng, color: string, path: () => void, bb: [number, number, number, number], o: PaintOpts = {}) {
  const [x, y, w, h] = bb;
  const n = o.dabs ?? Math.max(3, Math.min(60, Math.round((w * h) / 1100)));
  c.save();
  c.beginPath();
  path();
  c.fillStyle = color;
  c.fill();
  c.clip();
  const s = Math.max(w, h);
  for (let i = 0; i < n; i++) {
    c.fillStyle = rgba(shade(color, r.range(-0.16, 0.18)), r.range(0.1, 0.24));
    c.beginPath();
    blobPath(c, x + r.next() * w, y + r.next() * h, s * r.range(0.1, 0.3), s * r.range(0.08, 0.26), r);
    c.fill();
  }
  const light = o.light ?? 0.16;
  if (light > 0) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(255,248,230,${light})`);
    g.addColorStop(0.55, 'rgba(255,248,230,0)');
    g.addColorStop(1, rgba(shade(color, -0.5), light * 0.8));
    c.fillStyle = g;
    c.fillRect(x - 4, y - 4, w + 8, h + 8);
  }
  c.restore();
  const e = o.edge ?? 0.32;
  if (e > 0) {
    c.beginPath();
    path();
    c.strokeStyle = rgba(shade(color, -0.45), e);
    c.lineWidth = o.lw ?? 1.5;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** round-capped painted line (limbs, ropes, stems) */
export function limb(c: Ctx, color: string, x1: number, y1: number, x2: number, y2: number, w: number, edge = 0.3) {
  c.lineCap = 'round';
  if (edge > 0) {
    c.strokeStyle = rgba(shade(color, -0.45), edge);
    c.lineWidth = w + 1.6;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

export function dot(c: Ctx, color: string, x: number, y: number, rad: number) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, rad, 0, Math.PI * 2);
  c.fill();
}

/** soft radial glow */
export function glow(c: Ctx, x: number, y: number, rad: number, color: string, a = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

/** large washed area: vertical gradient plus cloudy blooms */
export function wash(c: Ctx, r: Rng, x: number, y: number, w: number, h: number, stops: string[], blooms = 40) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < blooms; i++) {
    const py = y + r.next() * h;
    const base = stops[Math.min(stops.length - 1, Math.floor(((py - y) / h) * stops.length))];
    c.fillStyle = rgba(shade(base, r.range(-0.1, 0.14)), r.range(0.05, 0.16));
    c.beginPath();
    blobPath(c, x + r.next() * w, py, r.range(40, 170), r.range(20, 80), r, 0.3);
    c.fill();
  }
  c.restore();
}

/** star subpath */
export function starPath(c: Ctx, x: number, y: number, ro: number, ri: number, n = 5, rot = -Math.PI / 2) {
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? ri : ro;
    const a = rot + (i * Math.PI) / n;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

export function tex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx, r: Rng) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h))!;
  draw(t.getContext(), new Rng(hash(key)));
  t.refresh();
  return t;
}

export function sheet(scene: Phaser.Scene, key: string, fw: number, fh: number, n: number, draw: (c: Ctx, i: number, r: Rng) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const cols = Math.min(n, 8);
  const rows = Math.ceil(n / cols);
  const t = scene.textures.createCanvas(key, fw * cols, fh * rows)!;
  const c = t.getContext();
  for (let i = 0; i < n; i++) {
    const fx = (i % cols) * fw;
    const fy = Math.floor(i / cols) * fh;
    c.save();
    c.translate(fx, fy);
    c.beginPath();
    c.rect(0, 0, fw, fh);
    c.clip();
    draw(c, i, new Rng(hash(key)));
    c.restore();
    t.add(i, 0, fx, fy, fw, fh);
  }
  t.refresh();
  return t;
}
