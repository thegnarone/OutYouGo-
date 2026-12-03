// Scenery and props for the house, yard, space world and mini games.
import Phaser from 'phaser';
import { Ctx, Rng, paint, E, R, P, limb, dot, glow, rgba, shade, mix, starPath, blobPath, wash, tex } from './paint';

/** horizontally seamless mottled fill for tiling layers */
function tileWash(c: Ctx, r: Rng, W: number, y: number, h: number, base: string, n: number, spread = 0.14) {
  c.fillStyle = base;
  c.fillRect(0, y, W, h);
  c.save();
  c.beginPath();
  c.rect(0, y, W, h);
  c.clip();
  for (let i = 0; i < n; i++) {
    const x = r.next() * W;
    const py = y + r.next() * h;
    const rx = r.range(30, 110);
    const ry = r.range(14, 50);
    c.fillStyle = rgba(shade(base, r.range(-spread, spread)), r.range(0.08, 0.2));
    const seed = r.int(1, 99999);
    for (const ox of [-W, 0, W]) {
      c.beginPath();
      blobPath(c, x + ox, py, rx, ry, new Rng(seed), 0.3);
      c.fill();
    }
  }
  c.restore();
}

function woodGrain(c: Ctx, r: Rng, x: number, y: number, w: number, h: number, col: string, n = 6) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.strokeStyle = rgba(shade(col, -0.35), 0.25);
  c.lineWidth = 1.2;
  for (let i = 0; i < n; i++) {
    const yy = y + r.next() * h;
    c.beginPath();
    c.moveTo(x, yy);
    c.bezierCurveTo(x + w * 0.3, yy + r.range(-4, 4), x + w * 0.6, yy + r.range(-4, 4), x + w, yy + r.range(-3, 3));
    c.stroke();
  }
  c.restore();
}

const WOOD = '#b98a5e';
const WOOD_D = '#8f6a48';
const CREAM = '#fdf6e3';

function makeHouse(scene: Phaser.Scene) {
  tex(scene, 'house_wall', 512, 512, (c, r) => {
    tileWash(c, r, 512, 0, 512, '#f3e2c4', 26, 0.08);
    c.fillStyle = 'rgba(214,170,130,0.22)';
    for (let y = 40; y < 512; y += 86) for (let x = 32 + ((y / 86) % 2) * 43; x < 512; x += 86) {
      c.beginPath();
      E(c, x, y, 5, 8, 0.5);
      E(c, x + 7, y + 6, 4, 6, -0.6);
      c.fill();
    }
  });
  tex(scene, 'house_wall_low', 512, 150, (c, r) => {
    tileWash(c, r, 512, 0, 150, '#e6cfa8', 10, 0.08);
    c.fillStyle = rgba('#fdf6e3', 0.8);
    c.fillRect(0, 0, 512, 10);
    c.strokeStyle = rgba('#a98a66', 0.35);
    c.lineWidth = 2;
    for (let x = 0; x < 512; x += 64) {
      c.beginPath();
      c.moveTo(x, 12);
      c.lineTo(x, 150);
      c.stroke();
    }
    c.fillStyle = rgba('#a98a66', 0.3);
    c.fillRect(0, 138, 512, 12);
  });
  tex(scene, 'house_floor', 512, 200, (c, r) => {
    tileWash(c, r, 512, 0, 200, '#c79b6d', 14, 0.1);
    c.strokeStyle = rgba('#7a5638', 0.35);
    c.lineWidth = 2;
    for (let y = 0; y < 200; y += 34) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(512, y);
      c.stroke();
      const off = (y / 34) % 2 ? 128 : 0;
      for (let x = off; x < 512; x += 256) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y + 34);
        c.stroke();
      }
    }
    const g = c.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, 'rgba(90,60,40,0.22)');
    g.addColorStop(0.15, 'rgba(90,60,40,0)');
    g.addColorStop(1, 'rgba(60,40,30,0.25)');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 200);
  });
  for (const dusk of [false, true]) {
    tex(scene, dusk ? 'window_dusk' : 'window', 250, 240, (c, r) => {
      glow(c, 125, 120, 125, dusk ? '#d9a8c0' : '#fff0c0', 0.5);
      wash(c, r, 35, 30, 180, 170, dusk ? ['#6f6a9a', '#d98f8f', '#f2b78f'] : ['#bfe0e2', '#f9e6b8', '#cfe0a8'], 8);
      paint(c, r, dusk ? '#55705a' : '#9db08a', () => { blobPath(c, 80, 190, 70, 40, r); blobPath(c, 170, 196, 60, 34, r); }, [35, 150, 180, 50], { edge: 0 });
      c.strokeStyle = CREAM;
      c.lineWidth = 14;
      c.strokeRect(35, 30, 180, 170);
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(125, 30);
      c.lineTo(125, 200);
      c.moveTo(35, 115);
      c.lineTo(215, 115);
      c.stroke();
      c.strokeStyle = rgba('#8a6a48', 0.35);
      c.lineWidth = 2;
      c.strokeRect(27, 22, 196, 186);
      paint(c, r, CREAM, () => R(c, 18, 204, 214, 14, 4), [18, 204, 214, 14], { dabs: 1 });
      for (const s of [0, 1]) {
        const x0 = s ? 222 : 28;
        const d = s ? -1 : 1;
        paint(c, r, '#d98f8f', () => { c.moveTo(x0, 16); c.lineTo(x0 + d * 52, 16); c.quadraticCurveTo(x0 + d * 46, 110, x0 + d * 14, 150); c.lineTo(x0, 200); c.closePath(); }, [s ? 170 : 28, 16, 52, 184], { edge: 0.3 });
      }
      limb(c, WOOD_D, 14, 14, 236, 14, 6);
    });
  }
  tex(scene, 'door', 190, 320, (c, r) => {
    paint(c, r, CREAM, () => R(c, 6, 6, 178, 314, 6), [6, 6, 178, 314], { dabs: 3 });
    paint(c, r, '#5f9c9b', () => R(c, 22, 22, 146, 298, 4), [22, 22, 146, 298]);
    wash(c, r, 44, 44, 102, 110, ['#bfe0e2', '#f9e6b8', '#b9d09a'], 5);
    c.strokeStyle = CREAM;
    c.lineWidth = 6;
    c.strokeRect(44, 44, 102, 110);
    c.beginPath();
    c.moveTo(95, 44);
    c.lineTo(95, 154);
    c.stroke();
    c.strokeStyle = rgba('#2f5a59', 0.4);
    c.lineWidth = 2;
    c.strokeRect(44, 180, 102, 110);
    dot(c, '#e8c98a', 150, 180, 8);
    dot(c, 'rgba(255,255,255,0.5)', 148, 177, 3);
  });
  tex(scene, 'fridge', 170, 320, (c, r) => {
    paint(c, r, '#e9efe9', () => R(c, 8, 8, 154, 306, 14), [8, 8, 154, 306], { edge: 0.4, lw: 2 });
    c.strokeStyle = rgba('#7a8a86', 0.5);
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(8, 112);
    c.lineTo(162, 112);
    c.stroke();
    limb(c, '#b9c4c0', 28, 60, 28, 96, 6);
    limb(c, '#b9c4c0', 28, 130, 28, 190, 6);
  });
  tex(scene, 'stove', 200, 210, (c, r) => {
    paint(c, r, '#e9e4d8', () => R(c, 10, 60, 180, 148, 6), [10, 60, 180, 148], { edge: 0.4, lw: 2 });
    paint(c, r, '#5a5450', () => R(c, 6, 50, 188, 16, 4), [6, 50, 188, 16], { dabs: 2 });
    paint(c, r, '#4a4542', () => R(c, 34, 100, 132, 80, 8), [34, 100, 132, 80]);
    glow(c, 100, 142, 50, '#f2a65a', 0.5);
    limb(c, '#b9b4a8', 40, 88, 160, 88, 5);
    [40, 80, 120, 160].forEach((x) => dot(c, '#c9785a', x, 74, 5));
    // pan
    limb(c, '#3d3835', 150, 40, 196, 28, 7);
    paint(c, r, '#3d3835', () => R(c, 50, 34, 104, 16, 6), [50, 34, 104, 16], { dabs: 1 });
    paint(c, r, '#e2b46a', () => E(c, 102, 34, 40, 7), [62, 27, 80, 14], { dabs: 2 });
    // steam
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (const x of [86, 104, 120]) {
      c.beginPath();
      c.moveTo(x, 22);
      c.quadraticCurveTo(x - 7, 14, x, 8);
      c.quadraticCurveTo(x + 6, 3, x + 1, -2);
      c.stroke();
    }
  });
  tex(scene, 'table', 320, 150, (c, r) => {
    limb(c, WOOD_D, 40, 40, 34, 146, 12);
    limb(c, WOOD_D, 280, 40, 286, 146, 12);
    paint(c, r, WOOD, () => R(c, 8, 22, 304, 22, 8), [8, 22, 304, 22]);
    woodGrain(c, r, 8, 22, 304, 22, WOOD, 4);
    // plate of cookies
    paint(c, r, CREAM, () => E(c, 110, 22, 40, 7), [70, 15, 80, 14], { dabs: 1 });
    [[95, 16], [112, 13], [126, 17]].forEach(([x, y]) => paint(c, r, '#c9955a', () => E(c, x, y, 11, 6), [x - 11, y - 6, 22, 12], { dabs: 1 }));
    // vase
    paint(c, r, '#7fa3b8', () => { c.moveTo(214, 22); c.quadraticCurveTo(196, 4, 210, -14 + 20); c.lineTo(230, 6); c.quadraticCurveTo(244, 4, 226, 22); c.closePath(); }, [196, 0, 48, 24], { dabs: 2 });
  });
  tex(scene, 'vase_flowers', 90, 90, (c, r) => {
    [[20, 30, '#d98f8f'], [45, 14, '#f2c66d'], [68, 32, '#b9a4d8']].forEach(([x, y, col]: any) => {
      limb(c, '#7c9471', 45, 88, x, y, 3, 0.2);
      paint(c, r, col, () => { for (let i = 0; i < 5; i++) E(c, x + Math.cos(i * 1.257) * 8, y + Math.sin(i * 1.257) * 8, 6, 6); }, [x - 14, y - 14, 28, 28], { dabs: 2 });
      dot(c, '#f6e7b8', x, y, 4.5);
    });
  });
  tex(scene, 'shelf', 300, 230, (c, r) => {
    paint(c, r, shade(WOOD, 0.2), () => R(c, 10, 6, 280, 220, 6), [10, 6, 280, 220], { dabs: 6, edge: 0.2 });
    for (const y of [6, 108, 214]) {
      paint(c, r, WOOD, () => R(c, 2, y, 296, 14, 4), [2, y, 296, 14], { dabs: 2 });
      woodGrain(c, r, 2, y, 296, 14, WOOD, 2);
    }
    paint(c, r, WOOD, () => { R(c, 2, 6, 14, 222, 3); R(c, 284, 6, 14, 222, 3); }, [2, 6, 296, 222], { dabs: 3 });
  });
  tex(scene, 'jar', 50, 64, (c, r) => {
    c.fillStyle = 'rgba(220,238,236,0.55)';
    c.beginPath();
    R(c, 5, 12, 40, 50, 9);
    c.fill();
    c.strokeStyle = 'rgba(120,150,150,0.7)';
    c.lineWidth = 2;
    c.stroke();
    paint(c, r, '#c9a36b', () => R(c, 9, 3, 32, 11, 3), [9, 3, 32, 11], { dabs: 1 });
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(12, 22);
    c.lineTo(12, 48);
    c.stroke();
  });
  tex(scene, 'chest', 190, 140, (c, r) => {
    paint(c, r, WOOD_D, () => R(c, 10, 60, 170, 76, 6), [10, 60, 170, 76]);
    woodGrain(c, r, 10, 60, 170, 76, WOOD_D, 6);
    paint(c, r, WOOD, () => { c.moveTo(6, 64); c.quadraticCurveTo(10, 8, 95, 8); c.quadraticCurveTo(180, 8, 184, 64); c.closePath(); }, [6, 8, 178, 56]);
    for (const x of [36, 144]) paint(c, r, '#d9b46a', () => R(c, x, 10, 12, 126, 3), [x, 10, 12, 126], { dabs: 2 });
    paint(c, r, '#e8c98a', () => R(c, 82, 54, 26, 28, 5), [82, 54, 26, 28], { dabs: 1 });
    dot(c, '#6b5544', 95, 66, 4);
    glow(c, 95, 60, 60, '#f6e08a', 0.25);
  });
  tex(scene, 'bookstand', 170, 150, (c, r) => {
    limb(c, WOOD_D, 85, 70, 85, 140, 12);
    paint(c, r, WOOD_D, () => R(c, 45, 134, 80, 12, 5), [45, 134, 80, 12], { dabs: 1 });
    paint(c, r, WOOD, () => R(c, 14, 62, 142, 14, 5), [14, 62, 142, 14], { dabs: 2 });
    paint(c, r, '#d98f8f', () => P(c, [18, 62, 26, 18, 85, 26, 144, 18, 152, 62]), [18, 18, 134, 44]);
    paint(c, r, CREAM, () => P(c, [26, 58, 32, 22, 85, 30, 85, 58]), [26, 22, 59, 36], { dabs: 2 });
    paint(c, r, CREAM, () => P(c, [85, 58, 85, 30, 138, 22, 144, 58]), [85, 22, 59, 36], { dabs: 2 });
    [[48, 40, '#a99cc5'], [66, 46, '#e2b46a'], [108, 38, '#8fa58a'], [124, 46, '#7fa3b8']].forEach(([x, y, col]: any) => dot(c, col, x, y, 7));
    c.fillStyle = '#f2c94c';
    c.beginPath();
    starPath(c, 108, 38, 5, 2.2);
    c.fill();
  });
  tex(scene, 'basket', 170, 130, (c, r) => {
    // socks peeking out
    paint(c, r, '#d98f8f', () => R(c, 40, 14, 22, 50, 9), [40, 14, 22, 50], { dabs: 2 });
    paint(c, r, '#7fa3b8', () => R(c, 96, 6, 22, 56, 9), [96, 6, 22, 56], { dabs: 2 });
    paint(c, r, '#f2c66d', () => R(c, 68, 22, 24, 40, 9), [68, 22, 24, 40], { dabs: 2 });
    paint(c, r, '#d9b98a', () => P(c, [14, 46, 156, 46, 142, 126, 28, 126]), [14, 46, 142, 80]);
    c.strokeStyle = rgba('#8a6a48', 0.4);
    c.lineWidth = 2;
    for (let y = 60; y < 126; y += 14) {
      c.beginPath();
      c.moveTo(18, y);
      c.lineTo(152, y);
      c.stroke();
    }
    for (let x = 30; x < 150; x += 16) {
      c.beginPath();
      c.moveTo(x, 48);
      c.lineTo(x + (x - 85) * -0.08, 126);
      c.stroke();
    }
    paint(c, r, '#c9a36b', () => R(c, 8, 40, 154, 14, 7), [8, 40, 154, 14], { dabs: 2 });
  });
  tex(scene, 'rug', 420, 34, (c, r) => {
    paint(c, r, '#c9785a', () => E(c, 210, 17, 205, 14), [5, 3, 410, 28], { edge: 0.3 });
    c.strokeStyle = rgba('#f6e7b8', 0.7);
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(210, 17, 170, 9, 0, 0, 6.3);
    c.stroke();
  });
  tex(scene, 'sofa', 380, 200, (c, r) => {
    paint(c, r, '#8fa58a', () => R(c, 20, 20, 340, 130, 30), [20, 20, 340, 130]);
    paint(c, r, shade('#8fa58a', 0.1), () => { R(c, 44, 96, 144, 62, 16); R(c, 192, 96, 144, 62, 16); }, [44, 96, 292, 62], { dabs: 6 });
    paint(c, r, shade('#8fa58a', -0.08), () => { R(c, 6, 70, 50, 110, 20); R(c, 324, 70, 50, 110, 20); }, [6, 70, 368, 110], { dabs: 6 });
    limb(c, WOOD_D, 40, 180, 40, 196, 10);
    limb(c, WOOD_D, 340, 180, 340, 196, 10);
    paint(c, r, '#e2b46a', () => R(c, 70, 60, 66, 54, 14), [70, 60, 66, 54], { dabs: 2 });
    paint(c, r, '#d98f8f', () => R(c, 250, 64, 60, 50, 14), [250, 64, 60, 50], { dabs: 2 });
  });
  tex(scene, 'lamp', 120, 300, (c, r) => {
    glow(c, 60, 70, 60, '#fff0c0', 0.7);
    limb(c, WOOD_D, 60, 90, 60, 286, 6);
    paint(c, r, WOOD_D, () => E(c, 60, 288, 30, 8), [30, 280, 60, 16], { dabs: 1 });
    paint(c, r, '#f6e7b8', () => P(c, [36, 30, 84, 30, 100, 96, 20, 96]), [20, 30, 80, 66], { edge: 0.3 });
  });
  tex(scene, 'plant', 120, 190, (c, r) => {
    for (let i = 0; i < 7; i++) {
      const a = -1.5 + (i - 3) * 0.33;
      const ex = 60 + Math.cos(a) * 70;
      const ey = 120 + Math.sin(a) * 100;
      limb(c, '#7c9471', 60, 126, ex, ey, 3, 0.2);
      paint(c, r, i % 2 ? '#9db08a' : '#7c9471', () => E(c, ex, ey, 20, 10, a), [ex - 20, ey - 20, 40, 40], { dabs: 2 });
    }
    paint(c, r, '#c9785a', () => P(c, [30, 124, 90, 124, 82, 186, 38, 186]), [30, 124, 60, 62]);
  });
  tex(scene, 'frame', 130, 110, (c, r) => {
    paint(c, r, WOOD, () => R(c, 4, 4, 122, 102, 4), [4, 4, 122, 102], { dabs: 3 });
    wash(c, r, 16, 16, 98, 78, ['#cfe3e2', '#f9e6b8'], 4);
    paint(c, r, '#9db08a', () => blobPath(c, 65, 96, 60, 22, r), [16, 70, 98, 24], { edge: 0 });
    dot(c, '#f2c66d', 92, 38, 10);
  });
  tex(scene, 'art_paper', 60, 74, (c, r) => {
    paint(c, r, CREAM, () => R(c, 3, 3, 54, 68, 2), [3, 3, 54, 68], { dabs: 1 });
  });
}

function makeYard(scene: Phaser.Scene) {
  tex(scene, 'sky_day', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#a9cdd3', '#cfe0d4', '#f6e3b8', '#f8cfa0'], 60);
    glow(c, 980, 420, 420, '#fff2c0', 0.75);
    glow(c, 980, 420, 120, '#fffbe6', 0.9);
  });
  tex(scene, 'sky_dusk', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#4f4c7a', '#8a6f9a', '#d98f8f', '#f2b78f'], 60);
    glow(c, 300, 560, 380, '#f9c98a', 0.7);
    const rr = new Rng(9);
    for (let i = 0; i < 60; i++) dot(c, `rgba(255,250,230,${rr.range(0.3, 0.9)})`, rr.next() * 1280, rr.next() * 330, rr.range(0.8, 2));
  });
  tex(scene, 'cloud', 340, 140, (c, r) => {
    c.fillStyle = 'rgba(255,250,240,0.75)';
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      blobPath(c, 60 + i * 36, 80 - Math.sin(i * 0.9) * 22, 54, 34, r, 0.2);
      c.fill();
    }
  });
  tex(scene, 'hills', 1600, 380, (c, r) => {
    const layer = (col: string, base: number, amp: number, k: number, ph: number) => {
      paint(c, r, col, () => {
        c.moveTo(0, 380);
        for (let x = 0; x <= 1600; x += 20) c.lineTo(x, base - Math.sin((x / 1600) * Math.PI * 2 * k + ph) * amp - Math.sin((x / 1600) * Math.PI * 2 * (k + 2) + ph * 2) * amp * 0.3);
        c.lineTo(1600, 380);
        c.closePath();
      }, [0, base - amp * 1.4, 1600, 380 - base + amp * 1.4], { edge: 0.12, dabs: 26 });
    };
    layer('#b7cbbd', 150, 60, 2, 0.5);
    layer('#a3bda4', 220, 46, 3, 2);
  });
  tex(scene, 'trees_far', 1600, 440, (c, r) => {
    for (let i = 0; i < 13; i++) {
      const x = (i / 13) * 1600 + r.range(-30, 30);
      const h = r.range(190, 330);
      const col = r.pick(['#8fae8a', '#9db893', '#84a585', '#a8bd8c']);
      const seed = r.int(1, 9999);
      for (const ox of [-1600, 0, 1600]) {
        const rr = new Rng(seed);
        limb(c, '#9a8068', x + ox, 440, x + ox, 440 - h * 0.55, 12, 0.15);
        paint(c, rr, col, () => { blobPath(c, x + ox, 440 - h * 0.72, h * 0.34, h * 0.3, new Rng(seed), 0.2); blobPath(c, x + ox - h * 0.2, 440 - h * 0.55, h * 0.22, h * 0.2, new Rng(seed + 1), 0.2); blobPath(c, x + ox + h * 0.2, 440 - h * 0.52, h * 0.24, h * 0.2, new Rng(seed + 2), 0.2); }, [x + ox - h * 0.45, 440 - h, h * 0.9, h * 0.7], { edge: 0.15 });
      }
    }
  });
  tex(scene, 'fence', 256, 190, (c, r) => {
    c.fillStyle = '#eadcc0';
    c.fillRect(0, 60, 256, 14);
    c.fillRect(0, 130, 256, 14);
    for (let x = 0; x < 256; x += 32) {
      paint(c, r, '#f4ead6', () => P(c, [x + 4, 190, x + 4, 30, x + 16, 14, x + 28, 30, x + 28, 190]), [x + 4, 14, 24, 176], { dabs: 2, edge: 0.3 });
    }
  });
  tex(scene, 'grass', 512, 330, (c, r) => {
    tileWash(c, r, 512, 26, 304, '#93ab78', 30, 0.12);
    const g = c.createLinearGradient(0, 26, 0, 330);
    g.addColorStop(0, 'rgba(255,240,180,0.25)');
    g.addColorStop(0.3, 'rgba(255,240,180,0)');
    g.addColorStop(1, 'rgba(60,80,50,0.35)');
    c.fillStyle = g;
    c.fillRect(0, 26, 512, 304);
    for (let i = 0; i < 150; i++) {
      const x = r.next() * 512;
      const h = r.range(8, 26);
      const col = r.pick(['#93ab78', '#a6bb82', '#85a070', '#b3c48a']);
      for (const ox of [-512, 0, 512]) limb(c, col, x + ox, 30, x + ox + r.range(-5, 5), 30 - h, r.range(2.5, 4.5), 0.12);
    }
    for (let i = 0; i < 60; i++) {
      const x = r.next() * 512;
      const y = r.range(40, 320);
      limb(c, rgba('#6f8a5e', 0.5) as any, x, y, x + r.range(-4, 4), y - r.range(5, 12), 2, 0);
    }
  });
  tex(scene, 'house_back', 620, 700, (c, r) => {
    // siding
    paint(c, r, '#e9dcc0', () => R(c, 0, 110, 600, 590, 0), [0, 110, 600, 590], { dabs: 40, edge: 0 });
    c.strokeStyle = rgba('#a98a66', 0.3);
    c.lineWidth = 2;
    for (let y = 140; y < 700; y += 30) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(600, y);
      c.stroke();
    }
    // roof
    paint(c, r, '#b5694f', () => P(c, [0, 20, 560, 20, 620, 130, 0, 130]), [0, 20, 620, 110], { dabs: 20 });
    c.strokeStyle = rgba('#7a3f2c', 0.35);
    for (let y = 44; y < 130; y += 22) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(572 + (y - 20) * 0.5, y);
      c.stroke();
    }
    paint(c, r, CREAM, () => R(c, 0, 126, 612, 14, 3), [0, 126, 612, 14], { dabs: 3 });
    // corner trim
    paint(c, r, CREAM, () => R(c, 584, 140, 18, 560, 2), [584, 140, 18, 560], { dabs: 3 });
    // window
    glow(c, 440, 400, 150, '#fff0c0', 0.5);
    wash(c, r, 370, 320, 140, 150, ['#f9e6b8', '#f2cf90'], 6);
    c.strokeStyle = CREAM;
    c.lineWidth = 12;
    c.strokeRect(370, 320, 140, 150);
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(440, 320);
    c.lineTo(440, 470);
    c.moveTo(370, 395);
    c.lineTo(510, 395);
    c.stroke();
    paint(c, r, '#c9785a', () => R(c, 356, 474, 168, 30, 4), [356, 474, 168, 30], { dabs: 3 });
    for (let i = 0; i < 7; i++) {
      const x = 372 + i * 22;
      paint(c, r, i % 2 ? '#d98f8f' : '#f2c66d', () => E(c, x, 466, 9, 9), [x - 9, 457, 18, 18], { dabs: 1 });
      limb(c, '#7c9471', x, 474, x, 480, 2, 0);
    }
    // porch light
    glow(c, 300, 330, 60, '#fff0c0', 0.8);
    paint(c, r, '#6b5544', () => R(c, 292, 316, 16, 24, 4), [292, 316, 16, 24], { dabs: 1 });
    // steps
    paint(c, r, '#cdbfa6', () => R(c, 60, 668, 260, 32, 4), [60, 668, 260, 32], { dabs: 4 });
  });
  tex(scene, 'dogbed', 190, 70, (c, r) => {
    paint(c, r, '#a88a78', () => R(c, 6, 20, 178, 46, 22), [6, 20, 178, 46]);
    paint(c, r, '#e2cdb4', () => E(c, 95, 40, 70, 16), [25, 24, 140, 32], { dabs: 4 });
  });
  tex(scene, 'tree', 520, 660, (c, r) => {
    const bark = '#9a7a60';
    paint(c, r, bark, () => { c.moveTo(214, 660); c.quadraticCurveTo(250, 420, 232, 280); c.lineTo(292, 280); c.quadraticCurveTo(282, 430, 322, 660); c.closePath(); }, [214, 280, 108, 380], { dabs: 14 });
    limb(c, bark, 262, 330, 440, 268, 26, 0.2);
    limb(c, bark, 250, 320, 120, 250, 22, 0.2);
    c.strokeStyle = rgba('#5a4636', 0.3);
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(232 + i * 9, 640 - r.next() * 60);
      c.quadraticCurveTo(240 + i * 7, 480, 240 + i * 6, 340 + r.next() * 40);
      c.stroke();
    }
    const greens = ['#8fae7a', '#9db88a', '#7c9c70', '#a9be86'];
    const blobs = [[260, 150, 190, 130], [130, 210, 120, 96], [400, 200, 116, 100], [260, 250, 180, 80], [190, 110, 110, 86], [340, 110, 120, 90]];
    blobs.forEach(([x, y, rx, ry], i) => paint(c, r, greens[i % 4], () => blobPath(c, x, y, rx, ry, r, 0.14, 12), [x - rx, y - ry, rx * 2, ry * 2], { edge: 0.15, dabs: 18 }));
    for (let i = 0; i < 50; i++) dot(c, rgba('#fff5c8', 0.22), r.range(80, 440), r.range(40, 300), r.range(4, 12));
  });
  tex(scene, 'tire', 110, 270, (c, r) => {
    limb(c, '#c9b48a', 55, 0, 55, 176, 5, 0.3);
    c.strokeStyle = rgba('#1e1b1b', 0.35);
    c.lineWidth = 26;
    c.beginPath();
    c.arc(55, 218, 36, 0, 6.3);
    c.stroke();
    c.strokeStyle = '#4a4542';
    c.lineWidth = 22;
    c.beginPath();
    c.arc(55, 218, 36, 0, 6.3);
    c.stroke();
    c.strokeStyle = 'rgba(160,160,170,0.35)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(55, 218, 42, 3.6, 5.2);
    c.stroke();
  });
  tex(scene, 'sandbox', 380, 100, (c, r) => {
    paint(c, r, '#ecd9a8', () => { c.moveTo(20, 60); c.quadraticCurveTo(190, 0, 360, 60); c.closePath(); R(c, 16, 54, 348, 30, 4); }, [16, 20, 348, 64], { dabs: 14, edge: 0 });
    paint(c, r, WOOD, () => R(c, 4, 56, 372, 40, 6), [4, 56, 372, 40], { dabs: 5 });
    woodGrain(c, r, 4, 56, 372, 40, WOOD, 5);
    // bucket + spade
    paint(c, r, '#d98f8f', () => P(c, [286, 20, 326, 20, 320, 56, 292, 56]), [286, 20, 40, 36], { dabs: 2 });
    limb(c, '#7fa3b8', 80, 26, 96, 54, 5);
    paint(c, r, '#7fa3b8', () => E(c, 76, 20, 9, 12, -0.5), [66, 8, 20, 24], { dabs: 1 });
  });
  tex(scene, 'sprinkler', 80, 60, (c, r) => {
    paint(c, r, '#5f9c9b', () => { R(c, 10, 40, 60, 14, 6); R(c, 32, 16, 16, 30, 4); E(c, 40, 14, 14, 8); }, [10, 6, 60, 50], { dabs: 3 });
  });
  tex(scene, 'rainbow', 620, 320, (c) => {
    const cols = ['#e3a0a0', '#f2c0a0', '#f6e6a8', '#b8d2a8', '#a8c8dc', '#c0b4e0'];
    cols.forEach((col, i) => {
      c.strokeStyle = rgba(col, 0.6);
      c.lineWidth = 17;
      c.beginPath();
      c.arc(310, 320, 290 - i * 16, Math.PI, 0);
      c.stroke();
    });
    const g = c.createLinearGradient(0, 200, 0, 320);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = g;
    c.fillRect(0, 200, 620, 120);
  });
  tex(scene, 'puddle', 300, 40, (c, r) => {
    paint(c, r, '#a9c8d2', () => blobPath(c, 150, 20, 142, 15, r, 0.12, 12), [8, 4, 284, 32], { edge: 0.25, dabs: 6 });
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(70, 15);
    c.lineTo(130, 13);
    c.moveTo(170, 26);
    c.lineTo(214, 25);
    c.stroke();
  });
  // a bigger puddle that mirrors the evening sky, and the garden hose that fills it
  tex(scene, 'pond', 520, 56, (c) => {
    const shape = (grow: number) => {
      c.beginPath();
      c.ellipse(262, 29, 250 + grow, 21 + grow * 0.5, 0, 0, Math.PI * 2);
      c.ellipse(120, 26, 110 + grow, 17 + grow * 0.5, 0.05, 0, Math.PI * 2);
      c.ellipse(410, 31, 96 + grow, 18 + grow * 0.5, -0.04, 0, Math.PI * 2);
    };
    // wet earth round the edge
    c.fillStyle = 'rgba(52,62,40,0.75)';
    shape(6);
    c.fill();
    const g = c.createLinearGradient(0, 6, 0, 52);
    g.addColorStop(0, '#f1c9a0');
    g.addColorStop(0.3, '#9fc4d8');
    g.addColorStop(0.75, '#4f86a6');
    g.addColorStop(1, '#2f5d78');
    c.fillStyle = g;
    shape(0);
    c.fill();
    c.save();
    shape(0);
    c.clip();
    // tree reflections and glints
    c.fillStyle = 'rgba(40,84,60,0.28)';
    for (const [x, w] of [[80, 70], [230, 110], [400, 80]]) {
      c.beginPath();
      c.ellipse(x, 40, w, 12, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineCap = 'round';
    c.lineWidth = 2.4;
    for (const [x, y, w] of [[90, 18, 70], [210, 26, 46], [300, 16, 90], [420, 30, 50], [160, 38, 40], [356, 40, 60]]) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y - 1);
      c.stroke();
    }
    c.restore();
  });
  tex(scene, 'hose', 300, 150, (c) => {
    const path = () => {
      c.beginPath();
      c.moveTo(6, 8);
      c.bezierCurveTo(70, 0, 40, 86, 110, 92);
      c.bezierCurveTo(170, 98, 150, 40, 200, 58);
      c.bezierCurveTo(240, 72, 224, 122, 268, 128);
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(20,30,20,0.35)';
    c.lineWidth = 13;
    c.save();
    c.translate(2, 4);
    path();
    c.stroke();
    c.restore();
    c.strokeStyle = '#2f6b3a';
    c.lineWidth = 10;
    path();
    c.stroke();
    c.strokeStyle = '#4f9a55';
    c.lineWidth = 6;
    path();
    c.stroke();
    c.strokeStyle = 'rgba(210,240,190,0.7)';
    c.lineWidth = 1.8;
    c.save();
    c.translate(-1, -2);
    path();
    c.stroke();
    c.restore();
    // brass end
    c.save();
    c.translate(268, 128);
    c.rotate(0.14);
    c.fillStyle = '#b8872e';
    c.fillRect(-4, -7, 22, 14);
    c.fillStyle = '#e9c66a';
    c.fillRect(-4, -7, 22, 5);
    c.fillStyle = '#7a5a1e';
    c.fillRect(14, -8, 6, 16);
    c.restore();
  });
  const flowerCols = ['#d98f8f', '#f2c66d', '#b9a4d8', '#f4ead6', '#e8973f'];
  flowerCols.forEach((col, i) => {
    tex(scene, `flower_${i}`, 60, 100, (c, r) => {
      limb(c, '#7c9471', 30, 98, 30 + (i % 2 ? 4 : -4), 30, 3.5, 0.2);
      paint(c, r, '#8fae7a', () => { E(c, 20, 70, 12, 5, 0.6); E(c, 42, 60, 12, 5, -0.6); }, [8, 54, 46, 22], { dabs: 1 });
      const x = 30 + (i % 2 ? 4 : -4);
      paint(c, r, col, () => { for (let k = 0; k < 6; k++) E(c, x + Math.cos(k * 1.047) * 11, 26 + Math.sin(k * 1.047) * 11, 8.5, 8.5); }, [x - 20, 6, 40, 40], { dabs: 3, edge: 0.3 });
      dot(c, i === 1 ? '#c9785a' : '#f6e08a', x, 26, 6.5);
    });
  });
  tex(scene, 'bush', 280, 180, (c, r) => {
    const cols = ['#7c9c70', '#8fae7a', '#9db88a'];
    [[80, 120, 76, 60], [200, 124, 74, 56], [140, 86, 90, 70]].forEach(([x, y, rx, ry], i) => paint(c, r, cols[i], () => blobPath(c, x, y, rx, ry, r, 0.14, 11), [x - rx, y - ry, rx * 2, ry * 2], { edge: 0.2, dabs: 10 }));
    for (let i = 0; i < 8; i++) dot(c, '#d98f8f', r.range(40, 240), r.range(50, 150), 4);
  });
  tex(scene, 'gate', 220, 260, (c, r) => {
    for (const x of [16, 204]) paint(c, r, '#e4d5b8', () => R(c, x - 12, 30, 24, 230, 4), [x - 12, 30, 24, 230], { dabs: 3 });
    for (let i = 0; i < 6; i++) {
      const x = 38 + i * 29;
      const top = 70 - Math.sin((i / 5) * Math.PI) * 30;
      paint(c, r, '#f4ead6', () => P(c, [x, 256, x, top + 14, x + 11, top, x + 22, top + 14, x + 22, 256]), [x, top, 22, 256 - top], { dabs: 2, edge: 0.3 });
    }
    limb(c, '#e4d5b8', 30, 120, 190, 120, 10, 0.2);
    limb(c, '#e4d5b8', 30, 210, 190, 210, 10, 0.2);
  });
  tex(scene, 'wagon', 230, 120, (c, r) => {
    limb(c, '#4a4542', 196, 70, 226, 30, 5);
    paint(c, r, '#c9553d', () => R(c, 16, 40, 184, 44, 8), [16, 40, 184, 44], { dabs: 6 });
    c.strokeStyle = rgba('#fdf6e3', 0.7);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(30, 62);
    c.lineTo(186, 62);
    c.stroke();
    for (const x of [56, 160]) {
      dot(c, '#3d3835', x, 96, 20);
      dot(c, '#e9e4d8', x, 96, 9);
    }
  });
  // a tennis-size ball and a Frisbee, both sized against the dog's mouth
  tex(scene, 'ball', 20, 20, (c) => {
    const g = c.createRadialGradient(12, 7, 1, 10, 10, 9);
    g.addColorStop(0, '#f4ff8a');
    g.addColorStop(0.6, '#c9dc3c');
    g.addColorStop(1, '#7f9422');
    c.fillStyle = g;
    c.beginPath();
    c.arc(10, 10, 8.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(60,70,20,0.7)';
    c.lineWidth = 1;
    c.stroke();
    c.strokeStyle = '#f6f6ea';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(1, 10, 8, -0.8, 0.8);
    c.stroke();
    c.beginPath();
    c.arc(19, 10, 8, Math.PI - 0.8, Math.PI + 0.8);
    c.stroke();
  });
  tex(scene, 'frisbee', 34, 12, (c) => {
    const g = c.createLinearGradient(0, 1, 0, 11);
    g.addColorStop(0, '#ff8a4a');
    g.addColorStop(0.5, '#e8502a');
    g.addColorStop(1, '#a8301c');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(17, 6, 16, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(90,24,14,0.8)';
    c.lineWidth = 1;
    c.stroke();
    c.strokeStyle = 'rgba(255,226,190,0.9)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(17, 5, 10, 2.4, 0, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    c.fillStyle = 'rgba(255,240,220,0.5)';
    c.beginPath();
    c.ellipse(17, 5.5, 4, 1.3, 0, 0, Math.PI * 2);
    c.fill();
  });
  tex(scene, 'flatrock', 120, 64, (c, r) => {
    paint(c, r, '#a8a39a', () => blobPath(c, 60, 36, 54, 24, new Rng(4), 0.12, 9), [6, 10, 108, 52], { edge: 0.4, dabs: 6 });
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.beginPath();
    E(c, 46, 26, 22, 7, -0.1);
    c.fill();
  });
  tex(scene, 'mound', 110, 44, (c, r) => {
    paint(c, r, '#a8845e', () => { c.moveTo(6, 42); c.quadraticCurveTo(55, -14, 104, 42); c.closePath(); }, [6, 6, 98, 36], { dabs: 6, edge: 0.3 });
    c.strokeStyle = rgba('#5a4636', 0.5);
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(46, 20);
    c.lineTo(64, 34);
    c.moveTo(64, 20);
    c.lineTo(46, 34);
    c.stroke();
  });
  tex(scene, 'pinwheel', 70, 150, (c, r) => {
    limb(c, CREAM, 35, 40, 35, 148, 4);
    ['#d98f8f', '#f2c66d', '#7fa3b8', '#9db08a'].forEach((col, i) => {
      c.save();
      c.translate(35, 36);
      c.rotate((i * Math.PI) / 2);
      paint(c, r, col, () => P(c, [0, 0, 30, -6, 16, -24]), [0, -24, 30, 24], { dabs: 1 });
      c.restore();
    });
    dot(c, '#6b5544', 35, 36, 4);
  });
  tex(scene, 'moonflag', 90, 160, (c, r) => {
    limb(c, CREAM, 14, 10, 14, 158, 4);
    paint(c, r, '#a99cc5', () => P(c, [16, 12, 84, 22, 16, 60]), [16, 12, 68, 48], { dabs: 3 });
    c.fillStyle = '#f6e08a';
    c.beginPath();
    starPath(c, 36, 32, 10, 4.5);
    c.fill();
  });
  tex(scene, 'cookie', 28, 28, (c, r) => {
    paint(c, r, '#c9955a', () => E(c, 14, 14, 12, 12), [2, 2, 24, 24], { dabs: 2 });
    [[9, 10], [17, 9], [13, 18]].forEach(([x, y]) => dot(c, '#5a4636', x, y, 2));
  });
}

function makeParticles(scene: Phaser.Scene) {
  tex(scene, 'p_spark', 32, 32, (c) => {
    glow(c, 16, 16, 16, '#fff6c8', 1);
    dot(c, 'rgba(255,255,240,0.9)', 16, 16, 4);
  });
  tex(scene, 'p_dust', 48, 48, (c) => glow(c, 24, 24, 24, '#f6ecd9', 0.8));
  tex(scene, 'p_leaf', 20, 14, (c, r) => paint(c, r, '#a6bb82', () => { c.moveTo(1, 7); c.quadraticCurveTo(10, -4, 19, 7); c.quadraticCurveTo(10, 16, 1, 7); c.closePath(); }, [1, 0, 18, 14], { dabs: 1 }));
  tex(scene, 'p_drop', 12, 12, (c) => { dot(c, 'rgba(180,215,230,0.9)', 6, 6, 5); dot(c, 'rgba(255,255,255,0.9)', 4.5, 4.5, 1.5); });
  tex(scene, 'p_dirt', 12, 12, (c) => dot(c, '#a8845e', 6, 6, 5));
  tex(scene, 'p_heart', 32, 30, (c) => {
    c.fillStyle = '#d98080';
    c.beginPath();
    c.moveTo(16, 27);
    c.bezierCurveTo(-8, 10, 6, -4, 16, 8);
    c.bezierCurveTo(26, -4, 40, 10, 16, 27);
    c.fill();
  });
  tex(scene, 'p_note', 26, 32, (c) => {
    c.fillStyle = '#6b5544';
    c.beginPath();
    E(c, 9, 25, 7, 5, -0.3);
    c.fill();
    limb(c, '#6b5544', 15, 24, 15, 4, 2.5, 0);
    limb(c, '#6b5544', 15, 4, 23, 9, 3.5, 0);
  });
  tex(scene, 'p_star', 24, 24, (c) => {
    c.fillStyle = '#fbe9a0';
    c.beginPath();
    starPath(c, 12, 12, 11, 4.5, 4);
    c.fill();
  });
  tex(scene, 'p_flame', 32, 32, (c) => glow(c, 16, 16, 16, '#f2a65a', 1));
  tex(scene, 'bubble', 160, 160, (c) => {
    c.fillStyle = 'rgba(200,230,245,0.18)';
    c.beginPath();
    c.arc(80, 80, 74, 0, 6.3);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineWidth = 3;
    c.stroke();
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(80, 80, 60, -2.4, -1.7);
    c.stroke();
  });
  tex(scene, 'paper', 256, 256, (c, r) => {
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r.next() > 0.5 ? `rgba(90,70,50,${r.range(0.02, 0.07)})` : `rgba(255,255,255,${r.range(0.02, 0.08)})`;
      c.fillRect(r.next() * 256, r.next() * 256, r.range(1, 3), r.range(1, 3));
    }
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(90,70,50,${r.range(0.015, 0.04)})`;
      c.lineWidth = 1;
      const x = r.next() * 256;
      const y = r.next() * 256;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r.range(-30, 30), y + r.range(-8, 8));
      c.stroke();
    }
  });
  tex(scene, 'vignette', 640, 360, (c) => {
    const g = c.createRadialGradient(320, 180, 150, 320, 180, 380);
    g.addColorStop(0, 'rgba(60,40,30,0)');
    g.addColorStop(1, 'rgba(60,40,30,0.3)');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 360);
  });
}

function makeSpace(scene: Phaser.Scene) {
  tex(scene, 'space_sky', 1280, 720, (c, r) => {
    wash(c, r, 0, 0, 1280, 720, ['#35325a', '#4f4a7c', '#8a6f9f', '#d9a0a8'], 70);
    const rr = new Rng(77);
    for (let i = 0; i < 220; i++) dot(c, `rgba(255,250,235,${rr.range(0.25, 0.95)})`, rr.next() * 1280, rr.next() * 640, rr.range(0.6, 2.1));
    glow(c, 260, 180, 260, '#b9a4d8', 0.25);
    glow(c, 980, 300, 300, '#8fd0c0', 0.16);
  });
  tex(scene, 'space_far', 1600, 720, (c, r) => {
    const planet = (x: number, y: number, rad: number, col: string, ring: boolean) => {
      glow(c, x, y, rad * 1.5, col, 0.25);
      if (ring) {
        c.strokeStyle = rgba(shade(col, 0.35), 0.7);
        c.lineWidth = rad * 0.14;
        c.beginPath();
        c.ellipse(x, y, rad * 1.7, rad * 0.4, -0.3, Math.PI, Math.PI * 2);
        c.stroke();
      }
      paint(c, r, col, () => E(c, x, y, rad, rad), [x - rad, y - rad, rad * 2, rad * 2], { edge: 0.2 });
      c.save();
      c.beginPath();
      c.arc(x, y, rad, 0, 6.3);
      c.clip();
      c.strokeStyle = rgba(shade(col, 0.3), 0.45);
      c.lineWidth = rad * 0.16;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.ellipse(x, y + i * rad * 0.36, rad * 1.2, rad * 0.16, -0.2, 0, 6.3);
        c.stroke();
      }
      c.restore();
      if (ring) {
        c.strokeStyle = rgba(shade(col, 0.35), 0.8);
        c.lineWidth = rad * 0.14;
        c.beginPath();
        c.ellipse(x, y, rad * 1.7, rad * 0.4, -0.3, 0, Math.PI);
        c.stroke();
      }
    };
    planet(300, 200, 78, '#e3a8a0', true);
    planet(980, 130, 44, '#9fd0c4', false);
    planet(1340, 330, 110, '#b9a4d8', false);
    planet(700, 420, 30, '#f2d9a0', false);
  });
  tex(scene, 'moon_ground', 512, 420, (c, r) => {
    tileWash(c, r, 512, 16, 404, '#cfc4dc', 30, 0.1);
    const g = c.createLinearGradient(0, 16, 0, 420);
    g.addColorStop(0, 'rgba(255,245,235,0.4)');
    g.addColorStop(0.25, 'rgba(255,245,235,0)');
    g.addColorStop(1, 'rgba(60,50,90,0.4)');
    c.fillStyle = g;
    c.fillRect(0, 16, 512, 404);
    // soft bumpy top
    c.fillStyle = '#ded4e6';
    for (let x = 0; x < 512; x += 64) {
      c.beginPath();
      c.ellipse(x + 32, 18, 44, 10, 0, Math.PI, 0);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = 30 + r.next() * 450;
      const y = r.range(60, 380);
      const rx = r.range(16, 44);
      c.fillStyle = rgba('#a79cc0', 0.45);
      c.beginPath();
      E(c, x, y, rx, rx * 0.36);
      c.fill();
      c.strokeStyle = 'rgba(255,250,240,0.4)';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y + 2, rx, rx * 0.36, 0, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  });
  const moons: [string, number, number, string][] = [
    ['moon_a', 330, 130, '#e8b8b8'],
    ['moon_b', 250, 112, '#a9d8c8'],
    ['moon_c', 450, 140, '#c0b0e0'],
    ['moon_s', 170, 92, '#f2dda8'],
  ];
  moons.forEach(([key, w, h, col]) => {
    tex(scene, key, w, h, (c, r) => {
      paint(c, r, col, () => { c.moveTo(8, 30); c.quadraticCurveTo(w / 2, -6, w - 8, 30); c.quadraticCurveTo(w - 4, h * 0.7, w / 2, h - 6); c.quadraticCurveTo(4, h * 0.7, 8, 30); c.closePath(); }, [4, 6, w - 8, h - 10], { edge: 0.25, dabs: 12 });
      c.fillStyle = 'rgba(255,250,240,0.5)';
      c.beginPath();
      E(c, w / 2, 20, w * 0.36, 5);
      c.fill();
      for (let i = 0; i < 4; i++) {
        const x = r.range(w * 0.2, w * 0.8);
        const y = r.range(h * 0.4, h * 0.7);
        c.fillStyle = rgba(shade(col, -0.3), 0.3);
        c.beginPath();
        E(c, x, y, r.range(8, 18), r.range(4, 7));
        c.fill();
      }
    });
  });
  tex(scene, 'crater_pad', 180, 54, (c, r) => {
    paint(c, r, '#f2d98a', () => E(c, 90, 30, 80, 17), [10, 13, 160, 34], { edge: 0.4, dabs: 4 });
    paint(c, r, '#e8b86a', () => E(c, 90, 32, 58, 10), [32, 22, 116, 20], { edge: 0, dabs: 3 });
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(90, 28, 76, 14, 0, Math.PI + 0.3, Math.PI * 2 - 0.3);
    c.stroke();
  });
  tex(scene, 'star', 72, 72, (c, r) => {
    glow(c, 36, 36, 36, '#fbe9a0', 0.85);
    paint(c, r, '#f6d77a', () => starPath(c, 36, 37, 22, 10), [14, 15, 44, 44], { edge: 0.35, dabs: 2 });
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.beginPath();
    starPath(c, 34, 34, 9, 4);
    c.fill();
  });
  tex(scene, 'alien_rock', 200, 100, (c, r) => {
    paint(c, r, '#b5a8cc', () => { c.moveTo(6, 100); c.quadraticCurveTo(20, 20, 100, 16); c.quadraticCurveTo(184, 20, 194, 100); c.closePath(); }, [6, 16, 188, 84], { edge: 0.3, dabs: 10 });
    c.fillStyle = rgba('#8a7ca8', 0.4);
    c.beginPath();
    E(c, 70, 60, 18, 7);
    E(c, 140, 76, 14, 5);
    c.fill();
  });
  tex(scene, 'teddy', 64, 70, (c, r) => {
    const col = '#c9a37a';
    paint(c, r, col, () => { E(c, 32, 46, 16, 18); E(c, 32, 22, 14, 13); E(c, 20, 10, 6, 6); E(c, 44, 10, 6, 6); E(c, 14, 42, 6, 9, 0.5); E(c, 50, 42, 6, 9, -0.5); E(c, 22, 62, 8, 6); E(c, 42, 62, 8, 6); }, [8, 4, 48, 64], { dabs: 4 });
    dot(c, '#f1e3c6', 32, 26, 6);
    dot(c, '#3d3028', 27, 19, 1.8);
    dot(c, '#3d3028', 37, 19, 1.8);
    dot(c, '#3d3028', 32, 24, 2);
    paint(c, r, '#8fd0c0', () => P(c, [22, 34, 42, 34, 38, 40, 26, 40]), [22, 34, 20, 6], { dabs: 0 });
  });
  const sign = (key: string, draw: (c: Ctx, r: Rng) => void) =>
    tex(scene, key, 140, 200, (c, r) => {
      limb(c, '#b9a48a', 70, 100, 70, 198, 10);
      glow(c, 70, 62, 80, '#fbe9a0', 0.3);
      paint(c, r, CREAM, () => R(c, 10, 8, 120, 104, 14), [10, 8, 120, 104], { edge: 0.4, lw: 2.5, dabs: 5 });
      draw(c, r);
    });
  sign('sign_meteor', (c, r) => {
    c.strokeStyle = rgba('#f2b05a', 0.6);
    c.lineWidth = 7;
    c.lineCap = 'round';
    for (const o of [-10, 0, 10]) {
      c.beginPath();
      c.moveTo(96 + o, 22 - o * 0.4);
      c.lineTo(66 + o * 0.5, 54);
      c.stroke();
    }
    paint(c, r, '#e8a86a', () => blobPath(c, 56, 70, 22, 20, new Rng(2), 0.15), [34, 50, 44, 40], { edge: 0.4 });
  });
  sign('sign_rings', (c) => {
    ['#d98f8f', '#e2b46a', '#7fa3b8'].forEach((col, i) => {
      c.strokeStyle = col;
      c.lineWidth = 7;
      c.beginPath();
      c.ellipse(44 + i * 26, 60, 12, 30, 0, 0, 6.3);
      c.stroke();
    });
  });
  for (const lit of [false, true]) {
    tex(scene, lit ? 'lantern_lit' : 'lantern', 220, 320, (c, r) => {
      if (lit) glow(c, 110, 120, 110, '#fbe9a0', 0.9);
      limb(c, '#b9a48a', 110, 190, 110, 316, 14);
      paint(c, r, '#b9a48a', () => E(c, 110, 312, 46, 8), [64, 304, 92, 16], { dabs: 1 });
      paint(c, r, '#8a7ca8', () => { P(c, [70, 196, 150, 196, 140, 212, 80, 212]); P(c, [80, 44, 140, 44, 110, 16]); }, [70, 16, 80, 196], { dabs: 3 });
      c.fillStyle = lit ? 'rgba(255,240,180,0.9)' : 'rgba(200,200,225,0.35)';
      c.beginPath();
      R(c, 72, 44, 76, 152, 22);
      c.fill();
      c.strokeStyle = rgba('#6a5c8a', 0.6);
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = lit ? '#fff6c8' : 'rgba(255,255,255,0.3)';
      c.beginPath();
      starPath(c, 110, 120, 30, 13);
      c.fill();
    });
  }
  tex(scene, 'meteor', 110, 110, (c, r) => {
    glow(c, 55, 55, 55, '#f9c98a', 0.7);
    paint(c, r, '#e8a878', () => blobPath(c, 55, 55, 32, 30, new Rng(5), 0.14, 10), [20, 22, 70, 66], { edge: 0.3, dabs: 6 });
    c.fillStyle = rgba('#c98058', 0.5);
    c.beginPath();
    E(c, 44, 48, 9, 6);
    E(c, 66, 64, 7, 5);
    E(c, 60, 40, 5, 3.5);
    c.fill();
    // sleepy face keeps it friendly
    c.strokeStyle = '#7a4a38';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(47, 60, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(63, 56, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  });
  for (const front of [false, true]) {
    tex(scene, front ? 'ring_front' : 'ring_back', 90, 240, (c) => {
      const draw = (col: string, lw: number) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        if (front) c.ellipse(45, 120, 30, 108, 0, -Math.PI / 2, Math.PI / 2);
        else c.ellipse(45, 120, 30, 108, 0, Math.PI / 2, Math.PI * 1.5);
        c.stroke();
      };
      draw('rgba(255,240,190,0.35)', 22);
      draw('#fdf6e3', 11);
      draw('rgba(255,255,255,0.9)', 3);
    });
  }
  tex(scene, 'rocket_fly', 280, 170, (c, r) => {
    const card = '#c9a36b';
    paint(c, r, '#c9785a', () => { P(c, [70, 70, 20, 30, 60, 100]); P(c, [70, 130, 20, 168, 64, 118]); }, [20, 30, 50, 138], { dabs: 3 });
    paint(c, r, '#d98f8f', () => { c.moveTo(270, 100); c.quadraticCurveTo(230, 58, 190, 56); c.lineTo(190, 144); c.quadraticCurveTo(230, 142, 270, 100); c.closePath(); }, [190, 56, 80, 88]);
    paint(c, r, card, () => R(c, 54, 56, 140, 88, 5), [54, 56, 140, 88], { dabs: 10 });
    c.fillStyle = '#f2c94c';
    c.beginPath();
    starPath(c, 150, 102, 14, 6);
    c.fill();
    dot(c, '#7fa3b8', 96, 118, 7);
    dot(c, '#c9785a', 116, 118, 7);
    c.fillStyle = 'rgba(245,235,210,0.8)';
    c.fillRect(54, 90, 26, 18);
  });
  tex(scene, 'stardust_bit', 44, 44, (c) => {
    glow(c, 22, 22, 22, '#bfe8ff', 0.9);
    c.fillStyle = '#eaf8ff';
    c.beginPath();
    starPath(c, 22, 22, 13, 5, 4);
    c.fill();
  });
  tex(scene, 'arrow', 70, 50, (c, r) => {
    paint(c, r, '#fbe9a0', () => P(c, [4, 16, 40, 16, 40, 2, 66, 25, 40, 48, 40, 34, 4, 34]), [4, 2, 62, 46], { edge: 0.4, dabs: 2 });
  });
}

function makeMini(scene: Phaser.Scene) {
  tex(scene, 'panel', 960, 600, (c, r) => {
    c.fillStyle = 'rgba(70,50,40,0.18)';
    c.beginPath();
    R(c, 18, 22, 930, 570, 34);
    c.fill();
    paint(c, r, '#f6ecd9', () => R(c, 10, 10, 930, 570, 34), [10, 10, 930, 570], { edge: 0.4, lw: 3, dabs: 30 });
    c.strokeStyle = rgba('#c9a36b', 0.5);
    c.lineWidth = 3;
    c.setLineDash([12, 10]);
    c.beginPath();
    R(c, 28, 28, 894, 534, 22);
    c.stroke();
  });
  tex(scene, 'card', 260, 320, (c, r) => {
    c.fillStyle = 'rgba(70,50,40,0.15)';
    c.beginPath();
    R(c, 10, 12, 244, 304, 22);
    c.fill();
    paint(c, r, '#ffffff', () => R(c, 6, 6, 244, 304, 22), [6, 6, 244, 304], { edge: 0.3, lw: 2.5, dabs: 14 });
  });
  tex(scene, 'pill', 320, 90, (c, r) => {
    c.fillStyle = 'rgba(70,50,40,0.15)';
    c.beginPath();
    R(c, 8, 10, 308, 76, 38);
    c.fill();
    paint(c, r, '#ffffff', () => R(c, 5, 5, 308, 76, 38), [5, 5, 308, 76], { edge: 0.3, lw: 2.5, dabs: 8 });
  });
  tex(scene, 'slot', 120, 120, (c, r) => {
    paint(c, r, '#efe2c8', () => R(c, 6, 6, 108, 108, 18), [6, 6, 108, 108], { edge: 0.25, dabs: 4 });
  });
  // pancakes
  tex(scene, 'stove_close', 1280, 300, (c, r) => {
    paint(c, r, '#e9e4d8', () => R(c, 0, 40, 1280, 260, 0), [0, 40, 1280, 260], { dabs: 40, edge: 0 });
    paint(c, r, '#5a5450', () => R(c, 0, 20, 1280, 44, 0), [0, 20, 1280, 44], { dabs: 14, edge: 0 });
    for (const x of [330, 640, 950]) {
      dot(c, '#c9785a', x, 150, 26);
      dot(c, '#e9e4d8', x, 150, 10);
    }
    paint(c, r, '#3d3835', () => { R(c, 500, 0, 280, 24, 6); }, [500, 0, 280, 24], { dabs: 2 });
  });
  tex(scene, 'pan', 520, 120, (c, r) => {
    limb(c, '#3d3835', 380, 70, 510, 40, 18);
    limb(c, '#8a6243', 440, 56, 510, 40, 20);
    paint(c, r, '#4a4542', () => { c.moveTo(20, 40); c.lineTo(390, 40); c.quadraticCurveTo(384, 110, 340, 110); c.lineTo(70, 110); c.quadraticCurveTo(26, 110, 20, 40); c.closePath(); }, [20, 40, 370, 70], { dabs: 8 });
    paint(c, r, '#3d3835', () => E(c, 205, 42, 186, 16), [19, 26, 372, 32], { dabs: 4 });
  });
  tex(scene, 'pancake', 220, 56, (c, r) => {
    paint(c, r, '#fff6e0', () => E(c, 110, 28, 104, 24), [6, 4, 208, 48], { edge: 0.4, dabs: 10 });
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.beginPath();
    E(c, 90, 20, 60, 8);
    c.fill();
  });
  tex(scene, 'plate', 300, 44, (c, r) => {
    paint(c, r, '#fdf6e3', () => E(c, 150, 22, 144, 18), [6, 4, 288, 36], { edge: 0.35, dabs: 4 });
    c.strokeStyle = rgba('#7fa3b8', 0.6);
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(150, 22, 124, 13, 0, 0, 6.3);
    c.stroke();
  });
  tex(scene, 'flame', 200, 60, (c) => {
    for (let i = 0; i < 9; i++) {
      glow(c, 20 + i * 20, 40, 22, '#7fb3e8', 0.8);
      glow(c, 20 + i * 20, 46, 10, '#f6e08a', 0.9);
    }
  });
  // socks
  const sockCols: [string, string, string][] = [
    ['#d98f8f', '#fdf6e3', 'stripes'],
    ['#7fa3b8', '#f6e08a', 'dots'],
    ['#9db08a', '#fdf6e3', 'zigzag'],
    ['#e2b46a', '#c9785a', 'stripes'],
    ['#a99cc5', '#fdf6e3', 'stars'],
    ['#f4ead6', '#d98f8f', 'dots'],
    // near-twins of the ones above, for the higher levels
    ['#d98f8f', '#fdf6e3', 'dots'],
    ['#7fa3b8', '#f6e08a', 'stripes'],
    ['#9db08a', '#c9785a', 'zigzag'],
    ['#a99cc5', '#f6e08a', 'stars'],
  ];
  sockCols.forEach(([base, accent, pattern], i) => {
    tex(scene, `sock_${i}`, 110, 140, (c, r) => {
      const path = () => {
        c.moveTo(24, 8);
        c.lineTo(66, 8);
        c.lineTo(66, 70);
        c.quadraticCurveTo(104, 84, 100, 110);
        c.quadraticCurveTo(96, 132, 62, 128);
        c.quadraticCurveTo(20, 122, 24, 80);
        c.closePath();
      };
      paint(c, r, base, path, [20, 8, 84, 124], { edge: 0.4, lw: 2, dabs: 6 });
      c.save();
      c.beginPath();
      path();
      c.clip();
      c.fillStyle = accent;
      c.strokeStyle = accent;
      c.lineWidth = 6;
      if (pattern === 'stripes') for (let y = 34; y < 130; y += 20) c.fillRect(10, y, 100, 8);
      if (pattern === 'dots') for (let y = 34; y < 130; y += 20) for (let x = 30 + ((y / 20) % 2) * 10; x < 104; x += 20) dot(c, accent, x, y, 5);
      if (pattern === 'zigzag') for (let y = 40; y < 130; y += 24) {
        c.beginPath();
        for (let x = 14; x < 110; x += 12) c.lineTo(x, y + ((x / 12) % 2 ? -6 : 6));
        c.stroke();
      }
      if (pattern === 'stars') for (let y = 40; y < 130; y += 26) for (let x = 34 + ((y / 26) % 2) * 12; x < 104; x += 26) {
        c.beginPath();
        starPath(c, x, y, 8, 3.5);
        c.fill();
      }
      c.restore();
      paint(c, r, shade(base, -0.15), () => R(c, 22, 6, 46, 18, 5), [22, 6, 46, 18], { dabs: 1 });
    });
  });
  tex(scene, 'sock_back', 110, 140, (c, r) => {
    // a folded-over sock seen from the back: you can't tell which it is
    paint(c, r, '#e9dfcc', () => R(c, 14, 14, 82, 112, 22), [14, 14, 82, 112], { edge: 0.4, lw: 2, dabs: 10 });
    c.strokeStyle = rgba('#a98a66', 0.5);
    c.lineWidth = 3;
    for (let y = 34; y < 120; y += 16) {
      c.beginPath();
      c.moveTo(24, y);
      c.lineTo(86, y);
      c.stroke();
    }
    c.fillStyle = rgba('#a98a66', 0.8);
    c.font = 'bold 44px sans-serif';
    c.textAlign = 'center';
    c.fillText('?', 55, 86);
  });
  tex(scene, 'big_basket', 300, 220, (c, r) => {
    paint(c, r, '#d9b98a', () => P(c, [20, 50, 280, 50, 256, 214, 44, 214]), [20, 50, 260, 164], { dabs: 14 });
    c.strokeStyle = rgba('#8a6a48', 0.4);
    c.lineWidth = 2.5;
    for (let y = 76; y < 214; y += 22) {
      c.beginPath();
      c.moveTo(26, y);
      c.lineTo(274, y);
      c.stroke();
    }
    for (let x = 50; x < 270; x += 26) {
      c.beginPath();
      c.moveTo(x, 54);
      c.lineTo(x + (x - 150) * -0.1, 214);
      c.stroke();
    }
    paint(c, r, '#c9a36b', () => R(c, 8, 36, 284, 24, 12), [8, 36, 284, 24], { dabs: 4 });
  });
}

export function makeProps(scene: Phaser.Scene) {
  makeHouse(scene);
  makeYard(scene);
  makeParticles(scene);
  makeSpace(scene);
  makeMini(scene);
}
// keep imports used by future worlds from being flagged
void mix;
