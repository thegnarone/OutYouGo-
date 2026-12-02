// Procedural character sheets: the two kids, the dog (with per-world costumes), Mom,
// the shy alien, the cat and butterflies. Frame indices are exported so real
// spritesheets can replace these with the same layout.
import Phaser from 'phaser';
import { Ctx, Rng, paint, E, R, P, limb, dot, rgba, shade, sheet } from './paint';

const SKIN = '#f7dcc8';
const HAIR = '#8f4426';

export interface KidLook {
  S: number;
  leg: number;
  torsoH: number;
  torsoW: number;
  head: number;
  arm: number;
  shirt: string;
  pants: string;
  shoe: string;
  tuft: boolean;
  overalls: boolean;
}
export const BIG: KidLook = { S: 1.08, leg: 30, torsoH: 32, torsoW: 26, head: 18, arm: 24, shirt: '#dfae4a', pants: '#4f8c8e', shoe: '#b5533c', tuft: false, overalls: true };
export const LITTLE: KidLook = { S: 1, leg: 16, torsoH: 24, torsoW: 25, head: 17, arm: 17, shirt: '#d98888', pants: '#7f9fc0', shoe: '#f4e8cf', tuft: true, overalls: false };

interface KidPose {
  la: number;
  lb: number;
  aa: number;
  ab: number;
  bob?: number;
  sit?: boolean;
  mouth?: number;
  shadow?: boolean;
}

export function drawHead(c: Ctx, r: Rng, L: KidLook, hy: number, mouth = 0) {
  const hr = L.head;
  paint(c, r, SKIN, () => E(c, 1, hy, hr, hr * 0.96), [-hr, hy - hr, hr * 2 + 2, hr * 2], { edge: 0.3, dabs: 3 });
  c.fillStyle = 'rgba(235,130,110,0.3)';
  c.beginPath();
  E(c, hr * 0.45, hy + hr * 0.34, hr * 0.26, hr * 0.2);
  c.fill();
  c.fillStyle = '#4a3024';
  c.beginPath();
  E(c, hr * 0.26, hy - 1, 2.1, 2.7);
  E(c, hr * 0.74, hy - 1, 1.9, 2.6);
  c.fill();
  dot(c, 'rgba(255,255,255,0.8)', hr * 0.26 + 0.7, hy - 2, 0.8);
  dot(c, 'rgba(255,255,255,0.8)', hr * 0.74 + 0.7, hy - 2, 0.8);
  // freckles
  c.fillStyle = 'rgba(180,100,70,0.45)';
  [[0.38, 0.14], [0.52, 0.2], [0.64, 0.13]].forEach(([fx, fy]) => dot(c, 'rgba(180,100,70,0.45)', hr * fx, hy + hr * fy, 0.9));
  if (mouth) {
    c.fillStyle = '#b5544a';
    c.beginPath();
    E(c, hr * 0.5, hy + hr * 0.5, 3.6, 4.2);
    c.fill();
  } else {
    c.strokeStyle = '#8a4a3c';
    c.lineWidth = 1.7;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(hr * 0.5, hy + hr * 0.32, 4.6, 0.12 * Math.PI, 0.88 * Math.PI);
    c.stroke();
  }
  // hair
  paint(
    c,
    r,
    HAIR,
    () => {
      c.moveTo(-hr - 1, hy + 6);
      c.bezierCurveTo(-hr - 7, hy - hr * 0.9, -hr * 0.4, hy - hr - 8, 3, hy - hr - 4);
      c.bezierCurveTo(hr * 0.8, hy - hr - 4, hr + 5, hy - hr * 0.6, hr + 1, hy - hr * 0.22);
      c.quadraticCurveTo(hr * 0.55, hy - hr * 0.66, hr * 0.1, hy - hr * 0.46);
      c.quadraticCurveTo(-hr * 0.35, hy - hr * 0.4, -hr * 0.5, hy + 2);
      c.quadraticCurveTo(-hr * 0.6, hy + 8, -hr - 1, hy + 6);
      c.closePath();
    },
    [-hr - 6, hy - hr - 8, hr * 2 + 12, hr + 16],
    { edge: 0.35, dabs: 5 }
  );
  c.strokeStyle = rgba(shade(HAIR, 0.3), 0.5);
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-hr * 0.7, hy - hr * 0.5);
  c.quadraticCurveTo(-hr * 0.2, hy - hr - 2, hr * 0.5, hy - hr * 0.8);
  c.stroke();
  if (L.tuft) {
    paint(c, r, HAIR, () => { E(c, 1, hy - hr - 4, 3.5, 5, -0.5); E(c, 5, hy - hr - 3, 3, 3.5, 0.4); }, [-6, hy - hr - 12, 16, 14], { dabs: 1 });
  } else {
    paint(c, r, HAIR, () => { E(c, -hr * 0.7, hy - hr * 0.8, 4, 3, 0.6); E(c, hr * 0.5, hy - hr - 2, 5, 2.5, 0.2); E(c, -hr - 1, hy - 1, 3.5, 6); }, [-hr - 6, hy - hr - 10, hr * 2, 16], { dabs: 2 });
  }
}

export function drawKid(c: Ctx, r: Rng, L: KidLook, p: KidPose) {
  const bob = p.bob || 0;
  let hipY = -L.leg + bob;
  if (p.sit) hipY = -9;
  const top = hipY - L.torsoH;
  const shY = top + 7;
  const hy = top - L.head + 4;
  if (p.shadow !== false) {
    c.fillStyle = 'rgba(70,50,40,0.13)';
    c.beginPath();
    E(c, 0, 1, 22, 4.5);
    c.fill();
  }
  const arm = (sx: number, a: number, dark: boolean) => {
    const ex = sx + Math.sin(a) * L.arm;
    const ey = shY + Math.cos(a) * L.arm;
    const mx = sx + Math.sin(a) * L.arm * 0.55;
    const my = shY + Math.cos(a) * L.arm * 0.55;
    limb(c, dark ? shade(SKIN, -0.12) : SKIN, mx, my, ex, ey, 5.5);
    limb(c, dark ? shade(L.shirt, -0.16) : L.shirt, sx, shY, mx, my, 7.5);
  };
  const leg = (hx: number, a: number, dark: boolean) => {
    const len = L.leg - 3;
    const fx = hx + Math.sin(a) * len;
    const fy = hipY + Math.cos(a) * len;
    limb(c, dark ? shade(L.pants, -0.16) : L.pants, hx, hipY, fx, fy, 9);
    const col = dark ? shade(L.shoe, -0.12) : L.shoe;
    paint(c, r, col, () => E(c, fx + 3, fy + 0.5, 7.5, 4.4), [fx - 5, fy - 4, 16, 9], { dabs: 1 });
  };
  arm(-3, p.ab, true);
  leg(-4, p.lb, true);
  leg(4, p.la, false);
  paint(c, r, L.shirt, () => R(c, -L.torsoW / 2, top, L.torsoW, L.torsoH + 3, 10), [-L.torsoW / 2, top, L.torsoW, L.torsoH + 3]);
  if (!L.overalls) {
    c.strokeStyle = 'rgba(255,245,230,0.6)';
    c.lineWidth = 2.4;
    for (let y = top + 9; y < hipY - 12; y += 6) {
      c.beginPath();
      c.moveTo(-L.torsoW / 2 + 2, y);
      c.lineTo(L.torsoW / 2 - 2, y);
      c.stroke();
    }
  }
  paint(c, r, L.pants, () => R(c, -L.torsoW / 2, hipY - 11, L.torsoW, 15, 6), [-L.torsoW / 2, hipY - 11, L.torsoW, 15], { dabs: 2 });
  if (L.overalls) {
    paint(c, r, L.pants, () => R(c, -8, top + 12, 17, L.torsoH - 20, 3), [-8, top + 12, 17, L.torsoH - 20], { dabs: 1 });
    limb(c, L.pants, -7, top + 3, -6, top + 13, 3.5, 0.2);
    limb(c, L.pants, 8, top + 3, 7, top + 13, 3.5, 0.2);
    dot(c, '#f1d98a', -5, top + 14, 1.5);
    dot(c, '#f1d98a', 6, top + 14, 1.5);
  }
  drawHead(c, r, L, hy, p.mouth);
  arm(4, p.aa, false);
}

export const KID_FRAMES = { idle: [0, 1], walk: [2, 3, 4, 5, 6, 7], jump: 8, fall: 9, reach: 10, sit: 11, cheer: 12, hold: 13 };

function kidPose(i: number): KidPose {
  if (i === 0) return { la: 0.06, lb: -0.06, aa: 0.12, ab: -0.12 };
  if (i === 1) return { la: 0.06, lb: -0.06, aa: 0.16, ab: -0.16, bob: 1.2 };
  if (i >= 2 && i <= 7) {
    const ph = ((i - 2) / 6) * Math.PI * 2;
    return { la: Math.sin(ph) * 0.62, lb: -Math.sin(ph) * 0.62, aa: -Math.sin(ph) * 0.75, ab: Math.sin(ph) * 0.75, bob: 1 - Math.abs(Math.cos(ph)) * 2.4 };
  }
  if (i === 8) return { la: 0.55, lb: -0.4, aa: 2.5, ab: -2.4, shadow: false, mouth: 1 };
  if (i === 9) return { la: 0.25, lb: -0.25, aa: 1.9, ab: -1.9, shadow: false };
  if (i === 10) return { la: 0.1, lb: -0.1, aa: 1.45, ab: 1.2 };
  if (i === 11) return { la: 1.35, lb: 1.25, aa: 0.7, ab: 0.5, sit: true, shadow: false };
  if (i === 12) return { la: 0.15, lb: -0.15, aa: 2.75, ab: -2.75, bob: -2, mouth: 1 };
  return { la: 0.06, lb: -0.06, aa: 0.12, ab: -1.15 };
}

// ---------------------------------------------------------------- dog
const DOG = '#2b2827';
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
}

export function drawDog(c: Ctx, r: Rng, p: DogPose, costume: string) {
  c.save();
  c.translate(80, 116);
  if (p.shadow !== false) {
    c.fillStyle = 'rgba(70,50,40,0.14)';
    c.beginPath();
    E(c, 0, 1, 50, 6);
    c.fill();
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
  const leg = (hx: number, hy: number, a: number, l: number, w: number, col: string) => {
    const fx = hx + Math.sin(a) * l;
    const fy = hy + Math.cos(a) * l;
    limb(c, col, hx, hy, fx, fy, w, 0.25);
    c.fillStyle = col;
    c.beginPath();
    E(c, fx + 3, fy + 1, w * 0.72, w * 0.45);
    c.fill();
  };
  const far = '#3b3736';
  // tail
  const tx = -46;
  const ty = -54;
  c.lineCap = 'round';
  c.strokeStyle = DOG;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(tx, ty);
  c.quadraticCurveTo(tx - Math.cos(p.tail) * 12, ty - Math.sin(p.tail) * 12 - 2, tx - Math.cos(p.tail) * 24, ty - Math.sin(p.tail) * 24);
  c.stroke();
  // far legs
  leg(-26, -40, p.legs[0], 36 * LL[0], 10, far);
  leg(26, -40, p.legs[2], 36 * LL[2], 9, far);
  // body
  paint(
    c,
    r,
    DOG,
    () => {
      E(c, -28, -48, 19, 18);
      E(c, -4, -49, 32, 17);
      E(c, 22, -49, 23, 22);
    },
    [-50, -74, 98, 50],
    { edge: 0, dabs: 0, light: 0.1 }
  );
  // muscle sheen
  c.strokeStyle = 'rgba(125,125,145,0.4)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-38, -60);
  c.quadraticCurveTo(-8, -68, 24, -66);
  c.stroke();
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(22, -48, 15, -2.6, -1.2);
  c.stroke();
  c.beginPath();
  c.arc(-30, -46, 12, -2.8, -1.5);
  c.stroke();
  // chest blaze
  c.fillStyle = 'rgba(245,240,230,0.92)';
  c.beginPath();
  E(c, 36, -42, 6, 12, 0.35);
  c.fill();
  // near legs
  leg(-32, -40, p.legs[1], 36 * LL[1], 11, DOG);
  leg(18, -40, p.legs[3], 36 * LL[3], 10, DOG);
  // neck
  limb(c, DOG, 30, -58, 42, -68 + (p.headDy || 0) * 0.5, 22, 0);
  // collar
  if (costume !== 'cowboy') limb(c, '#c8553d', 28, -68 + (p.headDy || 0) * 0.3, 43, -55 + (p.headDy || 0) * 0.3, 4.5, 0.2);
  else limb(c, '#c8553d', 26, -66, 44, -52, 9, 0.2);
  // head
  c.save();
  c.translate(46, -72 + (p.headDy || 0));
  c.rotate(p.headRot || 0);
  const m = p.mouth || 0;
  if (m) {
    c.fillStyle = '#7a3a3a';
    c.beginPath();
    E(c, 13, 11 + m * 0.5, 9, 4 + m);
    c.fill();
  }
  if (p.tongue || m) {
    c.fillStyle = '#e58d8d';
    c.beginPath();
    E(c, 16, 14 + m, 4, 6);
    c.fill();
  }
  paint(c, r, DOG, () => { E(c, 0, 0, 17, 15); E(c, 14, 5, 11.5, 9); }, [-17, -15, 44, 30], { edge: 0, dabs: 0, light: 0.12 });
  // ear
  c.fillStyle = '#1e1b1b';
  c.beginPath();
  c.moveTo(-5, -13);
  c.quadraticCurveTo(-19, -17, -17, -2);
  c.quadraticCurveTo(-10, -5, -3, -9);
  c.closePath();
  c.fill();
  // cheek sheen
  c.strokeStyle = 'rgba(125,125,145,0.4)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 12, -2.4, -1.0);
  c.stroke();
  // eye
  if (p.shut) {
    c.strokeStyle = '#8a7a6a';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(7, -3, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  } else {
    dot(c, '#d9b98a', 7, -4, 3.1);
    dot(c, '#2a1a12', 7.6, -4, 2);
    dot(c, 'rgba(255,255,255,0.85)', 8.2, -4.8, 0.8);
  }
  dot(c, '#141212', 24.5, 2, 3.3);
  dot(c, 'rgba(255,255,255,0.35)', 24, 1, 1);
  c.strokeStyle = 'rgba(150,130,125,0.7)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(22, 9);
  c.quadraticCurveTo(13, 14, 5, 9);
  c.stroke();
  if (costume === 'space') {
    c.fillStyle = 'rgba(200,230,250,0.2)';
    c.beginPath();
    c.arc(5, 0, 30, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 2.6;
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(5, 0, 23, -2.5, -1.7);
    c.stroke();
    limb(c, '#d6d0e2', -4, -29, -8, -40, 2.5, 0.2);
    dot(c, '#f2c66d', -8, -42, 3.5);
  }
  c.restore();
  c.restore();
}

/** dog sprite origin: feet on the ground line of the frame */
export const DOG_ORIGIN_Y = 116 / 130;
export const DOG_FRAMES = { idle: [0, 1], run: [2, 3, 4, 5, 6, 7], sit: 8, dig: [9, 10], roll: [11, 12], shake: [13, 14], sneeze: 15, bark: 16, sitwag: 17 };
function dogPose(i: number): DogPose {
  if (i === 0) return { legs: [0.08, -0.06, 0.06, -0.08], tail: 0.9 };
  if (i === 1) return { legs: [0.08, -0.06, 0.06, -0.08], tail: 0.45, headDy: 1, tongue: true };
  if (i >= 2 && i <= 7) {
    const ph = ((i - 2) / 6) * Math.PI * 2;
    return { legs: [Math.sin(ph) * 0.85, Math.sin(ph + 0.7) * 0.85, Math.sin(ph + Math.PI) * 0.85, Math.sin(ph + Math.PI + 0.7) * 0.85], dy: -Math.abs(Math.sin(ph)) * 5, tail: 0.25, tongue: true };
  }
  if (i === 8 || i === 17) return { rot: -0.42, dy: 18, len: [0.45, 0.45, 1.2, 1.2], legs: [1.5, 1.5, -0.42, -0.5], tail: i === 8 ? 0.2 : 0.7, tongue: i === 17 };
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
function drawMom(c: Ctx, r: Rng, i: number) {
  c.save();
  c.translate(70, 250);
  c.fillStyle = 'rgba(70,50,40,0.13)';
  c.beginPath();
  E(c, 0, 1, 40, 6);
  c.fill();
  const dress = '#8fa58a';
  const apron = '#f4ead6';
  // legs
  limb(c, SKIN, -9, -40, -9, -8, 8);
  limb(c, SKIN, 9, -40, 9, -8, 8);
  paint(c, r, '#a8674a', () => { E(c, -7, -4, 11, 5); E(c, 12, -4, 11, 5); }, [-18, -9, 42, 10], { dabs: 1 });
  // back arm
  limb(c, shade(dress, -0.12), -18, -160, -26, -128, 10);
  limb(c, shade(SKIN, -0.1), -26, -128, -16, -112, 7);
  // dress
  paint(c, r, dress, () => { P(c, [-20, -170, 20, -170, 24, -120, 36, -32, -36, -32, -24, -120]); }, [-36, -170, 72, 140]);
  paint(c, r, apron, () => { R(c, -15, -148, 30, 34, 6); P(c, [-17, -118, 17, -118, 26, -44, -26, -44]); }, [-26, -148, 52, 106], { dabs: 4 });
  limb(c, apron, -14, -168, -10, -146, 3, 0.2);
  limb(c, apron, 14, -168, 10, -146, 3, 0.2);
  dot(c, '#d98f8f', 0, -100, 5);
  // neck + head
  limb(c, SKIN, 0, -176, 0, -168, 9, 0);
  const hy = -196;
  paint(c, r, SKIN, () => E(c, 1, hy, 21, 22), [-21, hy - 22, 44, 44], { dabs: 3 });
  c.fillStyle = 'rgba(235,130,110,0.28)';
  c.beginPath();
  E(c, 10, hy + 8, 6, 4.5);
  c.fill();
  c.fillStyle = '#4a3024';
  c.beginPath();
  E(c, 5, hy - 2, 2.2, 2.8);
  E(c, 15, hy - 2, 2, 2.6);
  c.fill();
  c.strokeStyle = '#8a4a3c';
  c.lineWidth = 1.8;
  c.lineCap = 'round';
  c.beginPath();
  if (i === 1) {
    c.fillStyle = '#b5544a';
    E(c, 10, hy + 11, 4, 4.5);
    c.fill();
  } else {
    c.arc(10, hy + 7, 5.5, 0.12 * Math.PI, 0.88 * Math.PI);
    c.stroke();
  }
  // hair with bun
  paint(
    c,
    r,
    HAIR,
    () => {
      c.moveTo(-22, hy + 10);
      c.bezierCurveTo(-30, hy - 22, -8, hy - 32, 6, hy - 26);
      c.bezierCurveTo(20, hy - 26, 26, hy - 12, 22, hy - 6);
      c.quadraticCurveTo(10, hy - 16, -2, hy - 12);
      c.quadraticCurveTo(-12, hy - 8, -12, hy + 8);
      c.quadraticCurveTo(-16, hy + 14, -22, hy + 10);
      c.closePath();
      E(c, -14, hy - 28, 11, 10);
    },
    [-30, hy - 40, 58, 56],
    { dabs: 6 }
  );
  // front arm: on hip, or pointing to the door
  if (i === 1) {
    limb(c, dress, 18, -160, 40, -150, 10);
    limb(c, SKIN, 40, -150, 60, -158, 7);
  } else {
    limb(c, dress, 18, -160, 30, -134, 10);
    limb(c, SKIN, 30, -134, 20, -116, 7);
  }
  c.restore();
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
  sheet(scene, 'kid', 96, 124, 14, (c, i, r) => {
    c.translate(48, 117);
    c.scale(BIG.S, BIG.S);
    drawKid(c, r, BIG, kidPose(i));
  });
  sheet(scene, 'toddler', 84, 100, 14, (c, i, r) => {
    c.translate(42, 93);
    const p = kidPose(i);
    // toddlers waddle: smaller swing
    drawKid(c, r, LITTLE, { ...p, la: p.la * 0.85, lb: p.lb * 0.85 });
  });
  for (const costume of ['', 'space']) {
    sheet(scene, costume ? `dog_${costume}` : 'dog', 176, 130, 18, (c, i, r) => drawDog(c, r, dogPose(i), costume));
  }
  sheet(scene, 'mom', 140, 260, 2, (c, i, r) => drawMom(c, r, i));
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
    mk(`${k}_idle`, k, KID_FRAMES.idle, 1.6);
    mk(`${k}_walk`, k, KID_FRAMES.walk, 9);
    mk(`${k}_run`, k, KID_FRAMES.walk, 15);
    mk(`${k}_jump`, k, [KID_FRAMES.jump], 1);
    mk(`${k}_fall`, k, [KID_FRAMES.fall], 1);
    mk(`${k}_reach`, k, [KID_FRAMES.reach], 1);
    mk(`${k}_sit`, k, [KID_FRAMES.sit], 1);
    mk(`${k}_cheer`, k, [KID_FRAMES.cheer, KID_FRAMES.idle[0]], 4);
    mk(`${k}_hold`, k, [KID_FRAMES.hold], 1);
  }
  for (const k of ['dog', 'dog_space']) {
    mk(`${k}_idle`, k, DOG_FRAMES.idle, 3);
    mk(`${k}_walk`, k, DOG_FRAMES.run, 10);
    mk(`${k}_run`, k, DOG_FRAMES.run, 18);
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
