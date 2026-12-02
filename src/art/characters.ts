// Procedural character sheets: the two kids, the dog (with per-world costumes), Mom,
// the shy alien, the cat and butterflies. People are drawn in profile from a small
// jointed skeleton so walk and run cycles move like real legs and arms. Frame indices
// are exported so real spritesheets can replace these with the same layout.
import Phaser from 'phaser';
import { Ctx, Rng, paint, seg, lit, E, R, P, limb, dot, rgba, shade, mix, sheet } from './paint';

const SKIN = '#eecdb4';
const HAIR = '#8a4526';

export interface Look {
  thigh: number;
  shin: number;
  legW: number;
  torso: number;
  depth: number;
  neck: number;
  head: number;
  upper: number;
  fore: number;
  armW: number;
  shirt: string;
  pants: string;
  shoe: string;
  shoeL: number;
  hair: 'shag' | 'tuft' | 'bun';
  skirt?: string;
  apron?: string;
}
export const BIG: Look = { thigh: 23, shin: 23, legW: 11, torso: 33, depth: 18, neck: 3, head: 14, upper: 19, fore: 17, armW: 8, shirt: '#c58f3c', pants: '#3d6470', shoe: '#6e4630', shoeL: 15, hair: 'shag' };
export const LITTLE: Look = { thigh: 14, shin: 14, legW: 10.5, torso: 27, depth: 17.5, neck: 2, head: 12, upper: 14, fore: 12, armW: 7.5, shirt: '#bf7572', pants: '#5d7893', shoe: '#cdb596', shoeL: 12.5, hair: 'tuft' };
const MOM: Look = { thigh: 50, shin: 48, legW: 14, torso: 62, depth: 25, neck: 8, head: 15.5, upper: 34, fore: 31, armW: 10, shirt: '#74897a', pants: SKIN, shoe: '#8a5a44', shoeL: 22, hair: 'bun', skirt: '#74897a', apron: '#e9dec6' };

/** angles are measured from straight down; positive swings forward (the way they face) */
export interface Pose {
  lean?: number;
  head?: number;
  /** [thigh angle, knee bend] for the near then the far leg */
  legs: [[number, number], [number, number]];
  /** [upper arm angle, elbow bend] for the near then the far arm */
  arms: [[number, number], [number, number]];
  /** in the air: no ground contact or shadow */
  air?: boolean;
  /** fixed hip height (sitting) */
  hipY?: number;
  mouth?: boolean;
  blink?: boolean;
}

function drawHead(c: Ctx, r: Rng, L: Look, x: number, y: number, tilt: number, p: Pose) {
  const H = L.head;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const hairD = shade(HAIR, -0.28);
  // hair behind the face
  if (L.hair === 'shag') {
    paint(c, r, hairD, () => {
      c.moveTo(-H * 0.2, -H * 1.1);
      c.bezierCurveTo(-H * 1.35, -H * 1.1, -H * 1.5, H * 0.2, -H * 1.05, H * 1.0);
      c.quadraticCurveTo(-H * 0.5, H * 1.15, -H * 0.1, H * 0.7);
      c.lineTo(H * 0.2, -H * 0.4);
      c.closePath();
    }, [-H * 1.5, -H * 1.1, H * 1.8, H * 2.3], { dabs: 6, edge: 0, light: 0, dir: 1.3 });
  } else if (L.hair === 'bun') {
    paint(c, r, HAIR, () => E(c, -H * 1.12, -H * 0.5, H * 0.52, H * 0.48), [-H * 1.7, -H, H * 1.1, H], { dabs: 5, edge: 0.3, light: 0.15 });
  }
  // skull, cheek and jaw, small nose
  paint(c, r, SKIN, () => {
    E(c, 0, 0, H, H * 1.02);
    E(c, H * 0.4, H * 0.42, H * 0.62, H * 0.6);
    E(c, H * 0.98, H * 0.16, H * 0.2, H * 0.15, 0.3);
  }, [-H, -H, H * 2.2, H * 2.1], { dabs: 7, edge: 0.18, light: 0.16 });
  // soft colour in the cheek, a shadow under the fringe
  const g = c.createRadialGradient(H * 0.42, H * 0.42, 0, H * 0.42, H * 0.42, H * 0.5);
  g.addColorStop(0, 'rgba(214,112,96,0.34)');
  g.addColorStop(1, 'rgba(214,112,96,0)');
  c.fillStyle = g;
  c.fillRect(-H, -H, H * 2, H * 2);
  // ear
  c.fillStyle = rgba(shade(SKIN, -0.16), 0.9);
  c.beginPath();
  E(c, -H * 0.2, H * 0.12, H * 0.17, H * 0.25, -0.2);
  c.fill();
  // eye, brow, mouth: small and quiet
  c.lineCap = 'round';
  if (p.blink) {
    c.strokeStyle = '#5a3a2c';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(H * 0.46, H * 0.04);
    c.quadraticCurveTo(H * 0.58, H * 0.12, H * 0.72, H * 0.04);
    c.stroke();
  } else {
    c.fillStyle = '#3c2a22';
    c.beginPath();
    E(c, H * 0.6, H * 0.02, H * 0.095, H * 0.15);
    c.fill();
    dot(c, 'rgba(255,255,255,0.55)', H * 0.63, -H * 0.03, H * 0.035);
  }
  c.strokeStyle = rgba(hairD, 0.75);
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(H * 0.42, -H * 0.26);
  c.quadraticCurveTo(H * 0.62, -H * 0.36, H * 0.8, -H * 0.24);
  c.stroke();
  if (p.mouth) {
    c.fillStyle = '#9c4a44';
    c.beginPath();
    c.moveTo(H * 0.62, H * 0.52);
    c.quadraticCurveTo(H * 0.86, H * 0.5, H * 0.95, H * 0.56);
    c.quadraticCurveTo(H * 0.82, H * 0.86, H * 0.62, H * 0.52);
    c.fill();
  } else {
    c.strokeStyle = 'rgba(140,70,60,0.85)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(H * 0.68, H * 0.58);
    c.quadraticCurveTo(H * 0.82, H * 0.66, H * 0.94, H * 0.56);
    c.stroke();
  }
  // hair on top
  const top = () => {
    if (L.hair === 'tuft') {
      c.moveTo(H * 0.86, -H * 0.5);
      c.bezierCurveTo(H * 0.6, -H * 1.25, -H * 0.9, -H * 1.4, -H * 1.12, -H * 0.3);
      c.quadraticCurveTo(-H * 1.16, H * 0.25, -H * 0.86, H * 0.5);
      c.quadraticCurveTo(-H * 0.5, H * 0.3, -H * 0.42, -H * 0.1);
      c.quadraticCurveTo(-H * 0.1, -H * 0.2, H * 0.1, -H * 0.5);
      c.quadraticCurveTo(H * 0.5, -H * 0.42, H * 0.86, -H * 0.5);
    } else if (L.hair === 'bun') {
      c.moveTo(H * 0.9, -H * 0.42);
      c.bezierCurveTo(H * 0.6, -H * 1.3, -H * 0.9, -H * 1.35, -H * 1.1, -H * 0.4);
      c.quadraticCurveTo(-H * 1.1, H * 0.2, -H * 0.7, H * 0.42);
      c.quadraticCurveTo(-H * 0.4, H * 0.0, -H * 0.3, -H * 0.2);
      c.quadraticCurveTo(H * 0.3, -H * 0.3, H * 0.9, -H * 0.42);
    } else {
      c.moveTo(H * 0.98, -H * 0.32);
      c.bezierCurveTo(H * 0.8, -H * 1.3, -H * 0.9, -H * 1.45, -H * 1.18, -H * 0.3);
      c.bezierCurveTo(-H * 1.3, H * 0.3, -H * 1.2, H * 0.7, -H * 0.86, H * 0.86);
      c.quadraticCurveTo(-H * 0.5, H * 0.5, -H * 0.42, -H * 0.05);
      c.quadraticCurveTo(-H * 0.1, -H * 0.1, H * 0.16, -H * 0.5);
      c.quadraticCurveTo(H * 0.5, -H * 0.2, H * 0.98, -H * 0.32);
    }
    c.closePath();
  };
  paint(c, r, HAIR, top, [-H * 1.3, -H * 1.4, H * 2.3, H * 2.3], { dabs: 16, edge: 0.2, light: 0.22, dir: 0.9 });
  // a few lighter strands following the fall of the hair
  c.save();
  c.beginPath();
  top();
  c.clip();
  c.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    c.strokeStyle = rgba(i % 2 ? '#d58a4c' : '#b96a3a', 0.55);
    c.beginPath();
    c.moveTo(H * (0.5 - t * 0.9), -H * (1.12 - t * 0.08));
    c.quadraticCurveTo(-H * (0.3 + t * 0.7), -H * 0.9, -H * (0.7 + t * 0.42), -H * 0.1 + H * t * 0.5);
    c.stroke();
  }
  c.restore();
  if (L.hair === 'tuft') {
    c.strokeStyle = HAIR;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-H * 0.25, -H * 1.12);
    c.quadraticCurveTo(-H * 0.3, -H * 1.42, -H * 0.02, -H * 1.36);
    c.stroke();
  }
  c.restore();
}

export function drawPerson(c: Ctx, r: Rng, L: Look, p: Pose) {
  const lean = p.lean || 0;
  const shoeH = L.shoeL * 0.3;
  const far = (col: string) => mix(shade(col, -0.2), '#3a4272', 0.14);
  // leg geometry relative to the hip
  const legPts = (i: number) => {
    const [a, k] = p.legs[i];
    const kx = Math.sin(a) * L.thigh;
    const ky = Math.cos(a) * L.thigh;
    const sa = a - k;
    return { kx, ky, ax: kx + Math.sin(sa) * L.shin, ay: ky + Math.cos(sa) * L.shin, sa };
  };
  const legs = [legPts(0), legPts(1)];
  const lowest = Math.max(legs[0].ay, legs[1].ay) + shoeH;
  const hipY = p.hipY ?? (p.air ? -(L.thigh + L.shin + shoeH) : -lowest);
  if (!p.air && p.hipY === undefined) {
    const sw = L.depth * 1.5 + Math.abs(legs[0].ax - legs[1].ax) * 0.5;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, sw);
    g.addColorStop(0, 'rgba(40,36,60,0.34)');
    g.addColorStop(1, 'rgba(40,36,60,0)');
    c.save();
    c.translate((legs[0].ax + legs[1].ax) * 0.25, 1);
    c.scale(1, 0.2);
    c.fillStyle = g;
    c.fillRect(-sw, -sw, sw * 2, sw * 2);
    c.restore();
  }
  const sx = Math.sin(lean) * L.torso;
  const sy = hipY - Math.cos(lean) * L.torso;
  const shY = sy + L.armW * 0.55;
  const shX = sx - Math.sin(lean) * 3;

  const arm = (i: number) => {
    const [a, e] = p.arms[i];
    const dark = i === 1;
    const ex = shX + Math.sin(a) * L.upper;
    const ey = shY + Math.cos(a) * L.upper;
    const fa = a + e;
    const hx = ex + Math.sin(fa) * L.fore;
    const hy = ey + Math.cos(fa) * L.fore;
    const col = dark ? far(L.shirt) : L.shirt;
    dot(c, dark ? far(SKIN) : SKIN, hx + Math.sin(fa) * 2, hy + Math.cos(fa) * 2, L.armW * 0.5);
    seg(c, r, col, ex, ey, hx, hy, L.armW * 0.95, L.armW * 0.82);
    seg(c, r, col, shX, shY, ex, ey, L.armW * 1.08, L.armW * 0.95);
  };
  const leg = (i: number) => {
    const g = legs[i];
    const dark = i === 1;
    const col = dark ? far(L.pants) : L.pants;
    const kx = g.kx;
    const ky = hipY + g.ky;
    const ax = g.ax;
    const ay = hipY + g.ay;
    // shoe
    c.save();
    c.translate(ax, ay);
    c.rotate(Phaser.Math.Clamp(-g.sa * 0.85, -0.5, 1.2));
    const sl = L.shoeL;
    paint(c, r, dark ? far(L.shoe) : L.shoe, () => {
      c.moveTo(-sl * 0.3, -shoeH * 0.9);
      c.lineTo(sl * 0.1, -shoeH * 0.9);
      c.quadraticCurveTo(sl * 0.7, -shoeH * 0.6, sl * 0.7, shoeH * 0.5);
      c.quadraticCurveTo(sl * 0.7, shoeH, sl * 0.55, shoeH);
      c.lineTo(-sl * 0.22, shoeH);
      c.quadraticCurveTo(-sl * 0.36, shoeH, -sl * 0.36, shoeH * 0.3);
      c.closePath();
    }, [-sl * 0.36, -shoeH, sl * 1.1, shoeH * 2], { dabs: 4, edge: 0.3, light: 0.15 });
    c.restore();
    seg(c, r, col, kx, ky, ax, ay, L.legW * 0.86, L.legW * 0.7);
    seg(c, r, col, 0, hipY, kx, ky, L.legW * 1.05, L.legW * 0.88);
  };

  arm(1);
  leg(1);
  leg(0);
  // skirt hangs over both legs
  if (L.skirt) {
    const hem = hipY + (L.thigh + L.shin) * 0.72;
    paint(c, r, L.skirt, () => {
      c.moveTo(-L.depth * 0.5, hipY - 8);
      c.lineTo(L.depth * 0.5, hipY - 8);
      c.quadraticCurveTo(L.depth * 0.9, hipY + 30, L.depth * 1.05, hem);
      c.quadraticCurveTo(0, hem + 5, -L.depth * 1.1, hem - 2);
      c.quadraticCurveTo(-L.depth * 0.9, hipY + 30, -L.depth * 0.5, hipY - 8);
      c.closePath();
    }, [-L.depth * 1.1, hipY - 8, L.depth * 2.2, hem - hipY + 12], { dabs: 30, edge: 0.2, dir: 1.45 });
  }
  // torso
  c.save();
  c.translate(0, hipY);
  c.rotate(lean);
  const d = L.depth;
  const T = L.torso;
  dot(c, L.skirt ? L.skirt : L.pants, 0, 0, d * 0.5);
  paint(c, r, L.shirt, () => {
    c.moveTo(-d * 0.52, 3);
    c.bezierCurveTo(-d * 0.6, -T * 0.4, -d * 0.52, -T * 0.8, -d * 0.3, -T - 1);
    c.quadraticCurveTo(d * 0.05, -T - 3.5, d * 0.34, -T + 1);
    c.bezierCurveTo(d * 0.62, -T * 0.72, d * 0.6, -T * 0.3, d * 0.54, 3);
    c.quadraticCurveTo(0, 6, -d * 0.52, 3);
    c.closePath();
  }, [-d * 0.6, -T - 3, d * 1.22, T + 8], { dabs: 14, edge: 0.2, dir: 1.3 });
  if (L.apron) {
    paint(c, r, L.apron, () => {
      c.moveTo(d * 0.05, -T * 0.72);
      c.lineTo(d * 0.56, -T * 0.66);
      c.quadraticCurveTo(d * 0.95, 30, d * 1.02, (L.thigh + L.shin) * 0.6);
      c.lineTo(-d * 0.1, (L.thigh + L.shin) * 0.62);
      c.quadraticCurveTo(d * 0.1, 0, d * 0.05, -T * 0.72);
      c.closePath();
    }, [-d * 0.1, -T * 0.72, d * 1.15, T * 0.72 + (L.thigh + L.shin) * 0.62], { dabs: 22, edge: 0.2, dir: 1.4 });
    limb(c, shade(L.apron, -0.08), -d * 0.5, -T * 0.34, d * 0.56, -T * 0.3, 2.4, 0);
  } else {
    // ribbed hem and collar give the knit some shape
    c.strokeStyle = rgba(shade(L.shirt, -0.3), 0.4);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-d * 0.5, -1);
    c.quadraticCurveTo(0, 2, d * 0.52, -1);
    c.stroke();
  }
  c.restore();
  // neck and head
  const ht = lean * 0.5 + (p.head || 0);
  const nx = sx + Math.sin(ht) * (L.neck + L.head * 0.86) + L.head * 0.12;
  const ny = sy - Math.cos(ht) * (L.neck + L.head * 0.86);
  limb(c, shade(SKIN, -0.1), sx, sy + 1, (sx + nx) / 2, (sy + ny) / 2, L.head * 0.62, 0);
  drawHead(c, r, L, nx, ny, ht, p);
  arm(0);
}

export const KID_FRAMES = { idle: [0, 1, 2, 3], walk: [4, 5, 6, 7, 8, 9, 10, 11], run: [12, 13, 14, 15, 16, 17, 18, 19], jump: 20, apex: 21, fall: 22, land: 23, reach: 24, sit: 25, cheer: 26, hold: 27 };
export const KID_FRAME = { w: 128, h: 176, ox: 64, oy: 164 };
export const TODDLER_FRAME = { w: 104, h: 128, ox: 52, oy: 118 };
export const KID_ORIGIN_Y = KID_FRAME.oy / KID_FRAME.h;
export const TODDLER_ORIGIN_Y = TODDLER_FRAME.oy / TODDLER_FRAME.h;

function kidPose(i: number, little: boolean): Pose {
  const F = KID_FRAMES;
  if (i <= 3) {
    const b = [0, 0.035, 0.06, 0.03][i];
    return { lean: 0.02 + b * 0.3, head: -b * 0.6, legs: [[0.12 + b, 0.14 + b * 2], [-0.1 + b, 0.1 + b * 2]], arms: [[0.06 - b, 0.16], [-0.1 + b, 0.14]], blink: i === 3 };
  }
  if (i >= F.walk[0] && i <= F.run[7]) {
    const run = i >= F.run[0];
    const t = ((i - (run ? F.run[0] : F.walk[0])) / 8) * Math.PI * 2;
    const A = run ? (little ? 0.8 : 0.95) : little ? 0.5 : 0.56;
    const K = run ? 1.75 : 1.0;
    const one = (ph: number): [number, number] => {
      const s = Math.sin(ph);
      // the knee folds while the leg swings forward, and is nearly straight on the ground
      const swing = Math.max(0, -Math.cos(ph - 0.5));
      return [s * A + (run ? 0.2 : 0.06), 0.1 + Math.pow(swing, 1.3) * K + (run ? Math.max(0, -s) * 0.35 : 0)];
    };
    const B = run ? 1.0 : 0.5;
    const armOne = (ph: number): [number, number] => [-Math.sin(ph) * B, run ? 1.35 + Math.sin(ph) * 0.25 : 0.25 + Math.max(0, -Math.sin(ph)) * 0.3];
    return { lean: run ? 0.24 : 0.07, head: run ? -0.14 : -0.02, legs: [one(t), one(t + Math.PI)], arms: [armOne(t), armOne(t + Math.PI)], air: run && (i - F.run[0]) % 4 === 1, mouth: run && false };
  }
  switch (i) {
    case F.jump:
      return { lean: 0.12, head: -0.25, legs: [[0.95, 1.45], [-0.35, 0.35]], arms: [[2.5, 0.2], [1.5, 0.7]], air: true, mouth: true };
    case F.apex:
      return { lean: 0.05, head: -0.1, legs: [[1.05, 1.6], [0.5, 1.35]], arms: [[1.9, 0.3], [-1.7, -0.3]], air: true };
    case F.fall:
      return { lean: -0.04, head: 0.1, legs: [[0.4, 0.5], [-0.2, 0.55]], arms: [[2.5, 0.25], [-2.3, -0.2]], air: true };
    case F.land:
      return { lean: 0.38, head: -0.2, legs: [[1.0, 1.75], [0.7, 1.75]], arms: [[-0.7, 0.3], [-1.0, 0.2]] };
    case F.reach:
      return { lean: 0.1, head: -0.1, legs: [[0.2, 0.12], [-0.22, 0.1]], arms: [[1.45, 0.15], [0.2, 0.3]] };
    case F.sit:
      return { lean: -0.06, head: 0, legs: [[1.45, 0.75], [1.3, 0.8]], arms: [[0.75, 0.7], [0.6, 0.8]], hipY: -12 };
    case F.cheer:
      return { lean: -0.04, head: -0.3, legs: [[0.22, 0.2], [-0.2, 0.1]], arms: [[2.75, 0.25], [2.3, 0.4]], mouth: true };
    default:
      return { lean: 0.02, head: 0, legs: [[0.12, 0.14], [-0.1, 0.1]], arms: [[0.06, 0.16], [-1.05, -0.1]] };
  }
}

// ---------------------------------------------------------------- dog
const DOG = '#2a2729';
const DOG_FAR = '#1d1b1f';
const SHEEN = '#77809a';
export interface DogPose {
  legs: [number, number, number, number];
  len?: [number, number, number, number];
  dy?: number;
  headDy?: number;
  headRot?: number;
  tail: number;
  mouth?: number;
  shut?: boolean;
  upside?: boolean;
  rot?: number;
  tongue?: boolean;
  shadow?: boolean;
  /** tuck the hind legs under (gallop gather) */
  tuck?: number;
  sit?: boolean;
}

export function drawDog(c: Ctx, r: Rng, p: DogPose, costume: string) {
  c.save();
  c.translate(80, 116);
  if (p.shadow !== false) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 56);
    g.addColorStop(0, 'rgba(40,36,60,0.36)');
    g.addColorStop(1, 'rgba(40,36,60,0)');
    c.save();
    c.translate(2, 1);
    c.scale(1, 0.16);
    c.fillStyle = g;
    c.fillRect(-56, -56, 112, 112);
    c.restore();
  }
  c.translate(0, p.dy || 0);
  if (p.upside) {
    c.translate(0, -46);
    c.scale(1, -1);
    c.translate(0, 46);
  }
  if (p.rot) {
    c.translate(-30, -38);
    c.rotate(p.rot);
    c.translate(30, 38);
  }
  const LL = p.len || [1, 1, 1, 1];
  const paw = (x: number, y: number, w: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    E(c, x + w * 0.35, y, w * 0.8, w * 0.48);
    c.fill();
  };
  const front = (hx: number, hy: number, a: number, l: number, col: string) => {
    const ex = hx + Math.sin(a) * l * 0.5;
    const ey = hy + Math.cos(a) * l * 0.5;
    const a2 = a * 0.78 - 0.06;
    const fx = ex + Math.sin(a2) * l * 0.5;
    const fy = ey + Math.cos(a2) * l * 0.5;
    seg(c, r, col, ex, ey, fx, fy, 8.5, 7);
    seg(c, r, col, hx, hy, ex, ey, 13, 8.5);
    paw(fx, fy + 1, 7.4, col);
  };
  const hind = (hx: number, hy: number, a: number, l: number, col: string) => {
    if (p.sit) {
      // folded haunch resting on the ground
      const q = -(p.rot || 0);
      const kx = hx + Math.sin(1.15 + q) * 23;
      const ky = hy + Math.cos(1.15 + q) * 23;
      const fx = kx + Math.sin(0.25 + q) * 15;
      const fy = ky + Math.cos(0.25 + q) * 15;
      seg(c, r, col, kx, ky, fx, fy, 9, 7);
      seg(c, r, col, hx, hy, kx, ky, 25, 14);
      c.save();
      c.translate(fx, fy);
      c.rotate(q);
      paw(4, 0, 8, col);
      c.restore();
      return;
    }
    const t = p.tuck || 0;
    const a1 = a + 0.5 + t * 0.5;
    const kx = hx + Math.sin(a1) * l * 0.42;
    const ky = hy + Math.cos(a1) * l * 0.42;
    const a2 = a - 0.75 - t * 0.3;
    const hox = kx + Math.sin(a2) * l * 0.38;
    const hoy = ky + Math.cos(a2) * l * 0.38;
    const a3 = a + 0.15 + t * 0.6;
    const fx = hox + Math.sin(a3) * l * 0.36;
    const fy = hoy + Math.cos(a3) * l * 0.36;
    seg(c, r, col, hox, hoy, fx, fy, 7, 6.2);
    seg(c, r, col, kx, ky, hox, hoy, 10.5, 7);
    seg(c, r, col, hx, hy, kx, ky, 19, 11);
    paw(fx, fy + 1, 7.2, col);
  };
  // tail: thin whip
  const tx = -47;
  const ty = -56;
  c.lineCap = 'round';
  c.strokeStyle = DOG;
  c.lineWidth = 4.6;
  c.beginPath();
  c.moveTo(tx + 3, ty + 2);
  c.quadraticCurveTo(tx - Math.cos(p.tail) * 13, ty - Math.sin(p.tail) * 13 - 2, tx - Math.cos(p.tail) * 26, ty - Math.sin(p.tail) * 26);
  c.stroke();
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(tx - Math.cos(p.tail) * 18, ty - Math.sin(p.tail) * 18);
  c.lineTo(tx - Math.cos(p.tail) * 31, ty - Math.sin(p.tail) * 31 + 1);
  c.stroke();
  // far legs
  hind(-27, -44, p.legs[0], 44 * LL[0], DOG_FAR);
  front(27, -42, p.legs[2], 40 * LL[2], DOG_FAR);
  // body: deep chest, tucked waist, strong rump
  const body = () => {
    c.moveTo(-48, -52);
    c.bezierCurveTo(-46, -70, -22, -72, 0, -69);
    c.bezierCurveTo(14, -68, 28, -74, 40, -70);
    c.bezierCurveTo(50, -64, 50, -46, 42, -36);
    c.bezierCurveTo(36, -28, 24, -27, 14, -31);
    c.bezierCurveTo(2, -36, -10, -40, -20, -38);
    c.bezierCurveTo(-34, -32, -47, -36, -48, -52);
    c.closePath();
  };
  paint(c, r, DOG, body, [-50, -74, 102, 50], { edge: 0, dabs: 40, light: 0.16, dir: 0.1 });
  // light on the back, shoulder and haunch
  c.save();
  c.beginPath();
  body();
  c.clip();
  c.lineCap = 'round';
  c.strokeStyle = rgba(SHEEN, 0.5);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-40, -65);
  c.bezierCurveTo(-20, -71, 10, -68, 36, -69);
  c.stroke();
  c.strokeStyle = rgba(SHEEN, 0.3);
  c.lineWidth = 5;
  c.beginPath();
  c.arc(26, -46, 15, -2.7, -1.1);
  c.stroke();
  c.beginPath();
  c.arc(-30, -48, 13, -2.9, -1.4);
  c.stroke();
  c.strokeStyle = 'rgba(255,214,150,0.28)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-42, -68);
  c.bezierCurveTo(-20, -73.5, 10, -70.5, 38, -71.5);
  c.stroke();
  c.restore();
  // chest blaze
  paint(c, r, '#e9e2d6', () => E(c, 41, -42, 5.5, 12, 0.38), [34, -54, 14, 24], { dabs: 5, edge: 0, light: 0.1 });
  // near legs
  hind(-31, -44, p.legs[1], 44 * LL[1], DOG);
  front(21, -42, p.legs[3], 40 * LL[3], DOG);
  // neck
  const hd = p.headDy || 0;
  seg(c, r, DOG, 30, -56, 45, -70 + hd * 0.6, 27, 21);
  // collar
  limb(c, '#b8483a', 30, -70 + hd * 0.3, 46, -57 + hd * 0.3, costume === 'cowboy' ? 9 : 4.5, 0.2);
  dot(c, '#e0bf6a', 40, -60 + hd * 0.3, 2.2);
  // head: broad skull, short strong muzzle
  c.save();
  c.translate(47, -73 + hd);
  c.rotate(p.headRot || 0);
  const m = p.mouth || 0;
  if (m) {
    c.fillStyle = '#6e3035';
    c.beginPath();
    c.moveTo(4, 8);
    c.lineTo(25, 8);
    c.lineTo(20, 12 + m * 1.6);
    c.lineTo(6, 11 + m);
    c.closePath();
    c.fill();
  }
  if (p.tongue || m) {
    paint(c, r, '#d98488', () => E(c, 17, 13 + m * 0.8, 4, 6.5, -0.15), [12, 6, 10, 15 + m], { dabs: 2, edge: 0.2, light: 0.1 });
  }
  if (m) limb(c, DOG, 5, 11 + m, 21, 12 + m * 1.6, 4.5, 0);
  const head = () => {
    c.moveTo(-15, -4);
    c.bezierCurveTo(-15, -17, 4, -19, 11, -12);
    c.bezierCurveTo(15, -8, 20, -7, 25, -5);
    c.bezierCurveTo(30, -3, 30, 5, 27, 8);
    c.bezierCurveTo(20, 11, 12, 11, 6, 10);
    c.bezierCurveTo(0, 16, -14, 12, -15, -4);
    c.closePath();
  };
  paint(c, r, DOG, head, [-15, -18, 45, 32], { edge: 0, dabs: 18, light: 0.18, dir: 0.2 });
  c.save();
  c.beginPath();
  head();
  c.clip();
  c.strokeStyle = rgba(SHEEN, 0.42);
  c.lineWidth = 3.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, -14);
  c.quadraticCurveTo(4, -17, 12, -9);
  c.lineTo(25, -3.5);
  c.stroke();
  c.strokeStyle = rgba(SHEEN, 0.22);
  c.lineWidth = 5;
  c.beginPath();
  c.arc(-2, 2, 9, -0.5, 1.6);
  c.stroke();
  c.restore();
  // rose ear
  paint(c, r, DOG_FAR, () => {
    c.moveTo(-4, -15);
    c.quadraticCurveTo(-17, -20, -18, -6);
    c.quadraticCurveTo(-12, -4, -7, -8);
    c.quadraticCurveTo(-3, -10, -4, -15);
    c.closePath();
  }, [-18, -20, 15, 16], { dabs: 3, edge: 0, light: 0.1 });
  // eye
  if (p.shut) {
    c.strokeStyle = '#8f8072';
    c.lineWidth = 1.7;
    c.beginPath();
    c.arc(8, -4, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  } else {
    dot(c, '#a8793f', 8, -5, 2.9);
    dot(c, '#1c120d', 8.5, -5, 1.9);
    dot(c, 'rgba(255,255,255,0.8)', 9.1, -5.8, 0.7);
    c.strokeStyle = 'rgba(10,8,10,0.8)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(8, -5, 3.4, -2.8, -0.4);
    c.stroke();
  }
  // nose and lip line
  dot(c, '#0f0d0f', 27.5, 0.5, 3.2);
  dot(c, 'rgba(255,255,255,0.3)', 27, -0.6, 1);
  c.strokeStyle = 'rgba(120,112,125,0.6)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(26, 6.5);
  c.quadraticCurveTo(15, 9.5, 6, 7);
  c.stroke();
  if (costume === 'space') {
    c.fillStyle = 'rgba(200,230,250,0.16)';
    c.beginPath();
    c.arc(6, -2, 31, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineWidth = 2.4;
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.65)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(6, -2, 24, -2.5, -1.7);
    c.stroke();
    limb(c, '#d6d0e2', -3, -31, -7, -42, 2.5, 0.2);
    dot(c, '#f2c66d', -7, -44, 3.5);
  }
  c.restore();
  c.restore();
}

/** dog sprite origin: feet on the ground line of the frame */
export const DOG_ORIGIN_Y = 116 / 130;
export const DOG_FRAMES = { idle: [0, 1], run: [2, 3, 4, 5, 6, 7], sit: 8, dig: [9, 10], roll: [11, 12], shake: [13, 14], sneeze: 15, bark: 16, sitwag: 17, walk: [18, 19, 20, 21, 22, 23] };
function dogPose(i: number): DogPose {
  if (i === 0) return { legs: [0.06, -0.06, 0.05, -0.08], tail: 0.9 };
  if (i === 1) return { legs: [0.06, -0.06, 0.05, -0.08], tail: 0.45, headDy: 1, tongue: true };
  if (i >= 2 && i <= 7) {
    // gallop: hind legs drive together, front legs reach together, the back flexes
    const ph = ((i - 2) / 6) * Math.PI * 2;
    const h = Math.sin(ph);
    const f = Math.sin(ph + 2.2);
    return { legs: [h * 0.95 - 0.1, h * 0.95 + 0.12, f * 1.0 + 0.1, f * 1.0 + 0.3], tuck: Math.max(0, h) * 0.9, rot: Math.sin(ph + 0.9) * 0.13, dy: -6 - Math.abs(Math.sin(ph + 0.6)) * 9, tail: 0.15 + Math.sin(ph) * 0.2, tongue: true, headDy: Math.sin(ph + 1) * 2, shadow: true };
  }
  if (i >= 18 && i <= 23) {
    const ph = ((i - 18) / 6) * Math.PI * 2;
    return { legs: [Math.sin(ph) * 0.5, Math.sin(ph + Math.PI) * 0.5, Math.sin(ph + Math.PI * 0.5) * 0.5, Math.sin(ph + Math.PI * 1.5) * 0.5], dy: -Math.abs(Math.sin(ph * 2)) * 1.5, tail: 0.5 + Math.sin(ph * 2) * 0.3, headDy: Math.sin(ph * 2) * 1.5 };
  }
  if (i === 8 || i === 17) return { sit: true, rot: -0.42, dy: 18, len: [0.45, 0.45, 1.2, 1.2], legs: [1.5, 1.5, -0.42, -0.5], tail: i === 8 ? 0.2 : 0.7, tongue: i === 17 };
  if (i === 9) return { rot: 0.28, len: [1, 1, 0.62, 0.62], legs: [-0.2, -0.3, 0.7, -0.5], headDy: 8, headRot: 0.5, tail: 1.2 };
  if (i === 10) return { rot: 0.28, len: [1, 1, 0.62, 0.62], legs: [-0.2, -0.3, -0.5, 0.7], headDy: 8, headRot: 0.5, tail: 0.8 };
  if (i === 11) return { upside: true, dy: 18, headDy: 12, legs: [0.5, -0.3, 0.4, -0.5], len: [0.8, 0.8, 0.8, 0.8], tail: 0.2, tongue: true, shut: true };
  if (i === 12) return { upside: true, dy: 18, headDy: 12, legs: [-0.3, 0.5, -0.5, 0.4], len: [0.8, 0.8, 0.8, 0.8], tail: 0.6, tongue: true, shut: true };
  if (i === 13) return { legs: [0.2, 0.1, -0.1, -0.2], tail: 1.3, headRot: -0.35, shut: true };
  if (i === 14) return { legs: [-0.1, -0.2, 0.2, 0.1], tail: 0.1, headRot: 0.35, shut: true };
  if (i === 15) return { legs: [0.1, 0, 0.3, 0.2], tail: 0.4, headDy: 12, headRot: 0.55, shut: true, mouth: 3 };
  return { legs: [0.1, 0, -0.1, -0.15], tail: 1.1, headRot: -0.4, mouth: 5 };
}

// ---------------------------------------------------------------- mom
function momPose(i: number): Pose {
  if (i === 1) return { lean: 0.03, head: -0.05, legs: [[0.06, 0.05], [-0.05, 0.05]], arms: [[1.25, 0.2], [0.1, 1.1]], mouth: true };
  return { lean: 0.02, head: 0.04, legs: [[0.06, 0.05], [-0.05, 0.05]], arms: [[-0.3, 1.75], [0.1, 1.1]] };
}

// ---------------------------------------------------------------- alien, cat, butterfly
function drawAlien(c: Ctx, r: Rng, i: number) {
  c.save();
  c.translate(45, 86);
  const col = '#8fd0c0';
  const bounce = i === 1 ? -4 : 0;
  limb(c, col, -12, -52 + bounce, -18, -74 + bounce, 4);
  limb(c, col, 12, -52 + bounce, 18, -74 + bounce, 4);
  dot(c, '#fdf6e3', -18, -76 + bounce, 8);
  dot(c, '#fdf6e3', 18, -76 + bounce, 8);
  dot(c, '#3d3550', -17, -75 + bounce, 4);
  dot(c, '#3d3550', 19, -75 + bounce, 4);
  dot(c, '#fff', -15.5, -77 + bounce, 1.4);
  dot(c, '#fff', 20.5, -77 + bounce, 1.4);
  if (i === 1) {
    limb(c, col, -22, -34, -34, -56, 6);
    limb(c, col, 22, -34, 34, -56, 6);
  } else {
    limb(c, col, -22, -30, -28, -14, 6);
    limb(c, col, 22, -30, 28, -14, 6);
  }
  paint(c, r, col, () => blobPath2(c, 0, -30 + bounce, 27, 30), [-27, -60 + bounce, 54, 60], { dabs: 5 });
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  E(c, 0, -20 + bounce, 15, 13);
  c.fill();
  c.fillStyle = 'rgba(240,150,150,0.5)';
  c.beginPath();
  E(c, -15, -36 + bounce, 5, 3.5);
  E(c, 15, -36 + bounce, 5, 3.5);
  c.fill();
  c.strokeStyle = '#3d6a60';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  if (i === 1) c.arc(0, -40 + bounce, 7, 0.1 * Math.PI, 0.9 * Math.PI);
  else c.arc(0, -38, 4, 0.2 * Math.PI, 0.8 * Math.PI);
  c.stroke();
  c.restore();
}
function blobPath2(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.moveTo(x - rx, y + ry * 0.6);
  c.bezierCurveTo(x - rx * 1.1, y - ry * 1.2, x + rx * 1.1, y - ry * 1.2, x + rx, y + ry * 0.6);
  c.quadraticCurveTo(x + rx * 0.8, y + ry, x, y + ry);
  c.quadraticCurveTo(x - rx * 0.8, y + ry, x - rx, y + ry * 0.6);
  c.closePath();
}

function drawCat(c: Ctx, r: Rng, i: number) {
  c.save();
  c.translate(55, 74);
  const col = '#d99a55';
  const dark = '#b87736';
  if (i === 0) {
    // sitting
    c.strokeStyle = col;
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-14, -6);
    c.quadraticCurveTo(-36, -4, -30, -24);
    c.stroke();
    paint(c, r, col, () => { E(c, -2, -20, 17, 21); }, [-19, -41, 34, 42], { dabs: 3 });
    limb(c, col, 6, -18, 8, -3, 6);
    limb(c, col, -2, -18, 0, -3, 6);
    paint(c, r, col, () => { E(c, 6, -46, 14, 12); P(c, [-5, -52, -3, -66, 5, -56]); P(c, [8, -57, 16, -67, 18, -52]); }, [-8, -67, 28, 34], { dabs: 2 });
    c.strokeStyle = dark;
    c.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.moveTo(-16 + k * 2, -28 + k * 7);
      c.lineTo(-8 + k * 2, -26 + k * 7);
      c.stroke();
    }
    dot(c, '#4a5a2a', 2, -47, 2);
    dot(c, '#4a5a2a', 12, -47, 2);
    dot(c, '#d98f8f', 7.5, -42, 1.5);
  } else {
    const ph = i === 1 ? 0.7 : -0.7;
    c.strokeStyle = col;
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-24, -26);
    c.quadraticCurveTo(-44, -30, -46, -44);
    c.stroke();
    limb(c, dark, -18, -22, -18 + Math.sin(ph) * 20, -22 + Math.cos(ph) * 18, 6);
    limb(c, dark, 14, -22, 14 - Math.sin(ph) * 20, -22 + Math.cos(ph) * 18, 6);
    paint(c, r, col, () => E(c, -2, -28, 26, 12), [-28, -40, 52, 24], { dabs: 3 });
    limb(c, col, -20, -22, -20 - Math.sin(ph) * 20, -22 + Math.cos(ph) * 18, 6);
    limb(c, col, 16, -22, 16 + Math.sin(ph) * 20, -22 + Math.cos(ph) * 18, 6);
    paint(c, r, col, () => { E(c, 28, -38, 13, 11); P(c, [18, -44, 20, -57, 27, -47]); P(c, [30, -48, 38, -57, 39, -44]); }, [15, -57, 26, 30], { dabs: 2 });
    dot(c, '#4a5a2a', 31, -39, 2);
    dot(c, '#d98f8f', 40, -35, 1.5);
  }
  c.restore();
}

function drawButterfly(c: Ctx, r: Rng, i: number, col: string) {
  c.save();
  c.translate(24, 20);
  const w = i === 0 ? 1 : 0.35;
  for (const s of [-1, 1]) {
    paint(c, r, col, () => { E(c, s * 9 * w, -4, 10 * w, 9, s * 0.4); E(c, s * 7 * w, 7, 7 * w, 6, -s * 0.4); }, [s > 0 ? 0 : -20, -14, 20, 28], { dabs: 2, edge: 0.6 });
  }
  limb(c, '#3d3028', 0, -8, 0, 9, 2.6, 0);
  c.restore();
}

export function makeCharacters(scene: Phaser.Scene) {
  const person = (key: string, F: { w: number; h: number; ox: number; oy: number }, n: number, L: Look, pose: (i: number) => Pose) =>
    sheet(scene, key, F.w, F.h, n, (c, i, r) => {
      lit(c, F.w, F.h, (s) => {
        s.translate(F.ox, F.oy);
        drawPerson(s, r, L, pose(i));
      });
    });
  person('kid', KID_FRAME, 28, BIG, (i) => kidPose(i, false));
  person('toddler', TODDLER_FRAME, 28, LITTLE, (i) => kidPose(i, true));
  person('mom', { w: 140, h: 260, ox: 66, oy: 250 }, 2, MOM, momPose);
  for (const costume of ['', 'space']) {
    sheet(scene, costume ? `dog_${costume}` : 'dog', 176, 130, 24, (c, i, r) => lit(c, 176, 130, (s) => drawDog(s, r, dogPose(i), costume), true, 0.7));
  }
  sheet(scene, 'alien', 90, 92, 2, (c, i, r) => drawAlien(c, r, i));
  sheet(scene, 'cat', 110, 80, 3, (c, i, r) => drawCat(c, r, i));
  sheet(scene, 'butterfly', 48, 40, 2, (c, i, r) => drawButterfly(c, r, i, '#e8973f'));
  sheet(scene, 'butterfly_b', 48, 40, 2, (c, i, r) => drawButterfly(c, r, i, '#b9a4d8'));
  sheet(scene, 'butterfly_c', 48, 40, 2, (c, i, r) => drawButterfly(c, r, i, '#f1e3a0'));

  const A = scene.anims;
  const mk = (key: string, texKey: string, frames: number[], rate: number, repeat = -1) => {
    if (A.exists(key)) A.remove(key);
    A.create({ key, frames: frames.map((f) => ({ key: texKey, frame: f })), frameRate: rate, repeat });
  };
  for (const k of ['kid', 'toddler']) {
    mk(`${k}_idle`, k, [0, 1, 2, 1, 0, 1, 2, 3], 3.2);
    mk(`${k}_walk`, k, KID_FRAMES.walk, k === 'kid' ? 14 : 17);
    mk(`${k}_run`, k, KID_FRAMES.run, k === 'kid' ? 19 : 22);
    mk(`${k}_jump`, k, [KID_FRAMES.jump], 1);
    mk(`${k}_apex`, k, [KID_FRAMES.apex], 1);
    mk(`${k}_fall`, k, [KID_FRAMES.fall], 1);
    mk(`${k}_land`, k, [KID_FRAMES.land], 1);
    mk(`${k}_reach`, k, [KID_FRAMES.reach], 1);
    mk(`${k}_sit`, k, [KID_FRAMES.sit], 1);
    mk(`${k}_cheer`, k, [KID_FRAMES.cheer, KID_FRAMES.idle[0]], 4);
    mk(`${k}_hold`, k, [KID_FRAMES.hold], 1);
  }
  for (const k of ['dog', 'dog_space']) {
    mk(`${k}_idle`, k, DOG_FRAMES.idle, 3);
    mk(`${k}_walk`, k, DOG_FRAMES.walk, 13);
    mk(`${k}_run`, k, DOG_FRAMES.run, 17);
    mk(`${k}_sit`, k, [DOG_FRAMES.sit, DOG_FRAMES.sitwag], 3);
    mk(`${k}_dig`, k, DOG_FRAMES.dig, 9);
    mk(`${k}_roll`, k, DOG_FRAMES.roll, 4);
    mk(`${k}_shake`, k, DOG_FRAMES.shake, 16);
    mk(`${k}_sneeze`, k, [DOG_FRAMES.sneeze], 1);
    mk(`${k}_bark`, k, [DOG_FRAMES.bark, DOG_FRAMES.idle[0]], 5);
  }
  mk('mom_talk', 'mom', [1, 0], 2.5);
  mk('alien_happy', 'alien', [1, 0], 4);
  mk('cat_run', 'cat', [1, 2], 10);
  for (const k of ['butterfly', 'butterfly_b', 'butterfly_c']) mk(`${k}_fly`, k, [0, 1], 9);
}
