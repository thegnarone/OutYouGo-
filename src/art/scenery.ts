// Painted scenery. These repaint the big background pieces with layered brush dabs,
// a single sun direction (upper right) and atmospheric depth: far things are paler and
// bluer, near things darker and warmer.
import Phaser from 'phaser';
import { Ctx, Rng, E, P, R, blobPath, dot, glow, mix, paint, rgba, shade, tex, wash } from './paint';
import { ART } from './pixel';

type Pal = [string, string, string, string];

/** a mass of leaves: dark underpainting, then mid, light and sunlit dabs toward the sun */
function clump(c: Ctx, r: Rng, x: number, y: number, rx: number, ry: number, pal: Pal, n: number, size: number) {
  c.fillStyle = pal[0];
  c.beginPath();
  blobPath(c, x, y, rx * 0.92, ry * 0.92, r, 0.16, 12);
  c.fill();
  const dab = (col: string, a: number, cx: number, cy: number, sx: number, sy: number, cnt: number, s: number) => {
    for (let i = 0; i < cnt; i++) {
      const an = r.next() * Math.PI * 2;
      const rad = Math.sqrt(r.next());
      c.fillStyle = rgba(shade(col, r.range(-0.1, 0.1)), a);
      c.beginPath();
      c.ellipse(cx + Math.cos(an) * rad * sx, cy + Math.sin(an) * rad * sy, s * r.range(0.6, 1.4), s * r.range(0.3, 0.65), r.range(-1.0, 0.3), 0, Math.PI * 2);
      c.fill();
    }
  };
  dab(pal[0], 0.9, x, y, rx * 1.04, ry * 1.04, n * 0.7, size);
  dab(pal[1], 0.85, x + rx * 0.06, y - ry * 0.1, rx * 0.92, ry * 0.86, n, size);
  dab(pal[2], 0.8, x + rx * 0.2, y - ry * 0.28, rx * 0.68, ry * 0.58, n * 0.75, size * 0.9);
  dab(pal[3], 0.75, x + rx * 0.3, y - ry * 0.46, rx * 0.44, ry * 0.34, n * 0.35, size * 0.75);
}

/** draw three times so the texture tiles sideways */
function wrap(W: number, f: (ox: number) => void) {
  for (const ox of [-W, 0, W]) f(ox);
}

/** paint over what is already in a texture (keeps its shape) */
function over(scene: Phaser.Scene, key: string, draw: (c: Ctx, w: number, h: number, r: Rng) => void, op: GlobalCompositeOperation = 'source-atop') {
  if (!scene.textures.exists(key)) return;
  const t = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  const c = t.getContext();
  c.save();
  c.globalCompositeOperation = op;
  draw(c, t.width, t.height, new Rng(77));
  c.restore();
  t.refresh();
}

/** one consistent light over a prop: warm on the upper right, cool violet on the lower left */
function grade(scene: Phaser.Scene, keys: string[], strength = 1) {
  for (const k of keys)
    over(scene, k, (c, w, h) => {
      const g = c.createLinearGradient(w, 0, w * 0.25, h);
      g.addColorStop(0, `rgba(255,224,160,${0.26 * strength})`);
      g.addColorStop(0.5, 'rgba(255,224,160,0)');
      g.addColorStop(1, `rgba(52,50,110,${0.3 * strength})`);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
}

/** a crisp dark line around a prop's silhouette so it reads against the painted ground */
function ink(scene: Phaser.Scene, keys: string[], width = 1.5) {
  if (ART.pixel) return;
  for (const k of keys) {
    if (!scene.textures.exists(k)) continue;
    const t = scene.textures.get(k) as Phaser.Textures.CanvasTexture;
    if (!t.getContext) continue;
    const c = t.getContext();
    const w = t.width;
    const h = t.height;
    const src = document.createElement('canvas');
    src.width = w;
    src.height = h;
    src.getContext('2d')!.drawImage(t.getSourceImage() as HTMLCanvasElement, 0, 0);
    const o = document.createElement('canvas');
    o.width = w;
    o.height = h;
    const oc = o.getContext('2d')!;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oc.drawImage(src, Math.cos(a) * width, Math.sin(a) * width);
    }
    oc.globalCompositeOperation = 'source-in';
    oc.fillStyle = 'rgba(58,40,44,0.32)';
    oc.fillRect(0, 0, w, h);
    oc.globalCompositeOperation = 'source-over';
    oc.drawImage(src, 0, 0);
    c.clearRect(0, 0, w, h);
    c.drawImage(o, 0, 0);
    t.refresh();
  }
}

const TREE: Pal = ['#2c4638', '#4a7044', '#84a44c', '#dcd070'];
const TREE_FAR: Pal = ['#4f7062', '#6a8c68', '#98ae6c', '#d6cf88'];
const TREE_DUSKY: Pal = ['#3e5c50', '#5b8058', '#8ea85c', '#d9cf7c'];

export function makeScenery(scene: Phaser.Scene) {
  // ------------------------------------------------------------ sky
  tex(scene, 'sky_day', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#5d8eac', '#8fb7c0', '#cfd9bd', '#f3dba6', '#f6c98c'], 90);
    glow(c, 1010, 400, 620, '#ffe9a8', 0.55);
    glow(c, 1010, 400, 300, '#fff3c4', 0.7);
    glow(c, 1010, 400, 90, '#fffbe8', 0.95);
    // high thin cloud streaks catching the light
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = r.range(40, 380);
      const x = r.range(-100, 1280);
      c.strokeStyle = rgba(mix('#ffffff', '#ffd9a0', r.next()), r.range(0.06, 0.16));
      c.lineWidth = r.range(8, 26);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 160, y - r.range(4, 22), x + r.range(260, 520), y - r.range(10, 44));
      c.stroke();
    }
  });
  tex(scene, 'sky_dusk', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#272c58', '#4d477e', '#9a6a8e', '#e08f7c', '#f6b877'], 90);
    glow(c, 300, 600, 520, '#ffc27a', 0.6);
    glow(c, 300, 600, 200, '#ffe0a8', 0.6);
    const rr = new Rng(9);
    for (let i = 0; i < 90; i++) dot(c, `rgba(255,248,226,${rr.range(0.25, 0.9)})`, rr.next() * 1280, rr.next() * 300, rr.range(0.7, 1.9));
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = r.range(300, 520);
      const x = r.range(-100, 1100);
      c.strokeStyle = rgba(mix('#f7a37c', '#6a4f86', r.next()), r.range(0.12, 0.26));
      c.lineWidth = r.range(8, 24);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 180, y - 12, x + r.range(280, 520), y + r.range(-10, 10));
      c.stroke();
    }
  });
  tex(scene, 'cloud', 420, 190, (c, r) => {
    const puff = (col: string, a: number, dy: number, sc: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const t = r.next();
        const x = 60 + t * 300;
        const top = 96 - Math.sin(t * Math.PI) * 52;
        c.fillStyle = rgba(col, a * r.range(0.5, 1));
        c.beginPath();
        E(c, x + r.range(-10, 10), top + dy + r.range(0, 34), r.range(22, 50) * sc, r.range(14, 28) * sc);
        c.fill();
      }
    };
    puff('#a9aec6', 0.3, 30, 1.1, 30);
    puff('#f1e6d6', 0.34, 12, 1, 46);
    puff('#fff6e2', 0.4, 0, 0.8, 40);
    puff('#ffffff', 0.4, -6, 0.5, 22);
    // flat soft base
    c.globalCompositeOperation = 'destination-out';
    const g = c.createLinearGradient(0, 132, 0, 172);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = g;
    c.fillRect(0, 132, 420, 60);
    c.globalCompositeOperation = 'source-over';
  });

  // ------------------------------------------------------------ distance
  tex(scene, 'hills', 1600, 380, (c, r) => {
    const ridge = (base: number, amp: number, k: number, ph: number) => (x: number) =>
      base - Math.sin((x / 1600) * Math.PI * 2 * k + ph) * amp - Math.sin((x / 1600) * Math.PI * 2 * (k + 2) + ph * 2) * amp * 0.3 - Math.sin((x / 1600) * Math.PI * 2 * (k + 5) + ph) * amp * 0.08;
    const layer = (col: string, lightCol: string, f: (x: number) => number, top: number, trees: number) => {
      const path = () => {
        c.moveTo(0, 380);
        for (let x = 0; x <= 1600; x += 10) c.lineTo(x, f(x));
        c.lineTo(1600, 380);
        c.closePath();
      };
      c.save();
      c.beginPath();
      path();
      c.fillStyle = col;
      c.fill();
      c.clip();
      c.lineCap = 'round';
      // slope strokes: light on the faces that look at the sun, cool on the others
      for (let i = 0; i < 260; i++) {
        const x = r.next() * 1600;
        const y0 = f(x);
        const y = y0 + r.next() * r.next() * (380 - y0);
        const slope = f(x + 12) - f(x - 12);
        const litUp = slope > 0;
        const len = r.range(40, 150);
        wrap(1600, (ox) => {
          c.strokeStyle = rgba(litUp ? mix(col, lightCol, r.range(0.3, 0.8)) : shade(mix(col, '#44507a', 0.25), r.range(-0.08, 0.04)), r.range(0.14, 0.4));
          c.lineWidth = r.range(6, 22);
          c.beginPath();
          c.moveTo(x + ox - len / 2, y - slope * (len / 48));
          c.lineTo(x + ox + len / 2, y + slope * (len / 48));
          c.stroke();
        });
      }
      // little tree line dabs for scale
      for (let i = 0; i < trees; i++) {
        const x = r.next() * 1600;
        const y = f(x) + r.range(4, 60);
        const s = r.range(5, 12);
        wrap(1600, (ox) => {
          c.fillStyle = rgba(shade(mix(col, '#2f4a44', 0.45), r.range(-0.05, 0.05)), 0.6);
          c.beginPath();
          E(c, x + ox, y, s * 1.2, s);
          c.fill();
        });
      }
      // mist gathers at the foot of each range
      const g = c.createLinearGradient(0, top, 0, 380);
      g.addColorStop(0, 'rgba(246,226,186,0)');
      g.addColorStop(1, 'rgba(246,226,186,0.6)');
      c.fillStyle = g;
      c.fillRect(0, top, 1600, 380 - top);
      c.restore();
    };
    layer('#8da4b6', '#e8d7b4', ridge(120, 70, 2, 0.5), 120, 0);
    layer('#7f9f9a', '#d9d596', ridge(190, 50, 3, 2), 190, 60);
    layer('#7a9c76', '#cfd47e', ridge(262, 34, 4, 4), 250, 110);
  });
  tex(scene, 'trees_far', 1600, 440, (c, r) => {
    const row = (n: number, hMin: number, hMax: number, pal: Pal, baseY: number) => {
      for (let i = 0; i < n; i++) {
        const x = (i / n) * 1600 + r.range(-40, 40);
        const h = r.range(hMin, hMax);
        const seed = r.int(1, 99999);
        wrap(1600, (ox) => {
          const rr = new Rng(seed);
          const cx = x + ox;
          // trunk
          c.strokeStyle = mix(pal[0], '#5a4636', 0.5);
          c.lineWidth = h * 0.045;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(cx, baseY);
          c.quadraticCurveTo(cx + rr.range(-8, 8), baseY - h * 0.3, cx + rr.range(-6, 6), baseY - h * 0.55);
          c.stroke();
          const k = 5 + rr.int(0, 3);
          for (let j = 0; j < k; j++) {
            const a = (j / k) * Math.PI * 2;
            clump(c, rr, cx + Math.cos(a) * h * 0.2, baseY - h * 0.66 + Math.sin(a) * h * 0.16, h * rr.range(0.16, 0.24), h * rr.range(0.13, 0.19), pal, 36, h * 0.03);
          }
          clump(c, rr, cx, baseY - h * 0.72, h * 0.26, h * 0.22, pal, 60, h * 0.032);
        });
      }
    };
    row(9, 230, 330, TREE_FAR, 440);
    // haze between the rows pushes the back row away
    const g = c.createLinearGradient(0, 100, 0, 440);
    g.addColorStop(0, 'rgba(206,214,196,0.0)');
    g.addColorStop(1, 'rgba(226,222,186,0.42)');
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = g;
    c.fillRect(0, 0, 1600, 440);
    c.globalCompositeOperation = 'source-over';
    row(8, 150, 250, TREE_DUSKY, 446);
    // hedge along the bottom
    for (let i = 0; i < 26; i++) {
      const x = r.next() * 1600;
      const seed = r.int(1, 99999);
      wrap(1600, (ox) => clump(c, new Rng(seed), x + ox, 420, 56, 30, TREE_DUSKY, 30, 6));
    }
  });

  // ------------------------------------------------------------ fence and lawn
  tex(scene, 'fence', 256, 190, (c, r) => {
    const rail = (y: number) => {
      const g = c.createLinearGradient(0, y, 0, y + 13);
      g.addColorStop(0, '#d9cfbc');
      g.addColorStop(1, '#9d9aa8');
      c.fillStyle = g;
      c.fillRect(0, y, 256, 13);
    };
    rail(62);
    rail(132);
    for (let x = 0; x < 256; x += 32) {
      const top = 14 + r.range(-3, 3);
      // the board's sunlit edge: it has thickness
      c.fillStyle = '#fbf3e2';
      c.beginPath();
      P(c, [x + 28, top + 16, x + 32, top + 19, x + 32, 190, x + 28, 190]);
      c.fill();
      c.fillStyle = 'rgba(90,110,120,0.3)';
      c.fillRect(x + 28, 120, 4, 70);
      const path = () => P(c, [x + 4, 190, x + 4, top + 16, x + 16, top, x + 28, top + 16, x + 28, 190]);
      paint(c, r, '#ece2cc', path, [x + 4, top, 24, 190 - top], { dabs: 16, edge: 0.2, light: 0.1, dir: 1.55 });
      c.save();
      c.beginPath();
      path();
      c.clip();
      // shadow side of each board, and the shadow the rails throw
      c.fillStyle = 'rgba(98,98,140,0.3)';
      c.fillRect(x + 4, 0, 5, 190);
      c.fillStyle = 'rgba(255,240,200,0.45)';
      c.fillRect(x + 24, 0, 4, 190);
      const g = c.createLinearGradient(0, 100, 0, 190);
      g.addColorStop(0, 'rgba(90,110,120,0)');
      g.addColorStop(1, 'rgba(84,118,96,0.42)');
      c.fillStyle = g;
      c.fillRect(x, 100, 32, 90);
      // shadow cast by the rails across the boards, and a crisp board edge
      c.fillStyle = 'rgba(70,74,120,0.22)';
      c.fillRect(x, 75, 32, 6);
      c.fillRect(x, 145, 32, 6);
      c.strokeStyle = 'rgba(80,70,80,0.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      path();
      c.stroke();
      // weathering
      c.strokeStyle = 'rgba(120,104,90,0.22)';
      c.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const sx = x + r.range(8, 24);
        const sy = r.range(40, 150);
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + r.range(-1, 1), sy + r.range(12, 36));
        c.stroke();
      }
      c.restore();
    }
  });
  tex(scene, 'grass', 512, 330, (c, r) => {
    const g = c.createLinearGradient(0, 26, 0, 330);
    g.addColorStop(0, '#9db85a');
    g.addColorStop(0.2, '#7fa352');
    g.addColorStop(0.6, '#5e874c');
    g.addColorStop(1, '#456f48');
    c.fillStyle = g;
    c.fillRect(0, 28, 512, 302);
    c.lineCap = 'round';
    // broad mown strokes
    for (let i = 0; i < 120; i++) {
      const y = r.range(34, 330);
      const x = r.next() * 512;
      const t = (y - 28) / 302;
      const col = mix(mix('#a9c060', '#4a744a', t), r.next() < 0.5 ? '#d2cf70' : '#35604a', r.range(0, 0.35));
      const len = r.range(50, 190);
      const lw = r.range(6, 20);
      const a = r.range(0.12, 0.32);
      wrap(512, (ox) => {
        c.strokeStyle = rgba(col, a);
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + ox - len / 2, y);
        c.quadraticCurveTo(x + ox, y + 5, x + ox + len / 2, y - 2);
        c.stroke();
      });
    }
    // mown stripes, slanted like a lawn seen from a little above
    c.save();
    c.beginPath();
    c.rect(0, 30, 512, 300);
    c.clip();
    for (let k = -4; k < 12; k++) {
      const x0 = k * 64;
      c.fillStyle = k % 2 ? 'rgba(220,226,140,0.1)' : 'rgba(30,70,50,0.1)';
      c.beginPath();
      P(c, [x0, 30, x0 + 64, 30, x0 + 64 - 150, 330, x0 - 150, 330]);
      c.fill();
    }
    // shade along the back where the fence and hedge block the low sun
    const sh = c.createLinearGradient(0, 28, 0, 90);
    sh.addColorStop(0, 'rgba(30,54,58,0.42)');
    sh.addColorStop(1, 'rgba(30,54,58,0)');
    c.fillStyle = sh;
    c.fillRect(0, 28, 512, 62);
    c.restore();
    // pools of sunlight
    for (let i = 0; i < 9; i++) {
      const x = r.next() * 512;
      const y = r.range(50, 300);
      const rx = r.range(40, 110);
      wrap(512, (ox) => {
        const gg = c.createRadialGradient(0, 0, 0, 0, 0, rx);
        gg.addColorStop(0, 'rgba(232,226,120,0.22)');
        gg.addColorStop(1, 'rgba(232,226,120,0)');
        c.save();
        c.translate(x + ox, y);
        c.scale(1, 0.25);
        c.fillStyle = gg;
        c.fillRect(-rx, -rx, rx * 2, rx * 2);
        c.restore();
      });
    }
    // blades, bigger toward the viewer
    for (let i = 0; i < 520; i++) {
      const y = 34 + Math.pow(r.next(), 0.8) * 296;
      const x = r.next() * 512;
      const t = (y - 28) / 302;
      const h = (5 + t * 16) * r.range(0.6, 1.3);
      const col = r.next() < 0.4 ? mix('#c6d26a', '#7aa04c', t) : mix('#55824a', '#2f5640', t * r.next());
      const bend = r.range(-5, 5);
      const lw = 1.3 + t * 2;
      wrap(512, (ox) => {
        c.strokeStyle = rgba(col, 0.75);
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + ox, y);
        c.quadraticCurveTo(x + ox + bend * 0.3, y - h * 0.6, x + ox + bend, y - h);
        c.stroke();
      });
    }
    // the top edge: tufts against the fence, some catching the sun
    for (let i = 0; i < 230; i++) {
      const x = r.next() * 512;
      const h = r.range(8, 30);
      const col = r.pick(['#587f46', '#6f9a4c', '#8fb054', '#b9c962', '#3f6844']);
      const bend = r.range(-7, 7);
      const lw = r.range(2, 4);
      wrap(512, (ox) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + ox, 34);
        c.quadraticCurveTo(x + ox + bend * 0.3, 34 - h * 0.6, x + ox + bend, 34 - h);
        c.stroke();
      });
    }
    // clover and daisies
    for (let i = 0; i < 26; i++) {
      const x = r.next() * 512;
      const y = r.range(50, 320);
      const s = 1.4 + ((y - 28) / 302) * 2;
      dot(c, r.next() < 0.6 ? 'rgba(250,246,226,0.9)' : 'rgba(240,208,104,0.9)', x, y, s);
    }
  });
  // dark, soft foreground grass that slides past in front of everything
  tex(scene, 'fg_grass', 512, 200, (c, r) => {
    c.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = r.next() * 512;
      const h = r.range(50, 150) * (0.5 + 0.5 * Math.abs(Math.sin(x * 0.012 + 1)));
      const bend = r.range(-36, 36);
      const lw = r.range(4, 10);
      const col = r.pick(['#1f3a30', '#27483a', '#1a3230', '#2f5440']);
      wrap(512, (ox) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + ox, 204);
        c.quadraticCurveTo(x + ox + bend * 0.2, 200 - h * 0.6, x + ox + bend, 200 - h);
        c.stroke();
      });
    }
    const g = c.createLinearGradient(0, 120, 0, 200);
    g.addColorStop(0, 'rgba(26,50,44,0)');
    g.addColorStop(1, 'rgba(26,50,44,1)');
    c.fillStyle = g;
    c.fillRect(0, 120, 512, 80);
  });
  // slanting beams of late sun, added over the scene
  tex(scene, 'sunrays', 640, 360, (c, r) => {
    for (let i = 0; i < 9; i++) {
      const x = 180 + i * 62 + r.range(-20, 20);
      const w = r.range(18, 60);
      const g = c.createLinearGradient(x, 0, x - 200, 360);
      g.addColorStop(0, `rgba(255,232,170,${r.range(0.1, 0.26)})`);
      g.addColorStop(1, 'rgba(255,232,170,0)');
      c.fillStyle = g;
      c.beginPath();
      P(c, [x, 0, x + w, 0, x + w - 230, 360, x - 250, 360]);
      c.fill();
    }
  });
  // shade under the big tree, with holes where the sun gets through
  tex(scene, 'tree_shade', 700, 120, (c, r) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 350);
    g.addColorStop(0, 'rgba(30,60,60,0.5)');
    g.addColorStop(0.7, 'rgba(30,60,60,0.34)');
    g.addColorStop(1, 'rgba(30,60,60,0)');
    c.save();
    c.translate(350, 60);
    c.scale(1, 0.17);
    c.fillStyle = g;
    c.fillRect(-350, -350, 700, 700);
    c.restore();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 46; i++) {
      c.fillStyle = `rgba(0,0,0,${r.range(0.3, 0.8)})`;
      c.beginPath();
      E(c, r.range(60, 640), r.range(26, 96), r.range(8, 26), r.range(3, 7), r.range(-0.2, 0.2));
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  });

  // ------------------------------------------------------------ the big tree
  tex(scene, 'tree', 520, 660, (c, r) => {
    const bark = '#5f4838';
    const trunk = () => {
      c.moveTo(196, 660);
      c.bezierCurveTo(236, 600, 246, 440, 230, 290);
      c.lineTo(296, 280);
      c.bezierCurveTo(286, 430, 300, 600, 344, 660);
      c.closePath();
    };
    paint(c, r, bark, trunk, [196, 280, 148, 380], { dabs: 120, edge: 0.2, light: 0.1, dir: 1.5 });
    c.save();
    c.beginPath();
    trunk();
    c.clip();
    // sunlit side and bark furrows
    const g = c.createLinearGradient(220, 0, 320, 0);
    g.addColorStop(0, 'rgba(36,36,70,0.4)');
    g.addColorStop(0.55, 'rgba(36,36,70,0)');
    g.addColorStop(0.8, 'rgba(240,190,120,0.42)');
    g.addColorStop(1, 'rgba(255,220,150,0.6)');
    c.fillStyle = g;
    c.fillRect(190, 270, 160, 400);
    c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const x = r.range(214, 318);
      const y = r.range(300, 640);
      c.strokeStyle = rgba(r.next() < 0.6 ? '#2e2430' : '#c79a68', r.range(0.2, 0.5));
      c.lineWidth = r.range(1.2, 3);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + r.range(-4, 4), y + 20, x + r.range(-5, 5), y + r.range(26, 60));
      c.stroke();
    }
    c.restore();
    // boughs
    const bough = (x1: number, y1: number, x2: number, y2: number, w: number) => {
      c.strokeStyle = bark;
      c.lineCap = 'round';
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo((x1 + x2) / 2, y1 - 8, x2, y2);
      c.stroke();
      c.strokeStyle = 'rgba(232,186,120,0.45)';
      c.lineWidth = w * 0.28;
      c.beginPath();
      c.moveTo(x1, y1 - w * 0.3);
      c.quadraticCurveTo((x1 + x2) / 2, y1 - 8 - w * 0.3, x2, y2 - w * 0.3);
      c.stroke();
    };
    bough(262, 330, 446, 268, 26);
    bough(250, 320, 110, 246, 22);
    // crown, back to front
    const crowns: [number, number, number, number][] = [
      [260, 170, 200, 130], [120, 216, 110, 84], [404, 206, 106, 86], [250, 250, 170, 62],
      [176, 112, 112, 80], [344, 108, 118, 84], [260, 70, 120, 62], [96, 150, 76, 60], [432, 140, 78, 60],
    ];
    crowns.forEach(([x, y, rx, ry]) => clump(c, r, x, y, rx, ry, TREE, Math.round((rx * ry) / 34), 8.5));
    // leaves that let the sky through at the rim of the crown
    for (let i = 0; i < 60; i++) {
      const a = r.next() * Math.PI * 2;
      const x = 260 + Math.cos(a) * r.range(196, 236);
      const y = 170 + Math.sin(a) * r.range(118, 152);
      if (y > 300) continue;
      c.fillStyle = rgba(r.pick(TREE), 0.85);
      c.beginPath();
      c.ellipse(x, y, r.range(4, 9), r.range(2, 4), r.range(-1, 1), 0, Math.PI * 2);
      c.fill();
    }
  });
  tex(scene, 'bush', 280, 180, (c, r) => {
    const pal: Pal = ['#294536', '#44693f', '#7a9c4a', '#cfcb6c'];
    [[80, 122, 78, 58], [204, 126, 72, 52], [140, 90, 92, 68], [140, 140, 120, 40]].forEach(([x, y, rx, ry]) => clump(c, r, x, y, rx, ry, pal, 90, 7));
    for (let i = 0; i < 12; i++) {
      const x = r.range(40, 240);
      const y = r.range(50, 150);
      dot(c, 'rgba(120,50,60,0.6)', x + 1, y + 1.5, 4.2);
      dot(c, r.pick(['#d98a8a', '#e6a79a', '#c97078']), x, y, 4);
    }
  });

  // ------------------------------------------------------------ light over existing props
  over(scene, 'house_back', (c, w, h, r) => {
    // shadow under the eaves, cool reflected light low down, leaf shadows across the boards
    let g = c.createLinearGradient(0, 130, 0, 250);
    g.addColorStop(0, 'rgba(60,54,104,0.5)');
    g.addColorStop(1, 'rgba(60,54,104,0)');
    c.fillStyle = g;
    c.fillRect(0, 130, w, 120);
    g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(60,54,104,0.3)');
    g.addColorStop(0.6, 'rgba(60,54,104,0)');
    g.addColorStop(1, 'rgba(255,220,150,0.3)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(70,66,120,${r.range(0.03, 0.08)})`;
      c.beginPath();
      E(c, r.range(330, 620), r.range(150, 640), r.range(16, 44), r.range(8, 20), r.range(-0.8, 0));
      c.fill();
    }
    g = c.createLinearGradient(0, h - 150, 0, h);
    g.addColorStop(0, 'rgba(90,130,90,0)');
    g.addColorStop(1, 'rgba(80,120,84,0.3)');
    c.fillStyle = g;
    c.fillRect(0, h - 150, w, 150);
  });
  ink(scene, ['wagon', 'sandbox', 'box_rocket', 'gate', 'tire', 'dogbed', 'flatrock', 'sprinkler', 'ball', 'pinwheel', 'moonflag', 'sign_meteor', 'sign_rings', 'alien_rock', 'teddy', 'lantern', 'lantern_lit', 'fridge', 'stove', 'table', 'shelf', 'chest', 'bookstand', 'basket', 'sofa', 'lamp', 'plant', 'door', 'vase_flowers', 'jar', 'puddle', 'mound', 'bush', 'cookie', 'star', 'meteor', 'rocket_fly', 'big_basket', 'pan', 'plate', 'rocking_horse', 'wagon_west', 'trough', 'mill_tower', 'dream_rocket', 'pony', 'hay', 'cactus', 'cactus_small', 'boulder', 'campfire']);
  grade(scene, ['wagon', 'sandbox', 'box_rocket', 'gate', 'tire', 'door', 'flatrock', 'mound', 'dogbed', 'pinwheel', 'moonflag', 'fridge', 'stove', 'table', 'shelf', 'chest', 'bookstand', 'basket', 'sofa', 'lamp', 'plant', 'alien_rock', 'teddy', 'sign_meteor', 'sign_rings', 'rocket_fly', 'meteor', 'big_basket']);

  // where a tap is headed
  tex(scene, 'tap_ring', 120, 120, (c) => {
    c.strokeStyle = 'rgba(255,250,235,0.95)';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(60, 60, 50, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(90,70,54,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(60, 60, 55, 0, Math.PI * 2);
    c.stroke();
  });

  // ------------------------------------------------------------ canvas tooth and vignette
  tex(scene, 'paper', 256, 256, (c, r) => {
    // woven canvas: faint crossing threads, plus a few dry-brush drags
    for (let i = 0; i < 256; i += 4) {
      c.fillStyle = `rgba(60,44,40,${r.range(0.006, 0.018)})`;
      c.fillRect(0, i, 256, 1);
      c.fillStyle = `rgba(255,250,235,${r.range(0.006, 0.018)})`;
      c.fillRect(i + 2, 0, 1, 256);
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r.next() > 0.5 ? `rgba(60,44,40,${r.range(0.02, 0.05)})` : `rgba(255,250,235,${r.range(0.02, 0.06)})`;
      c.fillRect(r.next() * 256, r.next() * 256, r.range(1, 2.4), r.range(1, 2.4));
    }
  });
  tex(scene, 'vignette', 640, 360, (c) => {
    const g = c.createRadialGradient(340, 170, 130, 320, 180, 400);
    g.addColorStop(0, 'rgba(40,28,48,0)');
    g.addColorStop(0.7, 'rgba(40,28,48,0.2)');
    g.addColorStop(1, 'rgba(40,28,48,0.62)');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 360);
  });
  // floorboards seen from a little above: slanted seams, alternating planks, shade at the wall
  tex(scene, 'house_floor', 512, 200, (c, r) => {
    const g = c.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, '#7e5638');
    g.addColorStop(0.35, '#a87a52');
    g.addColorStop(1, '#b98a5e');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 200);
    const tones = ['#b08356', '#a07247', '#bb8f62', '#9a6c44'];
    for (let k = -3; k < 9; k++) {
      const x0 = k * 64;
      const tone = tones[((k % 4) + 4) % 4];
      c.fillStyle = rgba(tone, 0.45);
      c.beginPath();
      P(c, [x0, 0, x0 + 64, 0, x0 + 64 - 110, 200, x0 - 110, 200]);
      c.fill();
      // grain running along each plank
      c.strokeStyle = rgba('#6a4630', 0.22);
      c.lineWidth = 1;
      for (let j = 0; j < 5; j++) {
        const t = r.range(0.15, 0.85);
        c.beginPath();
        c.moveTo(x0 + 64 * t, 0);
        c.lineTo(x0 + 64 * t - 110, 200);
        c.stroke();
      }
      // seam with a lit edge
      c.strokeStyle = 'rgba(58,36,30,0.6)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x0, 0);
      c.lineTo(x0 - 110, 200);
      c.stroke();
      c.strokeStyle = 'rgba(255,228,180,0.25)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x0 + 2, 0);
      c.lineTo(x0 - 108, 200);
      c.stroke();
      // board ends
      const ey = r.range(40, 170);
      c.strokeStyle = 'rgba(58,36,30,0.45)';
      c.beginPath();
      c.moveTo(x0 + 64 - (ey / 200) * 110, ey);
      c.lineTo(x0 - (ey / 200) * 110, ey);
      c.stroke();
    }
    // shade where floor meets wall, and a soft sheen from the windows
    const ao = c.createLinearGradient(0, 0, 0, 40);
    ao.addColorStop(0, 'rgba(40,24,30,0.55)');
    ao.addColorStop(1, 'rgba(40,24,30,0)');
    c.fillStyle = ao;
    c.fillRect(0, 0, 512, 40);
  });

  // the room: deeper, warmer walls that fall into shadow toward the ceiling
  const mul = (keys: string[], col: string) => keys.forEach((k) => over(scene, k, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); }, 'multiply'));
  mul(['house_wall', 'house_wall_low'], '#e3c6a8');
  ['shelf', 'chest', 'bookstand', 'table', 'fridge', 'stove', 'sofa', 'basket'].forEach((k) => over(scene, k, (c, w, h) => { c.fillStyle = 'rgba(120,80,60,0.16)'; c.fillRect(0, 0, w, h); }));
  tex(scene, 'room_light', 64, 720, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, 'rgba(60,38,58,0.42)');
    g.addColorStop(0.5, 'rgba(60,38,58,0.12)');
    g.addColorStop(0.8, 'rgba(50,34,62,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 720);
  });
  // warm light falling into a room from a window, soft at the edges
  tex(scene, 'window_beam', 560, 440, (c) => {
    for (let i = 0; i < 14; i++) {
      const k = i * 5;
      const g = c.createLinearGradient(140, 0, 320, 440);
      g.addColorStop(0, 'rgba(255,222,150,0.05)');
      g.addColorStop(1, 'rgba(255,222,150,0)');
      c.fillStyle = g;
      c.beginPath();
      P(c, [40 + k, 0, 280 - k, 0, 560 - k * 1.6, 440, 130 + k * 1.6, 440]);
      c.fill();
    }
    // fade the top in, so the beam has no hard edge where it starts on the wall
    c.globalCompositeOperation = 'destination-in';
    const f = c.createLinearGradient(0, 0, 0, 440);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(0.3, 'rgba(0,0,0,1)');
    f.addColorStop(0.85, 'rgba(0,0,0,1)');
    f.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = f;
    c.fillRect(0, 0, 560, 440);
    c.globalCompositeOperation = 'source-over';
  });
}
