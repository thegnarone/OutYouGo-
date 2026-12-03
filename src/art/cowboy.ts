// Art for the imagination props and the cowboy world: the plain cardboard box the kids turn
// into a rocket, the rocket they imagine, the rocking horse in the living room, and a
// painted desert at golden hour.
import Phaser from 'phaser';
import { Ctx, Rng, paint, wash, glow, E, R, P, limb, dot, rgba, shade, mix, starPath, blobPath, tex } from './paint';

const WOOD = '#9a6a44';
const CARD = '#c9a26c';

function crayon(c: Ctx, col: string, w: number, pts: number[], close = false) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.globalAlpha = 0.85;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
  c.stroke();
  c.globalAlpha = 1;
}

export function makeCowboyArt(scene: Phaser.Scene) {
  // ---- an ordinary cardboard box with its flaps open and a rocket drawn on in crayon
  tex(scene, 'box_rocket', 200, 230, (c, r) => {
    // back flaps
    paint(c, r, shade(CARD, -0.12), () => P(c, [30, 92, 10, 30, 96, 56, 100, 92]), [10, 30, 90, 62], { dabs: 4 });
    paint(c, r, shade(CARD, -0.06), () => P(c, [170, 92, 192, 36, 110, 56, 100, 92]), [100, 36, 92, 56], { dabs: 4 });
    // inside of the box (dark)
    paint(c, r, '#6a4a32', () => P(c, [30, 92, 170, 92, 160, 108, 40, 108]), [30, 92, 140, 16], { dabs: 2, edge: 0 });
    // front face
    paint(c, r, CARD, () => P(c, [30, 100, 170, 100, 166, 226, 34, 226]), [30, 100, 140, 126], { dabs: 18 });
    // side face in shade
    paint(c, r, shade(CARD, -0.2), () => P(c, [170, 100, 192, 92, 188, 214, 166, 226]), [166, 92, 26, 134], { dabs: 5 });
    // front flap folded down, and a strip of packing tape
    paint(c, r, shade(CARD, 0.08), () => P(c, [30, 100, 170, 100, 176, 84, 24, 84]), [24, 84, 152, 16], { dabs: 4 });
    c.fillStyle = 'rgba(236,222,190,0.75)';
    c.fillRect(88, 84, 26, 40);
    // corrugation and dents
    c.strokeStyle = rgba('#8a6a48', 0.35);
    c.lineWidth = 1.5;
    for (let x = 44; x < 166; x += 9) {
      c.beginPath();
      c.moveTo(x, 104);
      c.lineTo(x - 1, 222);
      c.stroke();
    }
    // the crayon rocket the kids drew on the side
    crayon(c, '#c9564a', 5, [100, 118, 124, 150, 120, 196, 80, 196, 76, 150], true);
    crayon(c, '#c9564a', 4, [80, 182, 62, 204, 80, 196]);
    crayon(c, '#c9564a', 4, [120, 182, 138, 204, 120, 196]);
    crayon(c, '#3f78a8', 4, [100, 158, 108, 164, 108, 172, 100, 178, 92, 172, 92, 164], true);
    crayon(c, '#e8a23a', 5, [88, 200, 100, 220, 112, 200]);
    c.fillStyle = '#e8c23a';
    c.globalAlpha = 0.85;
    c.beginPath();
    starPath(c, 52, 126, 9, 4);
    c.fill();
    c.beginPath();
    starPath(c, 146, 134, 7, 3);
    c.fill();
    c.globalAlpha = 1;
    // a paper-towel tube "booster" taped to the side
    paint(c, r, '#d8c8a8', () => R(c, 176, 128, 14, 70, 4), [176, 128, 14, 70], { dabs: 2 });
    c.fillStyle = 'rgba(236,222,190,0.8)';
    c.fillRect(172, 150, 22, 8);
  });

  // ---- the rocket they imagine it into (seen in space)
  tex(scene, 'dream_rocket', 220, 300, (c, r) => {
    glow(c, 110, 170, 120, '#fff2c8', 0.25);
    paint(c, r, '#c9564a', () => { P(c, [50, 200, 10, 286, 58, 272]); P(c, [170, 200, 210, 286, 162, 272]); }, [10, 200, 200, 86], { dabs: 4 });
    paint(c, r, '#efe4d0', () => { c.moveTo(110, 8); c.quadraticCurveTo(178, 90, 170, 280); c.lineTo(50, 280); c.quadraticCurveTo(42, 90, 110, 8); c.closePath(); }, [42, 8, 136, 272], { dabs: 24 });
    paint(c, r, '#c9564a', () => { c.moveTo(110, 8); c.quadraticCurveTo(150, 44, 160, 82); c.lineTo(60, 82); c.quadraticCurveTo(70, 44, 110, 8); c.closePath(); }, [60, 8, 100, 74], { dabs: 6 });
    paint(c, r, '#8a6a52', () => E(c, 110, 150, 30, 30), [80, 120, 60, 60], { dabs: 2 });
    paint(c, r, '#7fb6d0', () => E(c, 110, 150, 22, 22), [88, 128, 44, 44], { dabs: 3, light: 0.4 });
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    E(c, 102, 142, 7, 5, -0.6);
    c.fill();
    paint(c, r, '#c9564a', () => R(c, 96, 210, 28, 70, 8), [96, 210, 28, 70], { dabs: 3 });
    // rivets and a painted stripe
    for (let y = 100; y < 270; y += 26) dot(c, '#b8a890', 58 + (y % 3), y, 2.2);
    limb(c, '#3f78a8', 52, 232, 168, 232, 7, 0);
  });

  // ---- a wooden rocking horse for the living room
  tex(scene, 'rocking_horse', 260, 230, (c, r) => {
    // rockers
    c.lineCap = 'round';
    c.strokeStyle = shade(WOOD, -0.25);
    c.lineWidth = 14;
    c.beginPath();
    c.arc(130, -160, 380, Math.PI * 0.36, Math.PI * 0.64);
    c.stroke();
    c.strokeStyle = WOOD;
    c.lineWidth = 9;
    c.stroke();
    // legs
    for (const [x1, x2] of [[78, 64], [104, 96], [160, 168], [184, 198]]) limb(c, shade(WOOD, x1 > 150 ? -0.05 : -0.18), x1, 120, x2, 208, 13, 0.3);
    // body
    paint(c, r, '#d9c3a0', () => { E(c, 132, 112, 70, 32); }, [62, 80, 140, 64], { dabs: 12 });
    // dapples
    for (let i = 0; i < 9; i++) dot(c, rgba('#a88a66', 0.5), r.range(80, 190), r.range(96, 132), r.range(4, 8));
    // neck and head
    paint(c, r, '#d9c3a0', () => { c.moveTo(178, 100); c.quadraticCurveTo(196, 50, 214, 34); c.lineTo(246, 52); c.quadraticCurveTo(250, 66, 236, 72); c.quadraticCurveTo(214, 76, 206, 110); c.closePath(); }, [178, 30, 72, 82], { dabs: 8 });
    dot(c, '#2c1f24', 222, 50, 3.2);
    dot(c, 'rgba(255,255,255,0.8)', 223, 49, 1);
    paint(c, r, '#c9b28c', () => P(c, [208, 34, 214, 16, 222, 34]), [208, 16, 14, 18], { dabs: 1 });
    // mane and tail (yarn)
    c.strokeStyle = '#7a4630';
    c.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = 212 - t * 30;
      const y = 36 + t * 64;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - 14, y + 4, x - 18, y + 16 + r.range(-4, 4));
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(64, 104);
      c.quadraticCurveTo(40, 110 + i * 4, 34 + r.range(-4, 4), 150 + i * 6);
      c.stroke();
    }
    // saddle and reins
    paint(c, r, '#a8483c', () => R(c, 108, 76, 52, 22, 8), [108, 76, 52, 22], { dabs: 3 });
    limb(c, '#5a3a2a', 236, 62, 170, 84, 2.5, 0);
    // a handle peg
    limb(c, '#5a3a2a', 196, 60, 182, 60, 6, 0.2);
  });

  // ---- cowboy world backdrop and props
  tex(scene, 'desert_sky', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#4a4f86', '#8a6a96', '#e0897a', '#f4b46e', '#f8d898'], 90);
    glow(c, 1030, 520, 640, '#ffc070', 0.6);
    glow(c, 1030, 520, 230, '#ffe2a0', 0.8);
    glow(c, 1030, 520, 70, '#fff6dc', 1);
    c.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const y = r.range(80, 420);
      const x = r.range(-100, 1200);
      c.strokeStyle = rgba(mix('#ffcf9a', '#b06a8a', r.next()), r.range(0.12, 0.3));
      c.lineWidth = r.range(8, 22);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 180, y - r.range(4, 20), x + r.range(260, 560), y - r.range(8, 30));
      c.stroke();
    }
  });
  const ridgeTex = (key: string, w: number, h: number, cols: [string, string, string], mesas: number, seed: number) =>
    tex(scene, key, w, h, (c, r) => {
      const rr = new Rng(seed);
      // flat-topped mesas with steep sides
      const tops: [number, number, number][] = [];
      for (let i = 0; i < mesas; i++) tops.push([rr.range(0, w), rr.range(h * 0.15, h * 0.55), rr.range(140, 380)]);
      const f = (x: number) => {
        let y = h * 0.78 + Math.sin(x / 90) * 6;
        for (const [mx, my, mw] of tops) {
          for (const ox of [-w, 0, w]) {
            const d = Math.abs(x - mx - ox);
            if (d < mw / 2) y = Math.min(y, my + Math.max(0, d - mw / 2 + 40) * 3 + Math.sin(x / 13) * 2);
          }
        }
        return y;
      };
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) c.lineTo(x, f(x));
      c.lineTo(w, h);
      c.closePath();
      c.fillStyle = cols[0];
      c.fill();
      c.save();
      c.clip();
      // sunlit faces on the right, strata bands, shadow on the left
      for (let i = 0; i < 260; i++) {
        const x = r.next() * w;
        const y0 = f(x);
        const y = y0 + r.next() * (h - y0);
        const slope = f(x + 8) - f(x - 8);
        c.strokeStyle = rgba(slope < 0 ? cols[2] : slope > 0 ? cols[1] : mix(cols[0], cols[2], 0.4), r.range(0.2, 0.5));
        c.lineWidth = r.range(4, 12);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + r.range(20, 70), y + r.range(-3, 3));
        c.stroke();
      }
      for (let y = 0; y < h; y += r.range(10, 22)) {
        c.strokeStyle = rgba(shade(cols[0], -0.25), 0.18);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= w; x += 40) c.lineTo(x, y + Math.sin(x / 70 + y) * 3);
        c.stroke();
      }
      c.restore();
    });
  ridgeTex('mesas', 1600, 420, ['#a8708a', '#e8a08a', '#7a5a86'], 5, 3);
  ridgeTex('buttes', 1600, 360, ['#b4644a', '#eea06a', '#7a3e3e'], 4, 11);
  tex(scene, 'sand', 512, 220, (c, r) => {
    wash(c, r, 0, 0, 512, 220, ['#d9a06a', '#c98a5a', '#a86e4a'], 30);
    for (let i = 0; i < 160; i++) {
      c.strokeStyle = rgba(r.next() < 0.5 ? '#f2c890' : '#8a5a3e', r.range(0.15, 0.35));
      c.lineWidth = r.range(2, 5);
      const x = r.next() * 512;
      const y = r.range(6, 220);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r.range(10, 40), y + r.range(-1, 1));
      c.stroke();
    }
    // a lit edge where the ground meets the sky
    c.fillStyle = 'rgba(255,214,150,0.5)';
    c.fillRect(0, 0, 512, 5);
  });
  tex(scene, 'dry_grass', 512, 120, (c, r) => {
    for (let i = 0; i < 140; i++) {
      const x = r.next() * 512;
      const h = r.range(20, 100);
      limb(c, r.next() < 0.5 ? '#8a6a3a' : '#5a4230', x, 120, x + r.range(-16, 16), 120 - h, r.range(2, 4), 0);
    }
  });
  tex(scene, 'cactus', 150, 280, (c, r) => {
    const G = '#5a8a5a';
    paint(c, r, G, () => R(c, 56, 20, 40, 260, 20), [56, 20, 40, 260], { dabs: 12 });
    paint(c, r, shade(G, -0.08), () => { R(c, 14, 110, 30, 90, 15); R(c, 14, 180, 60, 26, 13); }, [14, 110, 60, 96], { dabs: 5 });
    paint(c, r, shade(G, 0.06), () => { R(c, 110, 70, 30, 100, 15); R(c, 80, 150, 60, 26, 13); }, [80, 70, 60, 106], { dabs: 5 });
    c.strokeStyle = rgba('#2e4a36', 0.5);
    c.lineWidth = 2;
    for (const x of [66, 76, 86]) {
      c.beginPath();
      c.moveTo(x, 32);
      c.lineTo(x, 276);
      c.stroke();
    }
    // a pink flower on top
    paint(c, r, '#e88aa0', () => E(c, 76, 20, 12, 8), [64, 12, 24, 16], { dabs: 1 });
  });
  tex(scene, 'cactus_small', 90, 110, (c, r) => {
    paint(c, r, '#6a9a62', () => E(c, 45, 70, 34, 38), [11, 32, 68, 76], { dabs: 6 });
    paint(c, r, '#7aaa6a', () => E(c, 26, 40, 16, 18), [10, 22, 32, 36], { dabs: 2 });
    for (let i = 0; i < 14; i++) dot(c, 'rgba(250,240,210,0.7)', r.range(16, 74), r.range(40, 104), 1.4);
  });
  tex(scene, 'tumbleweed', 110, 100, (c, r) => {
    c.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const a = r.range(0, Math.PI * 2);
      const b = a + r.range(0.6, 2.2);
      const rad = r.range(16, 46);
      c.strokeStyle = rgba(r.next() < 0.5 ? '#a8804a' : '#6a4a2a', r.range(0.6, 0.95));
      c.lineWidth = r.range(1.2, 2.6);
      c.beginPath();
      c.arc(55 + r.range(-4, 4), 50 + r.range(-4, 4), rad, a, b);
      c.stroke();
    }
  });
  tex(scene, 'hay', 170, 110, (c, r) => {
    paint(c, r, '#d9b45a', () => R(c, 6, 8, 158, 100, 14), [6, 8, 158, 100], { dabs: 18 });
    for (let i = 0; i < 70; i++) {
      const x = r.range(10, 160);
      const y = r.range(12, 104);
      limb(c, r.next() < 0.5 ? '#f0d488' : '#a8823a', x, y, x + r.range(-14, 14), y + r.range(-4, 4), 1.4, 0);
    }
    for (const x of [50, 120]) limb(c, '#8a5a3a', x, 8, x, 108, 3, 0);
  });
  tex(scene, 'ranch_fence', 256, 130, (c, r) => {
    for (const x of [20, 148]) paint(c, r, '#7a5a40', () => R(c, x, 10, 16, 120, 3), [x, 10, 16, 120], { dabs: 3 });
    for (const y of [34, 76]) paint(c, r, '#93704e', () => R(c, 0, y, 256, 12, 3), [0, y, 256, 12], { dabs: 4 });
  });
  tex(scene, 'cabin', 460, 360, (c, r) => {
    // log walls
    for (let i = 0; i < 9; i++) {
      const y = 120 + i * 26;
      paint(c, r, i % 2 ? '#8a5a3a' : '#9a6a44', () => R(c, 20, y, 420, 28, 12), [20, y, 420, 28], { dabs: 8 });
    }
    // roof
    paint(c, r, '#6a4a3a', () => P(c, [0, 128, 230, 20, 460, 128, 440, 140, 230, 40, 20, 140]), [0, 20, 460, 120], { dabs: 14 });
    paint(c, r, '#7a5a44', () => P(c, [20, 140, 230, 40, 440, 140]), [20, 40, 420, 100], { dabs: 12 });
    // door and a warm window
    paint(c, r, '#5a3a2a', () => R(c, 90, 210, 74, 148, 4), [90, 210, 74, 148], { dabs: 4 });
    dot(c, '#d9b45a', 150, 286, 4);
    glow(c, 320, 240, 90, '#ffcf80', 0.5);
    paint(c, r, '#f2c070', () => R(c, 280, 200, 84, 72, 3), [280, 200, 84, 72], { dabs: 4, light: 0.4 });
    limb(c, '#5a3a2a', 322, 200, 322, 272, 4, 0);
    limb(c, '#5a3a2a', 280, 236, 364, 236, 4, 0);
    // horseshoe over the door
    c.strokeStyle = '#b8b0a0';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(127, 194, 10, Math.PI * 0.1, Math.PI * 0.9, true);
    c.stroke();
  });
  tex(scene, 'pony', 230, 200, (c, r) => {
    const coat = '#a8643e';
    for (const [x1, x2, sh] of [[66, 60, -0.2], [86, 88, -0.05], [150, 146, -0.2], [170, 174, -0.05]] as [number, number, number][]) {
      limb(c, shade(coat, sh), x1, 110, x2, 190, 13, 0.3);
      limb(c, '#3a2a22', x2, 184, x2 + 2, 194, 14, 0);
    }
    paint(c, r, coat, () => E(c, 118, 100, 70, 36), [48, 64, 140, 72], { dabs: 14 });
    paint(c, r, '#f2e6d6', () => { E(c, 90, 96, 22, 18); E(c, 150, 110, 18, 14); }, [68, 78, 100, 46], { dabs: 3, edge: 0 });
    paint(c, r, coat, () => { c.moveTo(166, 90); c.quadraticCurveTo(184, 40, 198, 26); c.lineTo(226, 46); c.quadraticCurveTo(228, 62, 214, 66); c.quadraticCurveTo(198, 70, 194, 104); c.closePath(); }, [166, 22, 62, 84], { dabs: 8 });
    paint(c, r, '#f2e6d6', () => P(c, [206, 30, 214, 28, 226, 50, 220, 58]), [206, 28, 20, 30], { dabs: 1, edge: 0 });
    dot(c, '#2c1f24', 206, 42, 3);
    dot(c, 'rgba(255,255,255,0.8)', 207, 41, 1);
    paint(c, r, shade(coat, -0.1), () => P(c, [194, 26, 198, 8, 204, 26]), [194, 8, 10, 18], { dabs: 1 });
    c.strokeStyle = '#4a2a1e';
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      c.beginPath();
      c.moveTo(196 - t * 26, 28 + t * 62);
      c.quadraticCurveTo(184 - t * 26, 34 + t * 62, 180 - t * 26, 46 + t * 62);
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(50, 92);
      c.quadraticCurveTo(30, 104 + i * 4, 30 + r.range(-4, 4), 150 + i * 5);
      c.stroke();
    }
    // saddle blanket
    paint(c, r, '#3f78a8', () => R(c, 98, 70, 50, 30, 5), [98, 70, 50, 30], { dabs: 3 });
    limb(c, '#e8c23a', 100, 92, 146, 92, 2, 0);
  });
  tex(scene, 'campfire', 180, 150, (c, r) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI;
      paint(c, r, '#8a8078', () => E(c, 90 - Math.cos(a) * 70, 132 - Math.sin(a) * 6, 14, 10), [60, 120, 60, 24], { dabs: 2 });
    }
    limb(c, '#6a4a32', 40, 128, 136, 100, 14, 0.3);
    limb(c, '#7a5a3a', 140, 128, 48, 104, 14, 0.3);
  });
  tex(scene, 'flame_big', 120, 160, (c, r) => {
    glow(c, 60, 110, 60, '#ffb050', 0.6);
    paint(c, r, '#f08a3a', () => { c.moveTo(60, 10); c.quadraticCurveTo(110, 90, 92, 140); c.quadraticCurveTo(60, 160, 28, 140); c.quadraticCurveTo(10, 90, 60, 10); c.closePath(); }, [10, 10, 100, 150], { dabs: 6, edge: 0 });
    paint(c, r, '#f8d070', () => { c.moveTo(60, 60); c.quadraticCurveTo(86, 110, 76, 140); c.quadraticCurveTo(60, 150, 44, 140); c.quadraticCurveTo(34, 110, 60, 60); c.closePath(); }, [34, 60, 52, 90], { dabs: 3, edge: 0 });
  });
  // ---- a ranch windmill: a timber tower, and a wheel of blades that turns on its own sprite
  tex(scene, 'mill_tower', 200, 420, (c, r) => {
    for (const [x0, x1] of [[40, 86], [160, 114]]) paint(c, r, '#6f4f3a', () => P(c, [x0, 418, x0 + 12, 418, x1 + 8, 60, x1, 60]), [Math.min(x0, x1), 60, 60, 360], { dabs: 8 });
    for (let i = 0; i < 4; i++) {
      const y = 110 + i * 82;
      const w = 20 + i * 22;
      limb(c, '#805c44', 100 - w, y, 100 + w, y, 7, 0.3);
      limb(c, '#5f4434', 100 - w, y, 100 + w + 14, y + 82, 4, 0.2);
    }
    paint(c, r, '#7a5a44', () => R(c, 78, 44, 44, 22, 5), [78, 44, 44, 22], { dabs: 3 });
    // tail vane
    paint(c, r, '#a8563e', () => P(c, [100, 50, 14, 30, 14, 76]), [14, 30, 86, 46], { dabs: 5 });
  });
  tex(scene, 'mill_wheel', 220, 220, (c, r) => {
    c.translate(110, 110);
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i / 12) * Math.PI * 2);
      paint(c, r, i % 2 ? '#c9c2b4' : '#b3ab9c', () => P(c, [-7, -22, 7, -22, 17, -100, -17, -100]), [-17, -100, 34, 80], { dabs: 3 });
      c.restore();
    }
    c.strokeStyle = '#6f675c';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, 62, 0, Math.PI * 2);
    c.stroke();
    paint(c, r, '#7a5a44', () => E(c, 0, 0, 16, 16), [-16, -16, 32, 32], { dabs: 2 });
  });
  // ---- a covered wagon to climb on: canvas bonnet over hoops, a plank box, spoked wheels
  tex(scene, 'wagon_west', 400, 290, (c, r) => {
    // bonnet
    paint(c, r, '#efe4cc', () => {
      c.moveTo(50, 170);
      c.bezierCurveTo(40, 40, 120, 14, 200, 14);
      c.bezierCurveTo(290, 14, 360, 44, 350, 170);
      c.closePath();
    }, [40, 14, 320, 160], { dabs: 26 });
    c.strokeStyle = 'rgba(150,128,96,0.55)';
    c.lineWidth = 3;
    for (const x of [100, 150, 200, 250, 300]) {
      c.beginPath();
      c.moveTo(x - (200 - x) * 0.25, 168);
      c.quadraticCurveTo(x - (200 - x) * 0.1, 40, x, 18);
      c.stroke();
    }
    // dark opening at the front
    paint(c, r, '#5a4032', () => E(c, 334, 108, 22, 58), [312, 50, 44, 116], { dabs: 4 });
    // box
    paint(c, r, '#8a5f40', () => R(c, 40, 160, 322, 62, 6), [40, 160, 322, 62], { dabs: 14 });
    for (const y of [180, 200]) limb(c, '#6d4a32', 44, y, 358, y, 2.5, 0);
    // tongue
    limb(c, '#6d4a32', 360, 214, 398, 236, 7, 0.3);
    // wheels
    for (const [x, q] of [[110, 52], [300, 44]]) {
      c.strokeStyle = '#5a3f2e';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(x, 288 - q - 4, q, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        c.beginPath();
        c.moveTo(x, 288 - q - 4);
        c.lineTo(x + Math.cos(a) * q, 288 - q - 4 + Math.sin(a) * q);
        c.stroke();
      }
      paint(c, r, '#7a5a44', () => E(c, x, 288 - q - 4, 9, 9), [x - 9, 288 - q - 13, 18, 18], { dabs: 2 });
    }
  });
  // ---- a water trough with a hand pump
  tex(scene, 'trough', 240, 150, (c, r) => {
    limb(c, '#5f6a70', 40, 20, 40, 96, 9, 0.3);
    limb(c, '#5f6a70', 40, 26, 78, 40, 7, 0.3);
    limb(c, '#48525a', 36, 14, 8, 40, 6, 0.3);
    paint(c, r, '#8a6244', () => P(c, [50, 84, 232, 84, 220, 146, 62, 146]), [50, 84, 182, 62], { dabs: 12 });
    paint(c, r, '#7fb2c4', () => P(c, [58, 86, 224, 86, 221, 98, 61, 98]), [58, 86, 166, 12], { dabs: 5 });
    for (const x of [96, 142, 188]) limb(c, '#6d4a32', x, 98, x - 2, 146, 2.5, 0);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.fillRect(84, 89, 50, 3);
  });
  tex(scene, 'boulder', 260, 150, (c, r) => {
    paint(c, r, '#b07a5a', () => blobPath(c, 130, 92, 122, 60, r, 0.12, 10), [8, 32, 244, 120], { dabs: 20 });
    paint(c, r, '#d9a07a', () => blobPath(c, 150, 64, 80, 26, r, 0.15, 8), [70, 38, 160, 52], { dabs: 6, edge: 0 });
  });
}
