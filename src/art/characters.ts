import FITS from './puppetFits.json';
// Procedural character sheets: the two kids, the dog (with per-world costumes), Mom,
// the shy alien, the cat and butterflies. People are drawn in profile from a small
// jointed skeleton so walk and run cycles move like real legs and arms. Frame indices
// are exported so real spritesheets can replace these with the same layout.
import Phaser from 'phaser';
import { Ctx, Rng, paint, seg, lit, E, R, P, limb, dot, rgba, shade, mix, sheet } from './paint';
import { ART } from './pixel';
void seg;

const SKIN = '#f0cfb6';
const HAIR0 = '#8a4526';
const INKLINE = '#2c1f24';
const LIGHT = { x: 0.6, y: -0.8 };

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
  /** cuffs, hem band */
  trim: string;
  pants: string;
  shoe: string;
  sole: string;
  shoeL: number;
  hair: 'shag' | 'tuft' | 'bun' | 'short';
  hairCol?: string;
  glasses?: boolean;
  shortSleeve?: boolean;
  stripes2?: string;
  eye: string;
  overalls?: string;
  stripes?: string;
  skirt?: string;
  apron?: string;
}
export const BIG: Look = { thigh: 30, shin: 29, legW: 10.5, torso: 38, depth: 20, neck: 4, head: 12.8, upper: 22, fore: 19, armW: 7.6, shirt: '#c22a22', trim: '#8f1d1a', pants: '#3f68a3', shoe: '#5a5e68', sole: '#efe9dc', shoeL: 16, hair: 'short', hairCol: '#d0914e', glasses: true, eye: '#4f7a7c' };
export const LITTLE: Look = { thigh: 18, shin: 16, legW: 10, torso: 29, depth: 19, neck: 3, head: 12.6, upper: 16, fore: 13, armW: 7.2, shirt: '#f1ede4', trim: '#2f5ca6', pants: '#4672ad', shoe: '#d9c39e', sole: '#f6eee0', shoeL: 13, hair: 'shag', hairCol: '#c9541a', eye: '#5a7f9a', stripes: '#3a66ad', stripes2: '#c9a36c', shortSleeve: true };
const MOM: Look = { thigh: 50, shin: 48, legW: 13, torso: 62, depth: 27, neck: 8, head: 15, upper: 34, fore: 31, armW: 10.5, shirt: '#6f8778', trim: '#566b5e', pants: SKIN, shoe: '#8a5a44', sole: '#e6d8c2', shoeL: 22, hair: 'bun', eye: '#5d7a6a', skirt: '#6f8778', apron: '#ece2cc' };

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
  /** raise the body this much above the planted foot */
  lift?: number;
  /** running: hip height as a share of the full leg, used when it is above the planted foot (both feet off the ground) */
  fly?: number;
  mouth?: boolean;
  blink?: boolean;
}

const darkOf = (col: string) => mix(shade(col, -0.34), '#3b3b70', 0.22);
const lightOf = (col: string) => mix(shade(col, 0.12), '#fff0cf', 0.3);

/**
 * A rounded limb segment shaded like a cylinder lit from the upper right: a dark core on the
 * shadow side, a bright band on the lit side, and a crisp edge so overlapping parts read.
 */
function cyl(c: Ctx, col: string, x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, edge = 0.45) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.sin(a);
  const ny = -Math.cos(a);
  const path = () => {
    c.beginPath();
    c.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
    c.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
    c.arc(x2, y2, w2 * 0.5, a - Math.PI / 2, a + Math.PI / 2);
    c.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
    c.arc(x1, y1, w1 * 0.5, a + Math.PI / 2, a + Math.PI * 1.5);
    c.closePath();
  };
  const s = nx * LIGHT.x + ny * LIGHT.y >= 0 ? 1 : -1;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const w = Math.max(w1, w2) * 0.5;
  const g = c.createLinearGradient(mx - nx * w * s, my - ny * w * s, mx + nx * w * s, my + ny * w * s);
  g.addColorStop(0, darkOf(col));
  g.addColorStop(0.22, shade(col, -0.16));
  g.addColorStop(0.55, col);
  g.addColorStop(0.8, lightOf(col));
  g.addColorStop(1, shade(col, 0.02));
  path();
  c.fillStyle = g;
  c.fill();
  if (edge > 0) {
    c.strokeStyle = rgba(shade(col, -0.6), edge);
    c.lineWidth = 1.1;
    c.stroke();
  }
}

/**
 * A whole jointed limb (hip-knee-ankle or shoulder-elbow-wrist) painted as one continuous
 * tube: one silhouette, one soft edge and shading that flows round the joint, so the parts
 * read as a single bending limb instead of separate pieces stuck together.
 */
function tube(c: Ctx, col: string, pts: { x: number; y: number }[], ws: number[], edge = 0.4) {
  const caps = (grow: number) => {
    c.beginPath();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const w1 = ws[i] * 0.5 + grow;
      const w2 = ws[i + 1] * 0.5 + grow;
      const an = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = Math.sin(an);
      const ny = -Math.cos(an);
      c.moveTo(a.x + nx * w1, a.y + ny * w1);
      c.lineTo(b.x + nx * w2, b.y + ny * w2);
      c.arc(b.x, b.y, w2, an - Math.PI / 2, an + Math.PI / 2);
      c.lineTo(a.x - nx * w1, a.y - ny * w1);
      c.arc(a.x, a.y, w1, an + Math.PI / 2, an + Math.PI * 1.5);
      c.closePath();
    }
  };
  if (edge > 0) {
    caps(1);
    c.fillStyle = rgba(shade(col, -0.6), edge);
    c.fill('nonzero');
  }
  caps(0);
  c.fillStyle = col;
  c.fill('nonzero');
  // shading follows the limb: a shadow band on the side away from the light and a lit band
  // on the near side, both drawn as one stroke through every joint
  c.save();
  caps(0);
  c.clip('nonzero');
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const band = (side: number, off: number, width: number, style: string) => {
    c.beginPath();
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const an = Math.atan2(b.y - a.y, b.x - a.x);
      let nx = Math.sin(an);
      let ny = -Math.cos(an);
      if (nx * LIGHT.x + ny * LIGHT.y < 0) {
        nx = -nx;
        ny = -ny;
      }
      const w = ws[i] * off * side;
      if (i === 0) c.moveTo(q.x + nx * w, q.y + ny * w);
      else c.lineTo(q.x + nx * w, q.y + ny * w);
    });
    c.strokeStyle = style;
    c.lineWidth = width;
    c.stroke();
  };
  const w0 = Math.max(...ws);
  band(-1, 0.55, w0 * 0.55, rgba(darkOf(col), 0.75));
  band(-1, 0.25, w0 * 0.3, rgba(shade(col, -0.14), 0.5));
  band(1, 0.22, w0 * 0.26, rgba(lightOf(col), 0.7));
  c.restore();
}

/** a filled shape with a soft directional light and a crisp edge */
function solid(c: Ctx, col: string, path: () => void, bb: [number, number, number, number], edge = 0.6) {
  const [x, y, w, h] = bb;
  const g = c.createLinearGradient(x, y + h, x + w, y);
  g.addColorStop(0, darkOf(col));
  g.addColorStop(0.35, col);
  g.addColorStop(0.75, col);
  g.addColorStop(1, lightOf(col));
  c.beginPath();
  path();
  c.fillStyle = g;
  c.fill();
  if (edge > 0) {
    c.strokeStyle = rgba(shade(col, -0.6), edge);
    c.lineWidth = 1.1;
    c.stroke();
  }
}

function drawHead(c: Ctx, r: Rng, L: Look, x: number, y: number, tilt: number, p: Pose) {
  const H = L.head;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const HAIR = L.hairCol || HAIR0;
  const hairD = shade(HAIR, -0.32);
  const hairL = mix(HAIR, '#ffe2a8', 0.42);
  const hairM = mix(HAIR, '#ffd9a0', 0.2);
  // hair mass behind the head
  if (L.hair === 'shag') {
    solid(c, hairD, () => {
      c.moveTo(-H * 0.1, -H * 1.05);
      c.bezierCurveTo(-H * 1.3, -H * 1.0, -H * 1.36, H * 0.3, -H * 0.98, H * 0.92);
      c.quadraticCurveTo(-H * 0.55, H * 1.06, -H * 0.2, H * 0.62);
      c.lineTo(H * 0.2, -H * 0.4);
      c.closePath();
    }, [-H * 1.4, -H * 1.1, H * 1.6, H * 2.1], 0.5);
  } else if (L.hair === 'bun') {
    solid(c, HAIR, () => E(c, -H * 1.0, -H * 0.62, H * 0.5, H * 0.46), [-H * 1.5, -H * 1.1, H, H], 0.6);
  }
  // ear (behind the face, on the near side of the skull)
  solid(c, shade(SKIN, -0.06), () => E(c, -H * 0.42, H * 0.12, H * 0.2, H * 0.27, -0.15), [-H * 0.62, -H * 0.15, H * 0.4, H * 0.54], 0.7);
  c.strokeStyle = rgba('#a3645a', 0.6);
  c.lineWidth = 1;
  c.beginPath();
  c.arc(-H * 0.42, H * 0.12, H * 0.1, -1.2, 1.6);
  c.stroke();
  // skull and the face turned three quarters toward us: cheek, jaw and chin
  const face = () => {
    c.moveTo(-H * 0.92, -H * 0.2);
    c.bezierCurveTo(-H * 0.98, -H * 1.12, H * 0.82, -H * 1.18, H * 0.92, -H * 0.18);
    c.bezierCurveTo(H * 0.98, H * 0.18, H * 0.86, H * 0.5, H * 0.66, H * 0.74);
    c.quadraticCurveTo(H * 0.42, H * 0.98, H * 0.08, H * 0.94);
    c.bezierCurveTo(-H * 0.4, H * 0.92, -H * 0.86, H * 0.6, -H * 0.92, -H * 0.2);
    c.closePath();
  };
  const g = c.createRadialGradient(H * 0.32, -H * 0.3, H * 0.1, H * 0.1, H * 0.1, H * 1.35);
  g.addColorStop(0, mix(SKIN, '#fff2e0', 0.35));
  g.addColorStop(0.45, SKIN);
  g.addColorStop(0.85, shade(mix(SKIN, '#c07a72', 0.4), -0.05));
  g.addColorStop(1, mix(SKIN, '#8a5a66', 0.5));
  c.beginPath();
  face();
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = rgba('#8f5048', 0.65);
  c.lineWidth = 1.1;
  c.stroke();
  // cheek glow
  const cg = c.createRadialGradient(-H * 0.08, H * 0.42, 0, -H * 0.08, H * 0.42, H * 0.34);
  cg.addColorStop(0, 'rgba(222,112,96,0.42)');
  cg.addColorStop(1, 'rgba(222,112,96,0)');
  c.fillStyle = cg;
  c.fillRect(-H, -H, H * 2, H * 2);
  // freckles across the nose
  [[0.12, 0.26], [0.22, 0.2], [0.3, 0.3], [0.04, 0.34], [0.5, 0.24]].forEach(([fx, fy]) => dot(c, 'rgba(176,96,66,0.55)', H * fx, H * fy, 0.65));
  // eyes: near eye fuller, far eye narrower near the edge of the face
  const eye = (ex: number, ey: number, w: number, h: number) => {
    if (p.blink) {
      c.strokeStyle = '#4a2c26';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(ex - w, ey);
      c.quadraticCurveTo(ex, ey + h * 0.7, ex + w, ey);
      c.stroke();
      return;
    }
    c.fillStyle = '#f6f0e8';
    c.beginPath();
    E(c, ex, ey, w, h);
    c.fill();
    dot(c, L.eye, ex + w * 0.18, ey + h * 0.05, h * 0.78);
    dot(c, '#1d1416', ex + w * 0.22, ey + h * 0.05, h * 0.42);
    dot(c, 'rgba(255,255,255,0.95)', ex + w * 0.36, ey - h * 0.3, h * 0.24);
    // upper lid line
    c.strokeStyle = '#3a2420';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(ex, ey, w * 1.02, h * 1.02, 0, Math.PI * 1.08, Math.PI * 1.95);
    c.stroke();
  };
  eye(H * 0.12, -H * 0.04, H * 0.2, H * 0.16);
  eye(H * 0.68, -H * 0.06, H * 0.13, H * 0.15);
  // brows
  c.strokeStyle = rgba(hairD, 0.9);
  c.lineWidth = 1.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-H * 0.06, -H * 0.3);
  c.quadraticCurveTo(H * 0.12, -H * 0.42, H * 0.32, -H * 0.32);
  c.moveTo(H * 0.56, -H * 0.33);
  c.quadraticCurveTo(H * 0.7, -H * 0.4, H * 0.82, -H * 0.3);
  c.stroke();
  if (L.glasses) {
    c.strokeStyle = 'rgba(52,54,62,0.92)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(H * 0.13, -H * 0.03, H * 0.3, H * 0.27, 0, 0, Math.PI * 2);
    c.moveTo(H * 0.86, -H * 0.05);
    c.ellipse(H * 0.69, -H * 0.05, H * 0.19, H * 0.25, 0, 0, Math.PI * 2);
    c.moveTo(H * 0.43, -H * 0.08);
    c.lineTo(H * 0.5, -H * 0.1);
    c.moveTo(-H * 0.17, -H * 0.08);
    c.lineTo(-H * 0.5, -H * 0.02);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(H * 0.13, -H * 0.03, H * 0.2, -2.4, -1.5);
    c.stroke();
  }
  // nose: a lit bridge and a shadow under the tip
  c.fillStyle = rgba(mix(SKIN, '#9a5a56', 0.6), 0.7);
  c.beginPath();
  c.moveTo(H * 0.46, H * 0.0);
  c.quadraticCurveTo(H * 0.62, H * 0.3, H * 0.52, H * 0.38);
  c.quadraticCurveTo(H * 0.4, H * 0.4, H * 0.36, H * 0.32);
  c.quadraticCurveTo(H * 0.46, H * 0.28, H * 0.46, H * 0.0);
  c.fill();
  dot(c, 'rgba(255,240,220,0.7)', H * 0.5, H * 0.26, H * 0.06);
  // mouth
  if (p.mouth) {
    c.fillStyle = '#7a3034';
    c.beginPath();
    c.moveTo(H * 0.18, H * 0.58);
    c.quadraticCurveTo(H * 0.42, H * 0.52, H * 0.62, H * 0.56);
    c.quadraticCurveTo(H * 0.44, H * 0.88, H * 0.18, H * 0.58);
    c.fill();
    c.fillStyle = '#f2ece4';
    c.fillRect(H * 0.26, H * 0.57, H * 0.28, H * 0.06);
  } else {
    c.strokeStyle = 'rgba(132,62,58,0.9)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(H * 0.22, H * 0.6);
    c.quadraticCurveTo(H * 0.42, H * 0.7, H * 0.6, H * 0.58);
    c.stroke();
  }
  // hair on top: fringe sweeping across the forehead, volume over the back
  const top = () => {
    if (L.hair === 'tuft' || L.hair === 'short') {
      c.moveTo(H * 0.92, -H * 0.42);
      c.bezierCurveTo(H * 0.7, -H * 1.3, -H * 0.9, -H * 1.42, -H * 1.04, -H * 0.3);
      c.quadraticCurveTo(-H * 1.06, H * 0.2, -H * 0.8, H * 0.36);
      c.quadraticCurveTo(-H * 0.62, H * 0.0, -H * 0.62, -H * 0.18);
      c.quadraticCurveTo(-H * 0.1, -H * 0.36, H * 0.3, -H * 0.5);
      c.quadraticCurveTo(H * 0.6, -H * 0.34, H * 0.92, -H * 0.42);
    } else if (L.hair === 'bun') {
      c.moveTo(H * 0.96, -H * 0.36);
      c.bezierCurveTo(H * 0.7, -H * 1.3, -H * 0.9, -H * 1.36, -H * 1.02, -H * 0.36);
      c.quadraticCurveTo(-H * 1.02, H * 0.24, -H * 0.72, H * 0.4);
      c.quadraticCurveTo(-H * 0.6, H * 0.0, -H * 0.56, -H * 0.2);
      c.quadraticCurveTo(H * 0.2, -H * 0.5, H * 0.96, -H * 0.36);
    } else {
      c.moveTo(H * 1.02, -H * 0.26);
      c.bezierCurveTo(H * 0.86, -H * 1.36, -H * 0.9, -H * 1.5, -H * 1.12, -H * 0.3);
      c.bezierCurveTo(-H * 1.22, H * 0.3, -H * 1.1, H * 0.72, -H * 0.8, H * 0.82);
      c.quadraticCurveTo(-H * 0.66, H * 0.4, -H * 0.66, H * 0.02);
      c.quadraticCurveTo(-H * 0.3, -H * 0.2, -H * 0.06, -H * 0.42);
      c.quadraticCurveTo(H * 0.08, -H * 0.2, H * 0.28, -H * 0.34);
      c.quadraticCurveTo(H * 0.5, -H * 0.22, H * 0.62, -H * 0.36);
      c.quadraticCurveTo(H * 0.82, -H * 0.18, H * 1.02, -H * 0.26);
    }
    c.closePath();
  };
  const hg = c.createLinearGradient(-H, H * 0.6, H * 0.7, -H * 1.3);
  hg.addColorStop(0, shade(HAIR, -0.3));
  hg.addColorStop(0.5, HAIR);
  hg.addColorStop(1, hairL);
  c.beginPath();
  top();
  c.fillStyle = hg;
  c.fill();
  c.save();
  c.clip();
  // strands follow the fall of the hair, plus a band of sheen on the crown
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    c.strokeStyle = rgba(i % 3 === 0 ? hairL : i % 3 === 1 ? hairD : hairM, i % 3 === 1 ? 0.5 : 0.6);
    c.lineWidth = i % 3 === 1 ? 1.4 : 1;
    c.beginPath();
    c.moveTo(H * (0.8 - t * 1.4), -H * (1.2 - t * 0.1));
    c.quadraticCurveTo(H * (0.2 - t * 1.1), -H * 0.9, H * (0.3 - t * 1.4), -H * 0.2 + H * t * 0.5);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,214,160,0.55)';
  c.lineWidth = H * 0.14;
  c.beginPath();
  c.arc(-H * 0.05, -H * 0.05, H * 0.95, -2.2, -1.0);
  c.stroke();
  c.restore();
  c.beginPath();
  top();
  c.strokeStyle = rgba(shade(HAIR, -0.6), 0.7);
  c.lineWidth = 1.1;
  c.stroke();
  // loose locks break up the outline so it reads as hair, not a cap
  const lock = (x: number, y: number, len: number, ang: number, w: number, col: string) => {
    const ex = x + Math.sin(ang) * len;
    const ey = y + Math.cos(ang) * len;
    const px = Math.cos(ang) * w;
    const py = -Math.sin(ang) * w;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - px, y - py);
    c.quadraticCurveTo((x + ex) / 2 + px * 0.6, (y + ey) / 2 + py * 0.6, ex, ey);
    c.quadraticCurveTo((x + ex) / 2 - px * 0.2, (y + ey) / 2 - py * 0.2, x + px, y + py);
    c.closePath();
    c.fill();
    c.strokeStyle = rgba(shade(HAIR, -0.6), 0.55);
    c.lineWidth = 0.8;
    c.stroke();
  };
  if (L.hair === 'shag') {
    // fringe locks over the forehead, tips swept toward the face
    [[-0.5, -0.3, 0.42, 0.5], [-0.2, -0.38, 0.4, 0.62], [0.12, -0.4, 0.36, 0.7], [0.42, -0.36, 0.3, 0.8], [0.7, -0.3, 0.26, 0.9]].forEach(([x, y, l, a], i) =>
      lock(H * x, H * y, H * l, a, H * 0.13, i % 2 ? HAIR : hairM));
    // longer locks at the back of the neck and over the ear
    [[-0.96, 0.2, 0.5, -0.1], [-0.8, 0.5, 0.42, 0.05], [-1.06, -0.2, 0.46, -0.25], [-0.62, 0.36, 0.34, 0.15]].forEach(([x, y, l, a], i) =>
      lock(H * x, H * y, H * l, a, H * 0.15, i % 2 ? shade(HAIR, -0.15) : HAIR));
  } else if (L.hair === 'tuft' || L.hair === 'short') {
    [[-0.4, -0.34, 0.3, 0.55], [-0.08, -0.42, 0.3, 0.7], [0.26, -0.44, 0.26, 0.8], [0.56, -0.38, 0.22, 0.9]].forEach(([x, y, l, a], i) =>
      lock(H * x, H * y, H * l, a, H * 0.12, i % 2 ? HAIR : hairM));
    [[-0.92, 0.1, 0.32, -0.1], [-0.76, 0.34, 0.26, 0.1]].forEach(([x, y, l, a]) => lock(H * x, H * y, H * l, a, H * 0.13, HAIR));
  } else {
    [[0.0, -0.4, 0.3, 0.9], [0.4, -0.4, 0.26, 1.0], [-0.7, 0.1, 0.4, -0.05]].forEach(([x, y, l, a]) => lock(H * x, H * y, H * l, a, H * 0.12, HAIR));
  }
  if (L.hair === 'tuft') {
    c.strokeStyle = HAIR;
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-H * 0.2, -H * 1.12);
    c.quadraticCurveTo(-H * 0.26, -H * 1.46, H * 0.06, -H * 1.4);
    c.stroke();
  }
  c.restore();
}

/** contact shadow under a standing figure */
export function personShadow(c: Ctx, L: Look, p: Pose) {
  if (p.air || p.hipY !== undefined) return;
  const sw = L.depth * 1.6;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, sw);
  g.addColorStop(0, 'rgba(34,30,54,0.42)');
  g.addColorStop(0.6, 'rgba(34,30,54,0.2)');
  g.addColorStop(1, 'rgba(34,30,54,0)');
  c.save();
  c.translate(2, 1);
  c.scale(1, 0.2);
  c.fillStyle = g;
  c.fillRect(-sw, -sw, sw * 2, sw * 2);
  c.restore();
}

/** where the near [0] and far [1] hands ended up in the last drawn frame */
const HANDS: { x: number; y: number }[] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
/** hand positions per sheet and frame, relative to the sprite origin, for holding things */
export const HAND_AT: Record<string, { x: number; y: number }[][]> = {};

export function drawPerson(c: Ctx, r: Rng, L: Look, p: Pose) {
  void r;
  const lean = p.lean || 0;
  const shoeH = L.shoeL * 0.34;
  const far = (col: string) => mix(shade(col, -0.24), '#3a4272', 0.16);
  const legPts = (i: number) => {
    const [a, k] = p.legs[i];
    const kx = Math.sin(a) * L.thigh;
    const ky = Math.cos(a) * L.thigh;
    const sa = a - k;
    return { kx, ky, ax: kx + Math.sin(sa) * L.shin, ay: ky + Math.cos(sa) * L.shin, sa };
  };
  const legs = [legPts(0), legPts(1)];
  const lowest = Math.max(legs[0].ay, legs[1].ay) + shoeH;
  const hipY = p.hipY ?? (p.air ? -(L.thigh + L.shin + shoeH) : -Math.max(lowest + (p.lift || 0), (p.fly || 0) * (L.thigh + L.shin + shoeH)));
  const d = L.depth;
  const T = L.torso;
  // in three-quarter view the near hip and shoulder sit toward the viewer's right
  const hipN = d * 0.16;
  const hipF = -d * 0.2;
  const shN = d * 0.3;
  const shF = -d * 0.34;
  const toWorld = (lx: number, ly: number) => ({ x: lx * Math.cos(lean) - ly * Math.sin(lean), y: hipY + lx * Math.sin(lean) + ly * Math.cos(lean) });
  const shoulder = (lx: number) => toWorld(lx, -T + L.armW * 0.55);

  const arm = (i: number) => {
    const [a, e] = p.arms[i];
    const dark = i === 1;
    const s = shoulder(i === 0 ? shN : shF);
    const ex = s.x + Math.sin(a) * L.upper;
    const ey = s.y + Math.cos(a) * L.upper;
    const fa = a + e;
    const wx = ex + Math.sin(fa) * L.fore;
    const wy = ey + Math.cos(fa) * L.fore;
    const col = dark ? far(L.shirt) : L.shirt;
    const skin = dark ? far(SKIN) : SKIN;
    // hand: palm and a thumb
    const hx = wx + Math.sin(fa) * L.armW * 0.45;
    const hy = wy + Math.cos(fa) * L.armW * 0.45;
    solid(c, skin, () => E(c, hx, hy, L.armW * 0.5, L.armW * 0.58, -fa), [hx - L.armW, hy - L.armW, L.armW * 2, L.armW * 2], 0.5);
    solid(c, skin, () => E(c, hx + Math.cos(fa) * L.armW * 0.42, hy - Math.sin(fa) * L.armW * 0.42, L.armW * 0.2, L.armW * 0.3, -fa), [hx - L.armW, hy - L.armW, L.armW * 2, L.armW * 2], 0.4);
    // the sleeve starts inside the shoulder so the arm grows out of the body
    const sx = s.x - Math.sin(a) * L.armW * 0.35;
    const sy = s.y - Math.cos(a) * L.armW * 0.35;
    if (L.shortSleeve) {
      tube(c, skin, [{ x: sx, y: sy }, { x: ex, y: ey }, { x: wx, y: wy }], [L.armW * 0.95, L.armW * 0.86, L.armW * 0.74], dark ? 0.3 : 0.38);
      const mx = s.x + Math.sin(a) * L.upper * 0.62;
      const my = s.y + Math.cos(a) * L.upper * 0.62;
      cyl(c, col, sx, sy, mx, my, L.armW * 1.2, L.armW * 1.12, dark ? 0.3 : 0.38);
      cyl(c, dark ? far(L.trim) : L.trim, mx - Math.sin(a) * 2.2, my - Math.cos(a) * 2.2, mx, my, L.armW * 1.14, L.armW * 1.14, 0.3);
    } else {
      tube(c, col, [{ x: sx, y: sy }, { x: ex, y: ey }, { x: wx, y: wy }], [L.armW * 1.15, L.armW * 0.98, L.armW * 0.84], dark ? 0.3 : 0.38);
      // cuff
      cyl(c, dark ? far(L.trim) : L.trim, wx - Math.sin(fa) * 2.6, wy - Math.cos(fa) * 2.6, wx, wy, L.armW * 0.9, L.armW * 0.9, 0.35);
    }
    HANDS[i] = { x: hx, y: hy };
  };
  const leg = (i: number) => {
    const g = legs[i];
    const dark = i === 1;
    const hx = i === 0 ? hipN : hipF;
    const hip = toWorld(hx, 0);
    const col = dark ? far(L.pants) : L.pants;
    const kx = hip.x + g.kx;
    const ky = hipY + g.ky;
    const ax = hip.x + g.ax;
    const ay = hipY + g.ay;
    // shoe: upper, a pale sole and a lace
    c.save();
    c.translate(ax, ay);
    c.rotate(Phaser.Math.Clamp(-g.sa * 0.85, -0.5, 1.2));
    const sl = L.shoeL;
    const shoe = dark ? far(L.shoe) : L.shoe;
    solid(c, dark ? far(L.sole) : L.sole, () => R(c, -sl * 0.36, shoeH * 0.45, sl * 1.08, shoeH * 0.6, shoeH * 0.3), [-sl * 0.36, 0, sl * 1.1, shoeH], 0.7);
    solid(c, shoe, () => {
      c.moveTo(-sl * 0.3, -shoeH * 0.9);
      c.lineTo(sl * 0.12, -shoeH * 0.9);
      c.quadraticCurveTo(sl * 0.7, -shoeH * 0.5, sl * 0.7, shoeH * 0.5);
      c.lineTo(-sl * 0.34, shoeH * 0.5);
      c.closePath();
    }, [-sl * 0.36, -shoeH, sl * 1.1, shoeH * 1.5], 0.7);
    c.strokeStyle = rgba(dark ? far(L.sole) : L.sole, 0.9);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sl * 0.08, -shoeH * 0.5);
    c.lineTo(sl * 0.3, -shoeH * 0.2);
    c.stroke();
    c.restore();
    tube(c, col, [{ x: hip.x, y: hipY - 3 }, { x: kx, y: ky }, { x: ax, y: ay }], [L.legW * 1.12, L.legW * 0.94, L.legW * 0.78], dark ? 0.3 : 0.38);
    // rolled hem
    const ang = Math.atan2(ay - ky, ax - kx);
    cyl(c, dark ? far(shade(L.pants, 0.16)) : shade(L.pants, 0.16), ax - Math.cos(ang) * 3.2, ay - Math.sin(ang) * 3.2, ax - Math.cos(ang) * 0.4, ay - Math.sin(ang) * 0.4, L.legW * 0.84, L.legW * 0.84, 0.35);
    if (!dark) dot(c, rgba(lightOf(L.pants), 0.35), kx + 1.5, ky - 1, L.legW * 0.28);
  };

  arm(1);
  leg(1);
  leg(0);
  if (L.skirt) {
    const hem = hipY + (L.thigh + L.shin) * 0.72;
    solid(c, L.skirt, () => {
      c.moveTo(-d * 0.55, hipY - 8);
      c.lineTo(d * 0.55, hipY - 8);
      c.quadraticCurveTo(d * 0.95, hipY + 30, d * 1.05, hem);
      c.quadraticCurveTo(0, hem + 6, -d * 1.08, hem - 2);
      c.quadraticCurveTo(-d * 0.95, hipY + 30, -d * 0.55, hipY - 8);
      c.closePath();
    }, [-d * 1.1, hipY - 8, d * 2.2, hem - hipY + 12]);
    c.strokeStyle = rgba(shade(L.skirt, -0.4), 0.5);
    c.lineWidth = 1.2;
    for (const fx of [-0.5, 0.05, 0.6]) {
      c.beginPath();
      c.moveTo(d * fx * 0.6, hipY + 10);
      c.quadraticCurveTo(d * fx, hipY + 50, d * fx * 1.3, hem - 4);
      c.stroke();
    }
  }
  // ---- torso: a front plane and a narrow shadowed side plane
  c.save();
  c.translate(0, hipY);
  c.rotate(lean);
  const body = () => {
    c.moveTo(-d * 0.52, 4);
    c.bezierCurveTo(-d * 0.62, -T * 0.4, -d * 0.56, -T * 0.82, -d * 0.36, -T - 1);
    c.quadraticCurveTo(d * 0.06, -T - 4, d * 0.4, -T + 1);
    c.bezierCurveTo(d * 0.62, -T * 0.72, d * 0.6, -T * 0.3, d * 0.56, 4);
    c.quadraticCurveTo(0, 8, -d * 0.52, 4);
    c.closePath();
  };
  solid(c, L.shirt, body, [-d * 0.6, -T - 4, d * 1.2, T + 12], 0.75);
  c.save();
  c.beginPath();
  body();
  c.clip();
  // side plane
  c.fillStyle = rgba(darkOf(L.shirt), 0.55);
  c.beginPath();
  c.moveTo(-d * 0.7, 10);
  c.lineTo(-d * 0.7, -T - 6);
  c.quadraticCurveTo(-d * 0.3, -T * 0.5, -d * 0.24, 10);
  c.closePath();
  c.fill();
  // stripes on the toddler's top
  if (L.stripes) {
    c.lineWidth = L.stripes2 ? 2.6 : 2.2;
    let n = 0;
    for (let y = -T + 6; y < 0; y += L.stripes2 ? 4.6 : 5.5) {
      c.strokeStyle = rgba(L.stripes2 && n++ % 2 ? L.stripes2 : L.stripes, L.stripes2 ? 0.95 : 0.75);
      c.beginPath();
      c.moveTo(-d, y);
      c.quadraticCurveTo(0, y + 2, d, y - 1);
      c.stroke();
    }
  }
  // knit texture: short vertical ribs
  c.strokeStyle = rgba(shade(L.shirt, -0.25), 0.18);
  c.lineWidth = 1;
  for (let x = -d * 0.5; x < d * 0.6; x += 3) {
    c.beginPath();
    c.moveTo(x, -T + 4);
    c.lineTo(x + 0.6, 2);
    c.stroke();
  }
  // hem band and a soft fold under the chest
  if (!L.shortSleeve) {
    c.fillStyle = rgba(L.trim, 0.9);
    c.fillRect(-d, -2, d * 2, 8);
  }
  c.strokeStyle = rgba(darkOf(L.shirt), 0.5);
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-d * 0.1, -T * 0.42);
  c.quadraticCurveTo(d * 0.2, -T * 0.36, d * 0.42, -T * 0.46);
  c.stroke();
  c.restore();
  // dungarees bib, straps and buttons
  if (L.overalls) {
    solid(c, L.overalls, () => {
      c.moveTo(-d * 0.3, -T * 0.55);
      c.lineTo(d * 0.48, -T * 0.55);
      c.lineTo(d * 0.56, 6);
      c.lineTo(-d * 0.52, 6);
      c.closePath();
    }, [-d * 0.52, -T * 0.55, d * 1.1, T * 0.55 + 6], 0.75);
    limb(c, L.overalls, d * 0.32, -T * 0.55, d * 0.22, -T + 1, 3.2, 0.5);
    limb(c, shade(L.overalls, -0.2), -d * 0.24, -T * 0.55, -d * 0.18, -T + 1, 3, 0.5);
    dot(c, '#e8c86a', d * 0.32, -T * 0.5, 1.7);
    dot(c, '#e8c86a', -d * 0.2, -T * 0.5, 1.5);
    c.strokeStyle = rgba(shade(L.overalls, 0.3), 0.7);
    c.setLineDash([1.5, 1.5]);
    c.lineWidth = 0.8;
    c.strokeRect(-d * 0.1, -T * 0.4, d * 0.42, T * 0.22);
    c.setLineDash([]);
  }
  if (L.apron) {
    solid(c, L.apron, () => {
      c.moveTo(-d * 0.05, -T * 0.72);
      c.lineTo(d * 0.56, -T * 0.66);
      c.quadraticCurveTo(d * 0.95, 30, d * 1.02, (L.thigh + L.shin) * 0.6);
      c.lineTo(-d * 0.2, (L.thigh + L.shin) * 0.62);
      c.quadraticCurveTo(0, 0, -d * 0.05, -T * 0.72);
      c.closePath();
    }, [-d * 0.2, -T * 0.72, d * 1.25, T * 0.72 + (L.thigh + L.shin) * 0.62], 0.6);
    limb(c, shade(L.apron, -0.12), -d * 0.56, -T * 0.34, d * 0.56, -T * 0.3, 2.4, 0.3);
  }
  // collar: a t-shirt neckline peeking out
  if (!L.apron) {
    c.fillStyle = L.shortSleeve ? SKIN : L.overalls ? L.stripes || '#efe6d6' : '#efe6d6';
    c.beginPath();
    E(c, d * 0.04, -T + 0.5, d * 0.3, 3.2);
    c.fill();
    c.strokeStyle = rgba(L.trim, 0.9);
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(d * 0.04, -T + 0.5, d * 0.32, 3.6, 0, 0, Math.PI);
    c.stroke();
  }
  c.restore();
  // ---- neck and head
  const top = toWorld(d * 0.04, -T);
  const ht = lean * 0.5 + (p.head || 0);
  const nx = top.x + Math.sin(ht) * (L.neck + L.head * 0.82) + L.head * 0.12;
  const ny = top.y - Math.cos(ht) * (L.neck + L.head * 0.82);
  cyl(c, shade(SKIN, -0.12), top.x, top.y + 2, (top.x + nx) / 2, (top.y + ny) / 2 + 2, L.head * 0.56, L.head * 0.56, 0.4);
  drawHead(c, r, L, nx, ny, ht, p);
  arm(0);
}

/** dark silhouette line around a finished figure so it reads against any background */
function outlined(c: Ctx, w: number, h: number, draw: (s: Ctx) => void, width = 1.6) {
  if (ART.pixel) return draw(c);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const o = document.createElement('canvas');
  o.width = w;
  o.height = h;
  const oc = o.getContext('2d')!;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    oc.drawImage(cv, Math.cos(a) * width, Math.sin(a) * width);
  }
  oc.globalCompositeOperation = 'source-in';
  oc.fillStyle = rgba('#3a2430', 0.32);
  oc.fillRect(0, 0, w, h);
  oc.globalCompositeOperation = 'source-over';
  oc.drawImage(cv, 0, 0);
  c.drawImage(o, 0, 0);
}

const range = (a: number, n: number) => Array.from({ length: n }, (_, i) => a + i);
/** walk and run cycles have 12 drawings each so the stride flows; the c* sets hold something in both hands */
export const CYCLE = 12;
export const KID_FRAMES = { idle: [0, 1, 2, 3], walk: range(4, CYCLE), run: range(16, CYCLE), jump: 28, apex: 29, fall: 30, land: 31, reach: 32, sit: 33, cheer: 34, hold: 35, cidle: [36, 37], cwalk: range(38, CYCLE), crun: range(50, CYCLE) };
export const KID_FRAME_COUNT = 62;
export const KID_FRAME = { w: 128, h: 176, ox: 64, oy: 164 };
export const TODDLER_FRAME = { w: 104, h: 128, ox: 52, oy: 118 };
export const KID_ORIGIN_Y = KID_FRAME.oy / KID_FRAME.h;
export const TODDLER_ORIGIN_Y = TODDLER_FRAME.oy / TODDLER_FRAME.h;

function kidPose(i: number, little: boolean, uAt?: number): Pose {
  const F = KID_FRAMES;
  // holding something: the same body motion, with both hands held out in front
  if (i >= F.cidle[0]) {
    const base = i <= F.cidle[1] ? kidPose(i - F.cidle[0], little) : i < F.crun[0] ? kidPose(F.walk[i - F.cwalk[0]], little, uAt) : kidPose(F.run[i - F.crun[0]], little, uAt);
    const bob = Math.sin((uAt ?? (i - F.cwalk[0]) / CYCLE) * Math.PI * 4) * 0.04;
    const lean = base.lean || 0;
    return { ...base, head: (base.head || 0) + 0.06, arms: [[0.62 - lean + bob, 1.28], [0.74 - lean + bob, 1.12]] };
  }
  if (i <= 3) {
    const b = [0, 0.035, 0.06, 0.03][i];
    return { lean: 0.02 + b * 0.3, head: -b * 0.6, legs: [[0.12 + b, 0.14 + b * 2], [-0.1 + b, 0.1 + b * 2]], arms: [[0.06 - b, 0.16], [-0.1 + b, 0.14]], blink: i === 3 };
  }
  if (i >= F.walk[0] && i <= F.run[CYCLE - 1]) {
    const run = i >= F.run[0];
    const u = uAt ?? (i - (run ? F.run[0] : F.walk[0])) / CYCLE;
    // One leg's stride as key poses [time, thigh, knee]. The foot lands out in front, travels
    // BACK along the ground under the body, pushes off behind, then folds and swings forward.
    const keys: [number, number, number][] = run
      ? [[0, 0.62, 0.18], [0.12, 0.3, 0.46], [0.25, -0.1, 0.3], [0.4, -0.72, 0.12], [0.52, -0.56, 1.3], [0.68, 0.25, 1.9], [0.84, 0.95, 1.1]]
      : [[0, 0.5, 0.06], [0.14, 0.26, 0.2], [0.3, -0.06, 0.08], [0.5, -0.52, 0.22], [0.62, -0.3, 0.95], [0.78, 0.3, 0.95], [0.92, 0.56, 0.3]];
    const amp = little ? 0.88 : 1;
    const one = (ph: number): [number, number] => {
      const t = ((ph % 1) + 1) % 1;
      const n = keys.length;
      let k = n - 1;
      for (let j = 0; j < n; j++) if (keys[j][0] <= t) k = j;
      const at = (j: number) => keys[((j % n) + n) % n];
      const k0 = at(k);
      const k1 = at(k + 1);
      const span = (k1[0] - k0[0] + 1) % 1 || 1;
      const f = (t - k0[0]) / span;
      // smooth curve through the key poses so the leg never snaps between them
      const cr = (c: number) => {
        const p0 = at(k - 1)[c];
        const p1 = k0[c];
        const p2 = k1[c];
        const p3 = at(k + 2)[c];
        return 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
      };
      return [cr(1) * amp, Math.max(0.04, cr(2))];
    };
    // each arm swings against the leg on its own side, and the elbow closes as it comes forward
    const armOne = (ph: number): [number, number] => {
      const c = Math.cos((ph - 0.04) * Math.PI * 2);
      return run ? [-c * 0.95 + 0.05, 1.35 - c * 0.3] : [-c * 0.5, 0.22 + (0.5 - 0.5 * c) * 0.3];
    };
    // the body dips as a foot takes the weight and rises as it pushes off
    const wave = Math.cos((u - (run ? 0.45 : 0.3)) * Math.PI * 4);
    const fly = run ? 0.955 + wave * 0.035 : 0;
    return { lean: (run ? 0.2 : 0.06) - wave * (run ? 0.03 : 0.012), head: (run ? -0.1 : -0.02) + wave * 0.035, legs: [one(u), one(u + 0.5)], arms: [armOne(u), armOne(u + 0.5)], fly };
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
  shadowOnly?: boolean;
  /** tuck the hind legs under (gallop gather) */
  tuck?: number;
  sit?: boolean;
  /** fold of the far and near front legs (the paw tucks back as the leg swings forward) */
  bend?: [number, number];
  /** spine: above 0 the back rounds and the rump tucks under, below 0 the body stretches out */
  arch?: number;
}

export function drawDog(c: Ctx, r: Rng, p: DogPose, costume: string) {
  c.save();
  c.translate(80, 116);
  if (p.shadow !== false || p.shadowOnly) {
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
  if (p.shadowOnly) {
    c.restore();
    return;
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
  const AR = p.arch || 0;
  // rump shift: a rounded back pulls the hips forward and down
  const rx = AR * 9;
  const ry = Math.max(0, AR) * 5;
  const front = (hx: number, hy: number, a: number, l: number, col: string, bend: number, near: boolean) => {
    const ex = hx + Math.sin(a) * l * 0.5;
    const ey = hy + Math.cos(a) * l * 0.5;
    const a2 = a * 0.78 - 0.06 - bend;
    const fx = ex + Math.sin(a2) * l * 0.5;
    const fy = ey + Math.cos(a2) * l * 0.5;
    cyl(c, col, ex, ey, fx, fy, 8.5, 7, 0.12);
    cyl(c, col, hx, hy, ex, ey, 13, 8.5, 0.12);
    // white sock with black speckles on each front foot
    const sock = near ? '#efe9de' : '#b9b4b4';
    const mx = ex + (fx - ex) * 0.5;
    const my = ey + (fy - ey) * 0.5;
    cyl(c, sock, mx, my, fx, fy, 7.6, 7, 0.1);
    c.save();
    c.translate(fx, fy + 1);
    c.rotate(Math.max(-0.9, Math.min(0.9, -a2 * 0.7)));
    paw(0, 0, 7.6, sock);
    c.restore();
    const spot = near ? '#2a2729' : '#1d1b1f';
    for (const [t, o, sz] of [[0.2, 1.6, 1.2], [0.5, -1.8, 1.0], [0.72, 1.2, 1.3], [0.95, -0.6, 1.0], [1.12, 3.4, 0.9]]) {
      dot(c, spot, mx + (fx - mx) * t + Math.cos(a2) * o, my + (fy - my) * t - Math.sin(a2) * o, sz);
    }
  };
  const hind = (hx: number, hy: number, a: number, l: number, col: string) => {
    if (p.sit) {
      // folded haunch resting on the ground
      const q = -(p.rot || 0);
      const kx = hx + Math.sin(1.15 + q) * 23;
      const ky = hy + Math.cos(1.15 + q) * 23;
      const fx = kx + Math.sin(0.25 + q) * 15;
      const fy = ky + Math.cos(0.25 + q) * 15;
      cyl(c, col, kx, ky, fx, fy, 9, 7, 0.12);
      cyl(c, col, hx, hy, kx, ky, 25, 14, 0.12);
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
    cyl(c, col, hox, hoy, fx, fy, 7, 6.2, 0.12);
    cyl(c, col, kx, ky, hox, hoy, 10.5, 7, 0.12);
    cyl(c, col, hx, hy, kx, ky, 19, 11, 0.12);
    paw(fx, fy + 1, 7.2, col);
  };
  // tail: thin whip
  const tx = -47 + rx;
  const ty = -56 + ry;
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
  const BD = p.bend || [0, 0];
  hind(-27 + rx, -44 + ry, p.legs[0], 44 * LL[0], DOG_FAR);
  front(27, -42, p.legs[2], 40 * LL[2], DOG_FAR, BD[0], false);
  // body: deep chest, tucked waist, strong rump
  const body = () => {
    const up = AR * 6;
    c.moveTo(-48 + rx, -52 + ry);
    c.bezierCurveTo(-46 + rx, -70 + ry - up * 0.4, -22 + rx * 0.5, -72 - up, 0, -69 - up);
    c.bezierCurveTo(14, -68 - up * 0.6, 28, -74, 40, -70);
    c.bezierCurveTo(50, -64, 50, -46, 42, -36);
    c.bezierCurveTo(36, -28, 24, -27, 14, -31);
    c.bezierCurveTo(2, -36 - up * 0.5, -10 + rx * 0.5, -40 - up * 0.4, -20 + rx, -38 + ry);
    c.bezierCurveTo(-34 + rx, -32 + ry, -47 + rx, -36 + ry, -48 + rx, -52 + ry);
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
  c.moveTo(-40 + rx, -65 + ry);
  c.bezierCurveTo(-20 + rx * 0.5, -71 - AR * 6, 10, -68 - AR * 5, 36, -69);
  c.stroke();
  c.strokeStyle = rgba(SHEEN, 0.3);
  c.lineWidth = 5;
  c.beginPath();
  c.arc(26, -46, 15, -2.7, -1.1);
  c.stroke();
  c.beginPath();
  c.arc(-30 + rx, -48 + ry, 13, -2.9, -1.4);
  c.stroke();
  c.strokeStyle = 'rgba(255,214,150,0.28)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-42 + rx, -68 + ry);
  c.bezierCurveTo(-20 + rx * 0.5, -73.5 - AR * 6, 10, -70.5 - AR * 5, 38, -71.5);
  c.stroke();
  c.restore();
  // chest blaze
  paint(c, r, '#f0eadf', () => {
    c.moveTo(46, -60);
    c.bezierCurveTo(52, -52, 50, -40, 41, -33);
    c.bezierCurveTo(34, -29, 27, -30, 25, -33);
    c.bezierCurveTo(33, -38, 38, -48, 39, -58);
    c.closePath();
  }, [24, -62, 30, 34], { dabs: 6, edge: 0, light: 0.1 });
  // near legs
  hind(-31 + rx, -44 + ry, p.legs[1], 44 * LL[1], DOG);
  front(21, -42, p.legs[3], 40 * LL[3], DOG, BD[1], true);
  // neck
  const hd = p.headDy || 0;
  cyl(c, DOG, 30, -56, 45, -70 + hd * 0.6, 27, 21, 0.12);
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
export const DOG_ORIGIN_Y = 116 / 132;
/** the painted puppet dog has longer legs and a bigger stride, so his sheet has roomier frames */
const PDOG = { w: 208, h: 156, ox: 104, oy: 136 };
/** where the dog's feet-centre sits in a frame of this sheet: [x origin, y origin, px from the classic frame's left, px from its top] */
export function dogOrigin(scene: Phaser.Scene, key: string): [number, number, number, number] {
  const f = scene.textures.getFrame(key, 0);
  return f && f.width === PDOG.w ? [PDOG.ox / PDOG.w, PDOG.oy / PDOG.h, PDOG.ox - 80, PDOG.oy - 116] : [80 / 176, DOG_ORIGIN_Y, 0, 0];
}
export const DOG_FRAMES = { idle: [0, 1], run: [2, 3, 4, 5, 6, 7], sit: 8, dig: [9, 10], roll: [11, 12], shake: [13, 14], sneeze: 15, bark: 16, sitwag: 17, walk: [18, 19, 20, 21, 22, 23], zoom: [24, 25, 26, 27, 28, 29] };
export const DOG_FRAME_COUNT = 30;
function dogPose(i: number, uAt?: number): DogPose {
  if (i === 0) return { legs: [0.06, -0.06, 0.05, -0.08], tail: 0.9 };
  if (i === 1) return { legs: [0.06, -0.06, 0.05, -0.08], tail: 0.45, headDy: 1, tongue: true };
  if ((i >= 2 && i <= 7) || i >= 24) {
    // Gallop from key poses: stretched out in the air, front feet land and pull under,
    // the back rounds as the hind feet swing in past them, then the hind feet drive off.
    // Columns: hind angle, hind tuck, front angle, front fold, back arch, height, body tilt.
    const zoom = i >= 24;
    const K = [
      [-0.95, 0, 1.05, 0, -0.5, -12, -0.05],
      [-0.8, 0.1, 0.5, 0, -0.2, -4, 0.07],
      [0.0, 0.6, -0.3, 0.15, 0.5, -3, 0.09],
      [0.6, 0.85, -0.8, 0.9, 1.0, -10, 0.0],
      [0.45, 0.35, 0.1, 1.25, 0.5, -4, -0.09],
      [-0.35, 0, 0.8, 0.5, -0.1, -6, -0.11],
    ];
    const at = (u: number, col: number) => {
      const t = (((u % 1) + 1) % 1) * 6;
      const a = Math.floor(t) % 6;
      const f = t - Math.floor(t);
      const e = f * f * (3 - 2 * f);
      return K[a][col] + (K[(a + 1) % 6][col] - K[a][col]) * e;
    };
    const u = uAt ?? (i - (zoom ? 24 : 2)) / 6;
    // the far legs lead by a beat, so the four feet do not move as two stuck-together pairs
    const lead = 0.07;
    const pose: DogPose = {
      legs: [at(u + lead, 0), at(u, 0), at(u + lead, 2), at(u, 2)],
      bend: [at(u + lead, 3), at(u, 3)],
      tuck: at(u, 1),
      arch: at(u, 4),
      dy: at(u, 5),
      rot: at(u, 6),
      tail: 0.1 + at(u, 4) * 0.25,
      tongue: true,
      headDy: -at(u, 6) * 14,
      shadow: true,
    };
    if (zoom) {
      // zoomies: butt tucked right under, back rounded, hind feet scrambling up past the front ones, tail clamped down
      pose.arch = 0.95 + at(u, 4) * 0.45;
      pose.legs[0] += 0.3;
      pose.legs[1] += 0.3;
      pose.tuck = Math.min(1.1, at(u, 1) + 0.35);
      pose.dy = at(u, 5) * 0.6 + 3;
      pose.rot = at(u, 6) * 0.8 - 0.1;
      pose.tail = -1.0 + at(u, 4) * 0.15;
      pose.headDy = 5 - at(u, 6) * 10;
      pose.headRot = 0.12;
      pose.mouth = 2;
    }
    return pose;
  }
  if (i >= 18 && i <= 23) {
    const ph = (uAt ?? (i - 18) / 6) * Math.PI * 2;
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

function kidAnims(scene: Phaser.Scene, k: string) {
  const big = k.startsWith('kid');
  const A = scene.anims;
  const mk = (key: string, texKey: string, frames: number[], rate: number, repeat = -1) => {
    if (A.exists(key)) A.remove(key);
    A.create({ key, frames: frames.map((f) => ({ key: texKey, frame: f })), frameRate: rate, repeat });
  };
  mk(`${k}_idle`, k, [0, 1, 2, 1, 0, 1, 2, 3], 3.2);
  mk(`${k}_walk`, k, KID_FRAMES.walk, big ? 21 : 25);
  mk(`${k}_run`, k, KID_FRAMES.run, big ? 28 : 32);
  mk(`${k}_cidle`, k, [36, 37, 36], 2.5);
  mk(`${k}_cwalk`, k, KID_FRAMES.cwalk, big ? 21 : 25);
  mk(`${k}_crun`, k, KID_FRAMES.crun, big ? 28 : 32);
  mk(`${k}_jump`, k, [KID_FRAMES.jump], 1);
  mk(`${k}_apex`, k, [KID_FRAMES.apex], 1);
  mk(`${k}_fall`, k, [KID_FRAMES.fall], 1);
  mk(`${k}_land`, k, [KID_FRAMES.land], 1);
  mk(`${k}_reach`, k, [KID_FRAMES.reach], 1);
  mk(`${k}_sit`, k, [KID_FRAMES.sit], 1);
  mk(`${k}_cheer`, k, [KID_FRAMES.cheer, KID_FRAMES.idle[0]], 4);
  mk(`${k}_hold`, k, [KID_FRAMES.hold], 1);
}

function dogAnims(scene: Phaser.Scene, k: string) {
  const A = scene.anims;
  const mk = (key: string, texKey: string, frames: number[], rate: number, repeat = -1) => {
    if (A.exists(key)) A.remove(key);
    A.create({ key, frames: frames.map((f) => ({ key: texKey, frame: f })), frameRate: rate, repeat });
  };
  mk(`${k}_idle`, k, DOG_FRAMES.idle, 3);
  mk(`${k}_walk`, k, DOG_FRAMES.walk, 13);
  mk(`${k}_run`, k, DOG_FRAMES.run, 15);
  mk(`${k}_zoom`, k, DOG_FRAMES.zoom, 19);
  mk(`${k}_sit`, k, [DOG_FRAMES.sit, DOG_FRAMES.sitwag], 3);
  mk(`${k}_dig`, k, DOG_FRAMES.dig, 9);
  mk(`${k}_roll`, k, DOG_FRAMES.roll, 4);
  mk(`${k}_shake`, k, DOG_FRAMES.shake, 16);
  mk(`${k}_sneeze`, k, [DOG_FRAMES.sneeze], 1);
  mk(`${k}_bark`, k, [DOG_FRAMES.bark, DOG_FRAMES.idle[0]], 5);
}

export function makeCharacters(scene: Phaser.Scene) {
  const person = (key: string, F: { w: number; h: number; ox: number; oy: number }, n: number, L: Look, pose: (i: number) => Pose) =>
    sheet(scene, key, F.w, F.h, n, (c, i, r) => {
      c.save();
      c.translate(F.ox, F.oy);
      personShadow(c, L, pose(i));
      c.restore();
      lit(c, F.w, F.h, (s) =>
        outlined(s, F.w, F.h, (o) => {
          o.translate(F.ox, F.oy);
          drawPerson(o, r, L, pose(i));
          (HAND_AT[key] ||= [])[i] = [{ ...HANDS[0] }, { ...HANDS[1] }];
        })
      , true, 0.9);
    });
  person('kid', KID_FRAME, KID_FRAME_COUNT, BIG, (i) => kidPose(i, false));
  person('toddler', TODDLER_FRAME, KID_FRAME_COUNT, LITTLE, (i) => kidPose(i, true));
  person('mom', { w: 140, h: 260, ox: 66, oy: 250 }, 2, MOM, momPose);
  for (const costume of ['', 'space']) {
    sheet(scene, costume ? `dog_${costume}` : 'dog', 176, 132, DOG_FRAME_COUNT, (c, i, r) => {
      drawDog(c, r, { ...dogPose(i), shadowOnly: true }, costume);
      lit(c, 176, 132, (s) => outlined(s, 176, 132, (o) => drawDog(o, r, { ...dogPose(i), shadow: false }, costume), 1.4), true, 0.6);
    });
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
  for (const k of ['kid', 'toddler']) kidAnims(scene, k);
  for (const k of ['dog', 'dog_space']) dogAnims(scene, k);
  mk('mom_talk', 'mom', [1, 0], 2.5);
  mk('alien_happy', 'alien', [1, 0], 4);
  mk('cat_run', 'cat', [1, 2], 10);
  for (const k of ['butterfly', 'butterfly_b', 'butterfly_c']) mk(`${k}_fly`, k, [0, 1], 9);
}

// ---------------------------------------------------------------- painted puppets
// A boy painted once as separate parts (head, torso, upper arm, forearm with hand, thigh, shin,
// shoe) and posed on the same skeleton as the code-drawn figure. Every frame uses the very same
// paint, so nothing flickers between frames, and extra in-between frames cost nothing.
export const PUPPET_PARTS = ['head', 'torso', 'upper', 'fore', 'thigh', 'shin', 'shoe'] as const;
type Part = (typeof PUPPET_PARTS)[number];
type Img = HTMLImageElement | HTMLCanvasElement;
interface Rig {
  near: Record<Part, Img>;
  far: Record<Part, Img>;
  /** how the head painting sits on the skull centre, in units of the head radius */
  head: { w: number; h: number; cx: number; cy: number; lift: number; skin: string; back: number; belly: number };
}
/** the walk and run cycles of a puppet are baked with this many drawings (the painted sheets had 12) */
export const PUPPET_CYCLE = 24;
/** first extra frame of a puppet sheet: walk, run, carry-walk, carry-run, PUPPET_CYCLE drawings each */
export const PUPPET_EXTRA = KID_FRAME_COUNT;

function farCopy(img: Img, tint = 'rgba(38,44,92,0.34)'): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = img.width;
  cv.height = img.height;
  const c = cv.getContext('2d')!;
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = tint;
  c.fillRect(0, 0, cv.width, cv.height);
  return cv;
}

function drawPuppet(c: Ctx, L: Look, p: Pose, G: Rig) {
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  const lean = p.lean || 0;
  const shoeH = L.shoeL * 0.34;
  const legPts = (i: number) => {
    const [a, k] = p.legs[i];
    const kx = Math.sin(a) * L.thigh;
    const ky = Math.cos(a) * L.thigh;
    const sa = a - k;
    return { kx, ky, ax: kx + Math.sin(sa) * L.shin, ay: ky + Math.cos(sa) * L.shin, sa };
  };
  const legs = [legPts(0), legPts(1)];
  const lowest = Math.max(legs[0].ay, legs[1].ay) + shoeH;
  const hipY = p.hipY ?? (p.air ? -(L.thigh + L.shin + shoeH) : -Math.max(lowest + (p.lift || 0), (p.fly || 0) * (L.thigh + L.shin + shoeH)));
  const d = L.depth;
  const T = L.torso;
  const toWorld = (lx: number, ly: number) => ({ x: lx * Math.cos(lean) - ly * Math.sin(lean), y: hipY + lx * Math.sin(lean) + ly * Math.cos(lean) });
  /** a part painted hanging straight down, laid from one joint to the next; capA/capB = paint beyond each joint */
  const bone = (img: Img, x1: number, y1: number, x2: number, y2: number, w: number, capA: number, capB: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
    c.drawImage(img, -w / 2, -capA, w, len + capA + capB);
    c.restore();
  };
  const arm = (i: number) => {
    const [a, e] = p.arms[i];
    const P = i === 1 ? G.far : G.near;
    // seen side on, both shoulders sit near the middle of the body
    const s = toWorld(i === 0 ? -d * 0.02 : d * 0.08, -T + L.armW * (i === 0 ? 1.25 : 1.45));
    const ex = s.x + Math.sin(a) * L.upper;
    const ey = s.y + Math.cos(a) * L.upper;
    const fa = a + e;
    const wx = ex + Math.sin(fa) * L.fore;
    const wy = ey + Math.cos(fa) * L.fore;
    const w = L.armW * 1.62;
    bone(P.fore, ex, ey, wx, wy, w * 0.86, w * 0.3, L.armW * 1.15);
    bone(P.upper, s.x, s.y, ex, ey, i === 0 ? w : w * 0.92, w * 0.42, w * 0.36);
    HANDS[i] = { x: wx + Math.sin(fa) * L.armW * 0.45, y: wy + Math.cos(fa) * L.armW * 0.45 };
  };
  const leg = (i: number) => {
    const g = legs[i];
    const P = i === 1 ? G.far : G.near;
    const hip = toWorld(i === 0 ? d * 0.02 : -d * 0.08, 0);
    const kx = hip.x + g.kx;
    const ky = hipY + g.ky;
    const ax = hip.x + g.ax;
    const ay = hipY + g.ay;
    const sl = L.shoeL;
    c.save();
    c.translate(ax, ay);
    c.rotate(Phaser.Math.Clamp(-g.sa * 0.85, -0.5, 1.2));
    c.drawImage(P.shoe, -sl * 0.5, -shoeH * 1.75, sl * 1.34, shoeH * 2.9);
    c.restore();
    const w = L.legW * 1.95;
    bone(P.shin, kx, ky, ax, ay, w * 0.8, w * 0.3, 2);
    bone(P.thigh, hip.x, hipY - 5, kx, ky, w, w * 0.42, w * 0.36);
  };
  arm(1);
  leg(1);
  leg(0);
  c.save();
  c.translate(0, hipY);
  c.rotate(lean);
  // the body painting ends just below the waistband (at 80% of its height); the thighs make the hips
  c.drawImage(G.near.torso, -d * 0.7 * G.head.belly - (1 - G.head.belly) * d * 0.25, -T - 4, d * 1.4 * G.head.belly, (T + 3) / 0.8);
  c.restore();
  const top = toWorld(d * 0.04, -T);
  const ht = lean * 0.5 + (p.head || 0);
  const H = G.head;
  const nx = top.x + Math.sin(ht) * (L.neck + L.head * 0.82) + L.head * 0.12 - H.back;
  const ny = top.y - Math.cos(ht) * (L.neck + L.head * 0.82);
  // a short neck under the head painting, so head and collar always join
  cyl(c, H.skin, top.x + 2 - H.back * 0.6, top.y + 0.5, nx - L.head * 0.1 + Math.sin(ht) * H.lift, ny - Math.cos(ht) * H.lift + L.head * 0.5, L.head * 0.56, L.head * 0.56, 0.3);
  c.save();
  c.translate(nx + Math.sin(ht) * H.lift, ny - Math.cos(ht) * H.lift);
  c.rotate(ht);
  c.drawImage(G.near.head, -H.cx * H.w * L.head, -H.cy * H.h * L.head, H.w * L.head, H.h * L.head);
  c.restore();
  arm(0);
}

const HEAD_FIT: Record<string, Rig['head']> = { kid: { w: 2.5, h: 3.0, cx: 0.5, cy: 0.4, lift: 6, skin: '#d9a184', back: 2.5, belly: 1 }, toddler: { w: 2.6, h: 2.9, cx: 0.5, cy: 0.42, lift: 4.5, skin: '#e0a98c', back: 4, belly: 0.88 } };

type Fit = { sx: number; sy: number; ox: number; oy: number };
const fitOf = (k: string): Fit | undefined => (FITS as Record<string, Fit>)[k];

/** re-bake a boy's sheet from his painted parts (textures ai_<key>_<part>); false when any part is missing.
 *  With an outfit, parts named ai_<key>_<outfit>_<part> replace the plain ones and the sheet is <key>_<outfit>. */
export function bakePuppet(scene: Phaser.Scene, key: 'kid' | 'toddler', outfit = ''): boolean {
  const T = scene.textures;
  if (!PUPPET_PARTS.every((p) => T.exists(`ai_${key}_${p}`))) return false;
  if (outfit && !T.exists(`ai_${key}_${outfit}_torso`)) return false;
  const tex = outfit ? `${key}_${outfit}` : key;
  const near = {} as Record<Part, Img>;
  const far = {} as Record<Part, Img>;
  for (const p of PUPPET_PARTS) {
    const k = outfit && T.exists(`ai_${key}_${outfit}_${p}`) ? `ai_${key}_${outfit}_${p}` : `ai_${key}_${p}`;
    near[p] = T.get(k).getSourceImage() as HTMLImageElement;
    far[p] = farCopy(near[p]);
  }
  let head = HEAD_FIT[key];
  const f = outfit ? fitOf(`${key}_${outfit}_head`) : undefined;
  if (f) head = { ...head, w: head.w * f.sx, h: head.h * f.sy, cx: (head.cx - f.ox) / f.sx, cy: (head.cy - f.oy) / f.sy };
  const G: Rig = { near, far, head };
  const little = key === 'toddler';
  const L = little ? LITTLE : BIG;
  const F = little ? TODDLER_FRAME : KID_FRAME;
  const N = PUPPET_CYCLE;
  const pose = (i: number): Pose => {
    if (i < PUPPET_EXTRA) return kidPose(i, little);
    const set = Math.floor((i - PUPPET_EXTRA) / N);
    const u = ((i - PUPPET_EXTRA) % N) / N;
    return kidPose([KID_FRAMES.walk[0], KID_FRAMES.run[0], KID_FRAMES.cwalk[0], KID_FRAMES.crun[0]][set], little, u);
  };
  HAND_AT[tex] = [];
  sheet(scene, tex, F.w, F.h, PUPPET_EXTRA + N * 4, (c, i) => {
    const p = pose(i);
    c.save();
    c.translate(F.ox, F.oy);
    personShadow(c, L, p);
    c.restore();
    outlined(c, F.w, F.h, (o) => {
      o.translate(F.ox, F.oy);
      drawPuppet(o, L, p, G);
      HAND_AT[tex][i] = [{ ...HANDS[0] }, { ...HANDS[1] }];
    }, 1.2);
  });
  kidAnims(scene, tex);
  const A = scene.anims;
  const mk = (name: string, set: number, rate: number) => {
    if (A.exists(name)) A.remove(name);
    A.create({ key: name, frames: range(PUPPET_EXTRA + set * N, N).map((f) => ({ key: tex, frame: f })), frameRate: rate * (N / CYCLE), repeat: -1 });
  };
  mk(`${tex}_walk`, 0, little ? 25 : 21);
  mk(`${tex}_run`, 1, little ? 32 : 28);
  mk(`${tex}_cwalk`, 2, little ? 25 : 21);
  mk(`${tex}_crun`, 3, little ? 32 : 28);
  return true;
}

/** make sure the boys' sheets for a world outfit exist (baked the first time that world is entered) */
export function ensureOutfit(scene: Phaser.Scene, outfit: string) {
  if (!outfit) return;
  for (const k of ['kid', 'toddler'] as const) if (!scene.textures.exists(`${k}_${outfit}`)) bakePuppet(scene, k, outfit);
}

// ---- the dog as a painted puppet
export const DOG_PARTS = ['body', 'head', 'headopen', 'tail', 'fupper', 'flower', 'hthigh', 'hshank', 'hfoot'] as const;
type DPart = (typeof DOG_PARTS)[number];
/** run, zoomies and walk are baked with this many drawings each on a puppet sheet (the painted sheet had 6) */
const DOG_CYCLE = 18;

interface DogHeadFit { shut?: Fit; open?: Fit; base: Img; baseOpen: Img }
function drawDogPuppet(c: Ctx, p: DogPose, N: Record<DPart, Img>, FAR: Record<DPart, Img>, HF: DogHeadFit) {
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.save();
  // longer legs than the code-drawn dog: the body rides higher by the same amount
  const LEG = p.sit || p.upside ? 1 : 1.34;
  const DY = (p.dy || 0) - (LEG - 1) * 42 - (p.sit ? 9 : 0) + (p.rot && !p.sit ? 6 : 0);
  c.translate(PDOG.ox, PDOG.oy + DY);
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
  // the straighter hind leg reaches further down for its length
  const HL = p.sit || p.upside ? 1 : LEG * 0.9;
  const AR = p.arch || 0;
  const rx = AR * 9;
  const ry = Math.max(0, AR) * 5;
  const bone = (img: Img, x1: number, y1: number, x2: number, y2: number, w: number, capA: number, capB: number, off = 0) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
    c.drawImage(img, -w / 2 + off, -capA, w, len + capA + capB);
    c.restore();
  };
  const front = (P: Record<DPart, Img>, hx: number, hy: number, a: number, l: number, bend: number) => {
    const ex = hx + Math.sin(a) * l * 0.5;
    const ey = hy + Math.cos(a) * l * 0.5;
    const a2 = a * 0.78 - 0.06 - bend;
    const fx = ex + Math.sin(a2) * l * 0.5;
    const fy = ey + Math.cos(a2) * l * 0.5;
    bone(P.flower, ex, ey, fx, fy, 17, 7, 5.5, 0.9);
    bone(P.fupper, hx, hy, ex, ey, 19, 9, 4);
  };
  const hind = (P: Record<DPart, Img>, hx: number, hy: number, a: number, l: number) => {
    if (p.sit) {
      // folded under him: haunch down and forward to the knee, a short upright foot planted on the ground.
      // Worked out in ground space (undoing the body's tilt) so the paw always sits on the floor.
      const r0 = p.rot || 0;
      const wx = -30 + (hx + 30) * Math.cos(r0) - (hy + 38) * Math.sin(r0);
      const wy = -38 + (hx + 30) * Math.sin(r0) + (hy + 38) * Math.cos(r0) + DY;
      c.save();
      c.translate(-30, -38);
      c.rotate(-r0);
      c.translate(30, 38 - DY);
      bone(P.hfoot, wx + 20, -15, wx + 25, -3.5, 15, 5, 5, 1.5);
      bone(P.hthigh, wx - 5, -25, wx + 21, -15, 35, 14, 8);
      c.restore();
      return;
    }
    const t = p.tuck || 0;
    const a1 = a + 0.22 + t * 0.6;
    const kx = hx + Math.sin(a1) * l * 0.42;
    const ky = hy + Math.cos(a1) * l * 0.42;
    const a2 = a - 0.36 - t * 0.5;
    const hox = kx + Math.sin(a2) * l * 0.38;
    const hoy = ky + Math.cos(a2) * l * 0.38;
    const a3 = a - 0.04 + t * 0.65;
    const fx = hox + Math.sin(a3) * l * 0.36;
    const fy = hoy + Math.cos(a3) * l * 0.36;
    bone(P.hfoot, hox, hoy, fx, fy, 13, 3, 5, 3.5);
    bone(P.hshank, kx, ky, hox, hoy, 19, 10, 6);
    bone(P.hthigh, hx, hy, kx, ky, 30, 11, 7, 3);
  };
  const tx = -47 + rx;
  const ty = -56 + ry;
  bone(N.tail, tx + 4, ty + 1, tx - Math.cos(p.tail) * 31, ty - Math.sin(p.tail) * 31 + 1, 7.5, 2, 0);
  const BD = p.bend || [0, 0];
  hind(FAR, -34 + rx, -44 + ry, p.legs[0], 44 * HL * LL[0]);
  front(FAR, 27, -42, p.legs[2], 40 * LEG * LL[2], BD[0]);
  // trunk: drawn in upright slices so the back can round and the rump tuck under
  const B = N.body;
  const S = 26;
  const X0 = -53;
  const W = 108;
  const Y0 = -77;
  const H = W * (B.height / B.width);
  const up = AR * 6;
  for (let i = 0; i < S; i++) {
    const t = (i + 0.5) / S;
    const back = (1 - t) * (1 - t);
    const dx = rx * Math.pow(1 - t, 1.4);
    const dy = -up * Math.sin(Math.PI * Math.min(1, t * 1.15)) + ry * back;
    // the painted rump hangs lower than the thigh that covers it: stop it short so nothing pokes out behind the leg
    const keep = p.sit ? 1 : Math.min(1, 0.6 + t * 1.7);
    c.drawImage(B, (i * B.width) / S, 0, B.width / S + 0.6, B.height * keep, X0 + (i * W) / S + dx, Y0 + dy, W / S + 0.7, H * keep);
  }
  hind(N, -38.5 + rx, -44 + ry, p.legs[1], 44 * HL * LL[1]);
  front(N, 21, -42, p.legs[3], 40 * LEG * LL[3], BD[1]);
  const hd = p.headDy || 0;
  const open = !!(p.mouth || p.tongue);
  const head = open ? N.headopen : N.head;
  c.save();
  c.translate(47, -73 + hd);
  c.rotate((p.headRot || 0) + 0.06);
  const hw = 57;
  const base = open ? HF.baseOpen : HF.base;
  const hh = hw * (base.height / base.width);
  let hx0 = -hw * (open ? 0.5 : 0.56);
  let hy0 = -hh * 0.38;
  let hw2 = hw;
  let hh2 = hh;
  const hf = open ? HF.open : HF.shut;
  if (hf) {
    // a hat or helmet makes the painting bigger; keep the dog's own head where it was
    hx0 += hf.ox * hw;
    hy0 += hf.oy * hh;
    hw2 = hw * hf.sx;
    hh2 = hh * hf.sy;
  }
  c.drawImage(head, hx0, hy0, hw2, hh2);
  c.restore();
  c.restore();
}

/** re-bake the dog's sheets from his painted parts (textures ai_dog_<part>); false when any part is missing */
const bakedDogs = new Set<string>();
/** bake a costume's dog sheet the first time it is needed (each one takes a moment) */
export function ensureDogCostume(scene: Phaser.Scene, costume: string) {
  if (!costume || bakedDogs.has(costume) || !scene.game.registry.get('paintedDog')) return;
  bakeDogPuppet(scene, [costume]);
}

export function bakeDogPuppet(scene: Phaser.Scene, costumes: string[] = ['']): boolean {
  const T = scene.textures;
  if (!DOG_PARTS.every((p) => T.exists(`ai_dog_${p}`))) return false;
  const near = {} as Record<DPart, Img>;
  const far = {} as Record<DPart, Img>;
  for (const p of DOG_PARTS) {
    near[p] = T.get(`ai_dog_${p}`).getSourceImage() as HTMLImageElement;
    far[p] = farCopy(near[p], 'rgba(8,8,14,0.42)');
  }
  for (const p of ['fupper', 'hshank', 'hfoot'] as DPart[]) near[p] = farCopy(near[p], 'rgba(120,124,150,0.1)');
  const C = DOG_CYCLE;
  const pose = (i: number): DogPose => {
    if (i < DOG_FRAME_COUNT) return dogPose(i);
    const set = Math.floor((i - DOG_FRAME_COUNT) / C);
    return dogPose([2, 24, 18][set], ((i - DOG_FRAME_COUNT) % C) / C);
  };
  for (const costume of costumes) {
    bakedDogs.add(costume);
    const key = costume ? `dog_${costume}` : 'dog';
    const parts = { ...near };
    const HF: DogHeadFit = { base: near.head, baseOpen: near.headopen };
    if (costume) {
      if (T.exists(`ai_dog_${costume}_head`)) {
        parts.head = T.get(`ai_dog_${costume}_head`).getSourceImage() as HTMLImageElement;
        HF.shut = fitOf(`dog_${costume}_head`);
      }
      if (T.exists(`ai_dog_${costume}_headopen`)) {
        parts.headopen = T.get(`ai_dog_${costume}_headopen`).getSourceImage() as HTMLImageElement;
        HF.open = fitOf(`dog_${costume}_headopen`);
      }
    }
    sheet(scene, key, PDOG.w, PDOG.h, DOG_FRAME_COUNT + C * 3, (c, i) => outlined(c, PDOG.w, PDOG.h, (o) => drawDogPuppet(o, pose(i), parts, far, HF), 1.1));
    dogAnims(scene, key);
    const A = scene.anims;
    const mk = (name: string, set: number, rate: number) => {
      if (A.exists(name)) A.remove(name);
      A.create({ key: name, frames: range(DOG_FRAME_COUNT + set * C, C).map((f) => ({ key, frame: f })), frameRate: rate * (C / 6), repeat: -1 });
    };
    mk(`${key}_run`, 0, 15);
    mk(`${key}_zoom`, 1, 19);
    mk(`${key}_walk`, 2, 13);
  }
  return true;
}
