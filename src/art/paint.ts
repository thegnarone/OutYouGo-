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
  /** number of brush strokes; default scales with area */
  dabs?: number;
  edge?: number;
  lw?: number;
  light?: number;
  /** main brush direction in radians */
  dir?: number;
}

const WARM = '#ffe9bd';
const COOL = '#3a4272';

/**
 * Painterly fill. A flat underpainting, then many overlapping bristle strokes whose colour
 * drifts warm toward the light (top left) and cool toward the shadow, then a soft form
 * light. Edges are left soft: no cartoon outline, only a faint darker rim on the shadow side.
 */
export function paint(c: Ctx, r: Rng, color: string, path: () => void, bb: [number, number, number, number], o: PaintOpts = {}) {
  const [x, y, w, h] = bb;
  const big = Math.max(w, h);
  const small = Math.max(4, Math.min(w, h));
  const n = o.dabs === 0 ? 0 : Math.max(o.dabs ?? 0, Math.min(260, Math.round((w * h) / 150) + 6));
  const dir = o.dir ?? -0.45;
  // big flat surfaces (walls, panels) get quieter brushwork than small objects
  const soft = w * h > 60000 ? 0.3 : w * h > 20000 ? 0.6 : 1;
  c.save();
  c.beginPath();
  path();
  c.fillStyle = color;
  c.fill();
  c.clip();
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + r.next() * w;
    const py = y + r.next() * h;
    const t = h > 0 ? (py - y) / h : 0.5;
    const u = w > 0 ? (px - x) / w : 0.5;
    const lit = 1 - (t * 0.7 + u * 0.3);
    let col = shade(color, r.range(-0.1, 0.1));
    col = lit > 0.55 ? mix(col, WARM, (lit - 0.55) * 0.55) : mix(col, COOL, (0.55 - lit) * 0.38);
    const len = Math.max(4, Math.min(70, big * r.range(0.12, 0.42)));
    const ang = dir + r.range(-0.55, 0.55);
    const lw = Math.max(1.6, Math.min(15, small * r.range(0.07, 0.2)));
    c.strokeStyle = rgba(col, r.range(0.28, 0.6) * soft);
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(px - Math.cos(ang) * len * 0.5, py - Math.sin(ang) * len * 0.5);
    c.quadraticCurveTo(px + r.range(-3, 3), py + r.range(-3, 3), px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5);
    c.stroke();
    if (lw > 5 && r.next() < 0.5) {
      // a drier bristle streak on top
      c.strokeStyle = rgba(shade(col, r.range(0.08, 0.2)), 0.22);
      c.lineWidth = lw * 0.3;
      c.beginPath();
      c.moveTo(px - Math.cos(ang) * len * 0.4, py - Math.sin(ang) * len * 0.4 - lw * 0.2);
      c.lineTo(px + Math.cos(ang) * len * 0.4, py + Math.sin(ang) * len * 0.4 - lw * 0.2);
      c.stroke();
    }
  }
  const light = o.light ?? 0.2;
  if (light > 0) {
    const g = c.createLinearGradient(x, y, x + w * 0.45, y + h);
    g.addColorStop(0, `rgba(255,238,196,${light})`);
    g.addColorStop(0.5, 'rgba(255,238,196,0)');
    g.addColorStop(1, `rgba(46,52,104,${light * 1.1})`);
    c.fillStyle = g;
    c.fillRect(x - 4, y - 4, w + 8, h + 8);
  }
  c.restore();
  const e = (o.edge ?? 0.3) * 0.45;
  if (e > 0) {
    c.save();
    c.beginPath();
    path();
    c.clip();
    c.beginPath();
    path();
    c.strokeStyle = rgba(mix(shade(color, -0.5), COOL, 0.3), e);
    c.lineWidth = (o.lw ?? 1.5) * 2;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }
}

/**
 * Draw something on a scratch canvas, then glaze it with one consistent light: warm from
 * the upper side the sun is on, cool in the lower shadow. Used for characters so every
 * limb shares the same lighting.
 */
export function lit(c: Ctx, w: number, h: number, draw: (s: Ctx) => void, sunRight = true, strength = 1) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const s = cv.getContext('2d')!;
  draw(s);
  s.globalCompositeOperation = 'source-atop';
  const g = s.createLinearGradient(sunRight ? w : 0, 0, sunRight ? w * 0.3 : w * 0.7, h);
  g.addColorStop(0, `rgba(255,226,160,${0.34 * strength})`);
  g.addColorStop(0.45, 'rgba(255,226,160,0)');
  g.addColorStop(1, `rgba(44,48,104,${0.34 * strength})`);
  s.fillStyle = g;
  s.fillRect(0, 0, w, h);
  c.drawImage(cv, 0, 0);
}

/** tapered limb segment with rounded ends, painted */
export function seg(c: Ctx, r: Rng, color: string, x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.sin(a);
  const ny = -Math.cos(a);
  const path = () => {
    c.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
    c.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
    c.arc(x2, y2, w2 * 0.5, a - Math.PI / 2, a + Math.PI / 2);
    c.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
    c.arc(x1, y1, w1 * 0.5, a + Math.PI / 2, a + Math.PI * 1.5);
    c.closePath();
  };
  const m = Math.max(w1, w2);
  paint(c, r, color, path, [Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.abs(x2 - x1) + m * 2, Math.abs(y2 - y1) + m * 2], { dabs: 5, edge: 0.25, light: 0, dir: a });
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

/** large painted area: vertical gradient laid in with long, loose, mostly horizontal strokes */
export function wash(c: Ctx, r: Rng, x: number, y: number, w: number, h: number, stops: string[], blooms = 40) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.lineCap = 'round';
  const at = (py: number) => {
    const f = Math.max(0, Math.min(0.9999, (py - y) / h)) * (stops.length - 1);
    const i = Math.floor(f);
    return mix(stops[i], stops[Math.min(stops.length - 1, i + 1)], f - i);
  };
  const n = Math.round(blooms * 5 + (w * h) / 5200);
  for (let i = 0; i < n; i++) {
    const py = y + r.next() * h;
    const px = x + r.next() * w;
    const len = r.range(30, Math.max(60, w * 0.22));
    const ang = r.range(-0.16, 0.16);
    c.strokeStyle = rgba(shade(at(py + r.range(-h * 0.04, h * 0.04)), r.range(-0.07, 0.09)), r.range(0.1, 0.3));
    c.lineWidth = r.range(5, Math.max(10, Math.min(46, h * 0.09)));
    c.beginPath();
    c.moveTo(px - len / 2, py - Math.sin(ang) * len * 0.5);
    c.quadraticCurveTo(px, py + r.range(-8, 8), px + len / 2, py + Math.sin(ang) * len * 0.5);
    c.stroke();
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

/** texture keys a painting will replace: their code-drawn version is left blank to save start-up time */
export const SKIP_DRAW = new Set<string>();

export function tex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx, r: Rng) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h))!;
  if (!SKIP_DRAW.has(key)) draw(t.getContext(), new Rng(hash(key)));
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
    if (!SKIP_DRAW.has(key)) draw(c, i, new Rng(hash(key)));
    c.restore();
    t.add(i, 0, fx, fy, fw, fh);
  }
  t.refresh();
  return t;
}
