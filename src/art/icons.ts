// Collectible icons, stickers, medals and UI buttons.
import Phaser from 'phaser';
import { COLLECTIBLES, STICKERS } from '../config/collectibles';
import { Ctx, Rng, paint, E, R, P, limb, dot, glow, rgba, shade, starPath, blobPath, tex } from './paint';

const S = 96;

function shape(c: Ctx, r: Rng, kind: string, col: string[]) {
  const a = col[0];
  const b = col[1] || shade(a, 0.3);
  switch (kind) {
    case 'car':
      c.fillStyle = a;
      c.beginPath();
      c.roundRect(-40, -10, 80, 24, 8);
      c.roundRect(-22, -28, 40, 24, 8);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(-14, -22, 24, 11);
      c.fillStyle = '#2a2a30';
      for (const x of [-22, 22]) {
        c.beginPath();
        c.arc(x, 16, 11, 0, 7);
        c.fill();
      }
      break;
    case 'ladybug':
      limb(c, '#3d3028', -18, 10, -30, 18, 2.5, 0);
      limb(c, '#3d3028', 18, 10, 30, 18, 2.5, 0);
      limb(c, '#3d3028', -20, -2, -32, -4, 2.5, 0);
      limb(c, '#3d3028', 20, -2, 32, -4, 2.5, 0);
      paint(c, r, '#3d3028', () => E(c, 0, -22, 13, 10), [-13, -32, 26, 20], { dabs: 1 });
      paint(c, r, a, () => E(c, 0, 4, 26, 24), [-26, -20, 52, 48]);
      limb(c, '#3d3028', 0, -18, 0, 27, 2, 0);
      [[-12, -4, 5], [12, -4, 5], [-10, 13, 4], [10, 13, 4]].forEach(([x, y, s]) => dot(c, '#3d3028', x, y, s));
      dot(c, '#fff', -5, -24, 2);
      dot(c, '#fff', 5, -24, 2);
      break;
    case 'butterfly':
      for (const s of [-1, 1]) {
        paint(c, r, a, () => { E(c, s * 18, -8, 18, 17, s * 0.4); E(c, s * 14, 14, 13, 11, -s * 0.4); }, [s > 0 ? 0 : -36, -26, 36, 52], { edge: 0.7, lw: 2.5 });
        dot(c, '#fdf6e3', s * 26, -14, 2.5);
        dot(c, '#fdf6e3', s * 20, 18, 2);
        dot(c, '#3d3028', s * 16, -4, 3);
      }
      limb(c, '#3d3028', 0, -14, 0, 18, 5, 0);
      limb(c, '#3d3028', -1, -14, -8, -28, 1.5, 0);
      limb(c, '#3d3028', 1, -14, 8, -28, 1.5, 0);
      break;
    case 'rolypoly':
      paint(c, r, a, () => E(c, 0, 2, 30, 20), [-30, -18, 60, 40]);
      c.strokeStyle = rgba(shade(a, -0.4), 0.6);
      c.lineWidth = 2;
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.ellipse(i * 8, 2, 4, 19, 0, -1.5, 1.5);
        c.stroke();
      }
      dot(c, '#2a2422', 26, 0, 2);
      limb(c, '#3d3028', 26, -6, 34, -14, 1.5, 0);
      break;
    case 'grasshopper':
      limb(c, shade(a, -0.2), -6, 4, -26, -18, 5);
      limb(c, shade(a, -0.2), -26, -18, -30, 16, 3.5);
      paint(c, r, a, () => { E(c, 0, 4, 28, 9, -0.1); E(c, 26, -2, 9, 9); }, [-28, -12, 64, 26]);
      limb(c, shade(a, -0.3), 8, 8, 4, 20, 2.5, 0);
      limb(c, shade(a, -0.3), 18, 8, 22, 20, 2.5, 0);
      dot(c, '#2a2422', 29, -4, 2.2);
      limb(c, '#3d3028', 30, -10, 40, -24, 1.5, 0);
      break;
    case 'snail':
      paint(c, r, b, () => { R(c, -32, 10, 60, 14, 7); E(c, 26, 4, 8, 12, 0.3); }, [-32, -8, 68, 34]);
      limb(c, b, 28, -4, 32, -18, 2.5);
      limb(c, b, 22, -4, 22, -18, 2.5);
      dot(c, '#3d3028', 32, -19, 2);
      dot(c, '#3d3028', 22, -19, 2);
      paint(c, r, a, () => E(c, -8, -4, 22, 21), [-30, -25, 44, 42]);
      c.strokeStyle = rgba(shade(a, -0.4), 0.7);
      c.lineWidth = 2.5;
      c.beginPath();
      for (let t = 0; t < 12; t += 0.2) {
        const rad = 1 + t * 1.5;
        const x = -8 + Math.cos(t) * rad;
        const y = -4 + Math.sin(t) * rad;
        if (t === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
      break;
    case 'firefly':
      glow(c, 0, 14, 40, a, 0.9);
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      E(c, -12, -6, 14, 7, 0.5);
      E(c, 12, -6, 14, 7, -0.5);
      c.fill();
      paint(c, r, '#4a3d38', () => E(c, 0, -2, 8, 14), [-8, -16, 16, 28], { dabs: 1 });
      paint(c, r, a, () => E(c, 0, 14, 8, 9), [-8, 5, 16, 18], { dabs: 1, edge: 0 });
      dot(c, '#2a2422', 0, -18, 5);
      break;
    case 'cicada':
      paint(c, r, a, () => { E(c, 0, 4, 15, 24); E(c, 0, -20, 12, 9); }, [-15, -29, 30, 58], { edge: 0.6 });
      c.strokeStyle = rgba(shade(a, -0.45), 0.7);
      c.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(-13 + i, -4 + i * 6);
        c.lineTo(13 - i, -4 + i * 6);
        c.stroke();
      }
      for (const s of [-1, 1]) {
        limb(c, shade(a, -0.2), s * 12, -8, s * 26, -18, 2.5, 0);
        limb(c, shade(a, -0.2), s * 13, 2, s * 28, 4, 2.5, 0);
        limb(c, shade(a, -0.2), s * 11, 12, s * 24, 22, 2.5, 0);
      }
      break;
    case 'crystal':
      paint(c, r, a, () => { P(c, [-8, 28, -16, -6, -6, -32, 6, -10, 8, 28]); P(c, [6, 28, 8, -2, 20, -18, 26, 4, 22, 28]); P(c, [-28, 28, -30, 8, -20, -4, -12, 10, -12, 28]); }, [-30, -32, 56, 60], { edge: 0.5 });
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-6, -30);
      c.lineTo(-4, 26);
      c.moveTo(20, -16);
      c.lineTo(16, 26);
      c.stroke();
      paint(c, r, b, () => P(c, [-6, -32, 6, -10, 8, 28, 0, 28]), [-6, -32, 14, 60], { dabs: 2, edge: 0 });
      break;
    case 'rock':
      paint(c, r, a, () => blobPath(c, 0, 4, 30, 22, new Rng(7), 0.16, 8), [-34, -22, 68, 52], { edge: 0.5 });
      c.fillStyle = rgba(b, 0.6);
      c.beginPath();
      blobPath(c, -8, -4, 14, 8, new Rng(3), 0.2);
      c.fill();
      break;
    case 'speckle': {
      paint(c, r, a, () => blobPath(c, 0, 2, 30, 24, new Rng(11), 0.18, 7), [-34, -26, 68, 56], { edge: 0.5 });
      const rr = new Rng(5);
      for (let i = 0; i < 26; i++) {
        const an = rr.next() * 6.28;
        const d = rr.next() * 22;
        dot(c, rgba(i % 3 ? b : '#fdf6e3', 0.8), Math.cos(an) * d, 2 + Math.sin(an) * d * 0.8, rr.range(1, 2.6));
      }
      break;
    }
    case 'layers':
      for (let i = 0; i < 5; i++) {
        const y = 20 - i * 10;
        paint(c, r, i % 2 ? a : b, () => P(c, [-30 + i * 3, y, -22 + i * 2, y - 9, 26 - i * 2, y - 11, 32 - i * 3, y - 1]), [-30, y - 11, 62, 12], { dabs: 2, edge: 0.5 });
      }
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-14, -26);
      c.lineTo(16, -30);
      c.stroke();
      break;
    case 'geode':
      paint(c, r, a, () => blobPath(c, 0, 2, 32, 26, new Rng(21), 0.12, 8), [-36, -28, 72, 60], { edge: 0.5 });
      paint(c, r, '#efe6f2', () => E(c, 2, 4, 22, 17), [-20, -13, 44, 34], { dabs: 2 });
      paint(c, r, b, () => E(c, 2, 4, 17, 12), [-15, -8, 34, 24], { dabs: 4 });
      for (let i = 0; i < 9; i++) {
        const an = (i / 9) * 6.28;
        c.fillStyle = rgba(shade(b, 0.4), 0.9);
        c.beginPath();
        P(c, [2 + Math.cos(an) * 15, 4 + Math.sin(an) * 10, 2 + Math.cos(an + 0.3) * 8, 4 + Math.sin(an + 0.3) * 5, 2 + Math.cos(an - 0.3) * 8, 4 + Math.sin(an - 0.3) * 5]);
        c.fill();
      }
      break;
    case 'marble':
      paint(c, r, a, () => E(c, 0, 0, 26, 26), [-26, -26, 52, 52], { edge: 0.5 });
      c.strokeStyle = rgba(b, 0.9);
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-12, -14);
      c.bezierCurveTo(14, -16, -14, 12, 12, 14);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath();
      E(c, -9, -11, 7, 4, -0.6);
      c.fill();
      break;
    case 'dino':
      limb(c, shade(a, -0.15), -14, 8, -14, 24, 9);
      limb(c, shade(a, -0.15), 10, 8, 10, 24, 9);
      paint(c, r, a, () => { E(c, -4, 2, 26, 16); P(c, [-26, 0, -40, 12, -24, 12]); E(c, 24, -6, 12, 10); }, [-40, -16, 78, 36], { edge: 0.5 });
      paint(c, r, shade(a, -0.12), () => { c.moveTo(14, -6); c.quadraticCurveTo(8, -30, 26, -22); c.quadraticCurveTo(24, -12, 22, -4); c.closePath(); }, [8, -30, 20, 28], { dabs: 2 });
      c.fillStyle = '#fdf6e3';
      c.beginPath();
      P(c, [26, -14, 40, -24, 30, -8]);
      P(c, [32, -6, 44, -8, 34, 0]);
      c.fill();
      dot(c, '#2a2422', 27, -6, 2);
      break;
    case 'key':
      c.strokeStyle = rgba(shade(a, -0.45), 0.5);
      c.lineWidth = 11;
      c.beginPath();
      c.arc(-16, -12, 11, 0, 6.3);
      c.stroke();
      c.strokeStyle = a;
      c.lineWidth = 8;
      c.beginPath();
      c.arc(-16, -12, 11, 0, 6.3);
      c.stroke();
      limb(c, a, -8, -4, 24, 24, 7);
      limb(c, a, 14, 14, 22, 6, 6);
      limb(c, a, 22, 22, 30, 14, 6);
      c.strokeStyle = 'rgba(255,240,200,0.6)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(-16, -12, 11, 3.4, 4.6);
      c.stroke();
      break;
    case 'cap': {
      c.save();
      paint(c, r, a, () => { for (let i = 0; i < 21; i++) { const an = (i / 21) * 6.283; E(c, Math.cos(an) * 25, Math.sin(an) * 25, 5, 5); } E(c, 0, 0, 25, 25); }, [-30, -30, 60, 60], { edge: 0.4 });
      paint(c, r, b, () => E(c, 0, 0, 18, 18), [-18, -18, 36, 36], { dabs: 2 });
      c.fillStyle = a;
      c.beginPath();
      starPath(c, 0, 0, 11, 5);
      c.fill();
      c.restore();
      break;
    }
    case 'acorn':
      paint(c, r, a, () => { c.moveTo(-18, -6); c.bezierCurveTo(-20, 22, -4, 30, 0, 32); c.bezierCurveTo(4, 30, 20, 22, 18, -6); c.closePath(); }, [-20, -6, 40, 38], { edge: 0.5 });
      paint(c, r, b, () => { c.moveTo(-22, -4); c.bezierCurveTo(-22, -26, 22, -26, 22, -4); c.closePath(); }, [-22, -24, 44, 22], { edge: 0.5 });
      limb(c, b, 0, -20, 3, -30, 4);
      c.strokeStyle = rgba(shade(b, -0.4), 0.5);
      c.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(i * 8 - 4, -6);
        c.lineTo(i * 6, -20);
        c.stroke();
      }
      break;
    case 'horseshoe':
      c.lineCap = 'round';
      c.strokeStyle = shade(a, -0.3);
      c.lineWidth = 16;
      c.beginPath();
      c.arc(0, -2, 22, Math.PI * 0.85, Math.PI * 0.15, false);
      c.stroke();
      c.strokeStyle = a;
      c.lineWidth = 11;
      c.stroke();
      for (const t of [0.95, 1.25, 1.5, 1.75, 2.05]) dot(c, shade(a, -0.45), Math.cos(Math.PI * t) * 22, -2 + Math.sin(Math.PI * t) * 22, 2);
      break;
    case 'badge':
      paint(c, r, a, () => starPath(c, 0, 0, 32, 17, 6), [-32, -32, 64, 64], { edge: 0.5 });
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        dot(c, a, Math.cos(ang) * 32, Math.sin(ang) * 32, 4.5);
      }
      paint(c, r, shade(a, -0.15), () => E(c, 0, 0, 12, 12), [-12, -12, 24, 24], { dabs: 1 });
      break;
    case 'arrowhead':
      paint(c, r, a, () => P(c, [0, -32, 18, 8, 10, 14, 6, 26, -6, 26, -10, 14, -18, 8]), [-18, -32, 36, 58], { edge: 0.5 });
      for (let i = 0; i < 6; i++) dot(c, rgba(b, 0.7), r.range(-10, 10), r.range(-18, 12), r.range(2, 4));
      break;
    case 'feather':
      paint(c, r, b, () => { c.moveTo(-18, 28); c.quadraticCurveTo(-24, -10, 16, -32); c.quadraticCurveTo(24, 4, -18, 28); c.closePath(); }, [-24, -32, 48, 60], { edge: 0.4 });
      for (let i = 0; i < 6; i++) limb(c, a, -10 + i * 4, 18 - i * 8, 8 + i * 2, 8 - i * 8, 3, 0);
      limb(c, shade(a, -0.3), -20, 32, 16, -30, 2, 0);
      break;
    case 'star':
      glow(c, 0, 0, 44, a, 0.8);
      paint(c, r, a, () => starPath(c, 0, 0, 30, 14), [-30, -30, 60, 60], { edge: 0.4 });
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      starPath(c, -3, -4, 12, 6);
      c.fill();
      break;
    case 'ice':
      paint(c, r, a, () => P(c, [-24, 20, -28, -6, -8, -28, 18, -22, 28, 4, 14, 26]), [-28, -28, 56, 54], { edge: 0.5 });
      paint(c, r, b, () => P(c, [-8, -28, 18, -22, 6, -6, -12, -4]), [-12, -28, 30, 24], { dabs: 2, edge: 0.2 });
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-12, -4);
      c.lineTo(-18, 18);
      c.moveTo(6, -6);
      c.lineTo(12, 22);
      c.stroke();
      [[30, -24], [-30, -20], [34, 22]].forEach(([x, y]) => { c.fillStyle = '#fff'; c.beginPath(); starPath(c, x, y, 5, 2, 4); c.fill(); });
      break;
    case 'pebble':
      glow(c, 0, 0, 46, a, 0.9);
      paint(c, r, a, () => E(c, 0, 2, 24, 19, -0.2), [-24, -17, 48, 38], { edge: 0.3 });
      c.fillStyle = 'rgba(255,255,255,0.7)';
      c.beginPath();
      E(c, -8, -5, 8, 4, -0.5);
      c.fill();
      break;
    case 'ring':
      paint(c, r, b, () => E(c, 0, 0, 17, 17), [-17, -17, 34, 34], { edge: 0.4 });
      c.strokeStyle = rgba(shade(a, -0.4), 0.5);
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(0, 2, 34, 11, -0.3, 0.1, Math.PI - 0.1);
      c.stroke();
      c.strokeStyle = a;
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(0, 2, 34, 11, -0.3, 0.1, Math.PI - 0.1);
      c.stroke();
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 2, 34, 11, -0.3, Math.PI + 0.5, Math.PI * 2 - 0.5);
      c.stroke();
      break;
    case 'jar':
      glow(c, 0, 6, 40, a, 0.6);
      paint(c, r, '#dcebea', () => R(c, -19, -18, 38, 48, 9), [-19, -18, 38, 48], { edge: 0.5, dabs: 2 });
      paint(c, r, '#b98a5e', () => R(c, -15, -28, 30, 11, 3), [-15, -28, 30, 11], { dabs: 1 });
      for (let i = 0; i < 9; i++) {
        const rr = new Rng(i + 40);
        c.fillStyle = a;
        c.beginPath();
        starPath(c, rr.range(-13, 13), rr.range(-8, 24), rr.range(2.5, 5), 1.5, 4);
        c.fill();
      }
      break;
    case 'map':
      paint(c, r, '#f1e6cc', () => R(c, -30, -24, 60, 48, 3), [-30, -24, 60, 48], { edge: 0.5 });
      paint(c, r, a, () => R(c, -25, -19, 50, 38, 2), [-25, -19, 50, 38], { dabs: 4, edge: 0 });
      {
        const pts = [[-16, 8], [-6, -8], [6, 2], [16, -10], [12, 12]];
        c.strokeStyle = 'rgba(255,240,200,0.7)';
        c.lineWidth = 1.5;
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
        pts.forEach(([x, y]) => { c.fillStyle = '#f6d77a'; c.beginPath(); starPath(c, x, y, 4.5, 2, 4); c.fill(); });
      }
      break;
  }
}

function sticker(c: Ctx, r: Rng, kind: string, color: string) {
  paint(c, r, '#fdf6e3', () => E(c, 0, 0, 50, 50), [-50, -50, 100, 100], { edge: 0.25, dabs: 2 });
  paint(c, r, color, () => E(c, 0, 0, 43, 43), [-43, -43, 86, 86], { edge: 0.2 });
  const cream = '#fdf6e3';
  switch (kind) {
    case 'rocket':
      paint(c, r, cream, () => { c.moveTo(0, -30); c.quadraticCurveTo(16, -10, 12, 16); c.lineTo(-12, 16); c.quadraticCurveTo(-16, -10, 0, -30); c.closePath(); P(c, [-12, 4, -24, 22, -12, 16]); P(c, [12, 4, 24, 22, 12, 16]); }, [-24, -30, 48, 52], { dabs: 2 });
      dot(c, color, 0, -6, 6);
      paint(c, r, '#f2b05a', () => P(c, [-7, 18, 0, 34, 7, 18]), [-7, 18, 14, 16], { dabs: 1, edge: 0 });
      break;
    case 'pancake':
      for (let i = 0; i < 3; i++) paint(c, r, '#d9a45b', () => E(c, 0, 14 - i * 10, 26, 8), [-26, 6 - i * 10, 52, 16], { dabs: 2, edge: 0.5 });
      paint(c, r, '#f6e08a', () => R(c, -7, -14, 14, 8, 2), [-7, -14, 14, 8], { dabs: 1 });
      break;
    case 'sock':
      paint(c, r, cream, () => { c.moveTo(-8, -28); c.lineTo(10, -28); c.lineTo(10, 4); c.quadraticCurveTo(28, 10, 26, 22); c.quadraticCurveTo(24, 30, 8, 28); c.quadraticCurveTo(-10, 24, -8, 6); c.closePath(); }, [-10, -28, 38, 58], { dabs: 2 });
      limb(c, shade(color, -0.2), -7, -20, 9, -20, 4, 0);
      limb(c, shade(color, -0.2), -7, -10, 9, -10, 4, 0);
      break;
    case 'paw':
      paint(c, r, cream, () => { E(c, 0, 10, 17, 14); E(c, -20, -8, 7, 9); E(c, -7, -20, 7, 9); E(c, 7, -20, 7, 9); E(c, 20, -8, 7, 9); }, [-27, -29, 54, 54], { dabs: 2, edge: 0 });
      break;
    case 'ball':
      paint(c, r, '#c9785a', () => E(c, 0, 0, 24, 24), [-24, -24, 48, 48], { dabs: 3 });
      c.strokeStyle = cream;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(-26, 0, 22, -0.9, 0.9);
      c.stroke();
      c.beginPath();
      c.arc(26, 0, 22, Math.PI - 0.9, Math.PI + 0.9);
      c.stroke();
      break;
    case 'hat':
      paint(c, r, cream, () => { E(c, 0, 12, 36, 9); c.moveTo(-18, 10); c.quadraticCurveTo(-20, -22, -6, -20); c.quadraticCurveTo(0, -14, 6, -20); c.quadraticCurveTo(20, -22, 18, 10); c.closePath(); }, [-36, -22, 72, 44], { dabs: 2 });
      limb(c, shade(color, -0.2), -17, 4, 17, 4, 4, 0);
      break;
    case 'rainbow':
      ['#d98f8f', '#f2b78f', '#f6e08a', '#9db08a', '#7fa3b8'].forEach((col, i) => {
        c.strokeStyle = col;
        c.lineWidth = 6;
        c.beginPath();
        c.arc(0, 16, 32 - i * 6, Math.PI, 0);
        c.stroke();
      });
      break;
  }
}

export function makeIcons(scene: Phaser.Scene) {
  for (const def of COLLECTIBLES) {
    tex(scene, `col_${def.id}`, S, S, (c, r) => {
      c.translate(S / 2, S / 2);
      shape(c, r, def.icon.shape, def.icon.colors);
    });
  }
  tex(scene, 'col_unknown', S, S, (c, r) => {
    c.translate(S / 2, S / 2);
    paint(c, r, '#d9ccb4', () => E(c, 0, 0, 30, 30), [-30, -30, 60, 60], { edge: 0.2 });
    c.fillStyle = 'rgba(120,100,80,0.55)';
    c.font = '600 40px Fredoka, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 0, 2);
  });
  for (const s of STICKERS) {
    tex(scene, `stk_${s.id}`, 110, 110, (c, r) => {
      c.translate(55, 55);
      sticker(c, r, s.shape, s.color);
    });
  }
  tex(scene, 'stk_unknown', 110, 110, (c) => {
    c.translate(55, 55);
    c.setLineDash([7, 7]);
    c.strokeStyle = 'rgba(120,100,80,0.45)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 44, 0, 6.3);
    c.stroke();
  });

  // medals: 0 empty, 1 bronze, 2 silver, 3 gold
  const medalCols = ['#d9ccb4', '#c98a5a', '#c3c9d1', '#f2c94c'];
  medalCols.forEach((col, i) => {
    tex(scene, `medal_${i}`, 84, 84, (c, r) => {
      c.translate(42, 44);
      if (i > 0) glow(c, 0, 0, 42, col, 0.5);
      paint(c, r, col, () => starPath(c, 0, 0, 36, 17), [-36, -36, 72, 72], { edge: i ? 0.45 : 0.2, lw: 2 });
      if (i > 0) {
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.beginPath();
        starPath(c, -3, -4, 15, 7);
        c.fill();
      }
    });
  });

  // pocket items
  const item = (key: string, draw: (c: Ctx, r: Rng) => void) =>
    tex(scene, key, 120, 120, (c, r) => {
      c.translate(60, 60);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      draw(c, r);
    });
  item('itm_bubbles', (c, r) => {
    // a wand with a soapy ring, and a few bubbles drifting off
    c.strokeStyle = '#c9564a';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(-34, 44);
    c.lineTo(2, -2);
    c.stroke();
    c.strokeStyle = '#e8c86a';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(18, -22, 22, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(170,220,235,0.55)';
    c.beginPath();
    c.arc(18, -22, 18, 0, Math.PI * 2);
    c.fill();
    for (const [x, y, q] of [[-28, -30, 11], [-10, -44, 7], [44, 20, 9]]) {
      c.fillStyle = 'rgba(190,230,240,0.6)';
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, q, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    void r;
  });
  item('itm_treat', (c, r) => {
    c.rotate(-0.5);
    paint(c, r, '#c99358', () => {
      R(c, -30, -11, 60, 22, 8);
      for (const [x, y] of [[-32, -12], [-32, 12], [32, -12], [32, 12]]) E(c, x, y, 13, 13);
    }, [-46, -26, 92, 52], { edge: 0.5, lw: 3, dabs: 8 });
    c.fillStyle = 'rgba(120,78,40,0.6)';
    for (const x of [-14, 0, 14]) {
      c.beginPath();
      c.arc(x, 0, 2.6, 0, Math.PI * 2);
      c.fill();
    }
  });
  item('itm_plane', (c, r) => {
    c.rotate(-0.25);
    paint(c, r, '#f4efe2', () => P(c, [-46, -8, 48, -20, -8, 26, -12, 6]), [-46, -20, 94, 46], { edge: 0.5, lw: 3, dabs: 5 });
    paint(c, r, '#d9d2c2', () => P(c, [-12, 6, 48, -20, -8, 26]), [-12, -20, 60, 46], { edge: 0.4, lw: 2, dabs: 3 });
    c.strokeStyle = 'rgba(90,70,54,0.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-46, -8);
    c.lineTo(-12, 6);
    c.stroke();
  });
  item('itm_ball', (c) => {
    const g = c.createRadialGradient(10, -14, 4, 0, 0, 40);
    g.addColorStop(0, '#f4ff8a');
    g.addColorStop(0.6, '#c9dc3c');
    g.addColorStop(1, '#7f9422');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 38, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(60,70,20,0.75)';
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = '#f6f6ea';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(-40, 0, 34, -0.85, 0.85);
    c.stroke();
    c.beginPath();
    c.arc(40, 0, 34, Math.PI - 0.85, Math.PI + 0.85);
    c.stroke();
  });
  item('itm_frisbee', (c) => {
    c.rotate(-0.18);
    const g = c.createLinearGradient(0, -22, 0, 22);
    g.addColorStop(0, '#ff8a4a');
    g.addColorStop(0.5, '#e8502a');
    g.addColorStop(1, '#a8301c');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, 50, 20, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(90,24,14,0.8)';
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = 'rgba(255,226,190,0.9)';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, -3, 34, 10, 0, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    c.fillStyle = 'rgba(255,240,220,0.5)';
    c.beginPath();
    c.ellipse(0, -2, 14, 5, 0, 0, Math.PI * 2);
    c.fill();
  });
  // a denim pocket with something poking out, for the pockets button
  tex(scene, 'ui_pocket', 136, 136, (c, r) => {
    c.translate(68, 68);
    paint(c, r, '#fdf6e3', () => E(c, 0, 0, 62, 62), [-62, -62, 124, 124], { edge: 0.35, lw: 3, dabs: 4 });
    // a star and a twig sticking out of the top
    c.fillStyle = '#e8b84a';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const q = i % 2 ? 7 : 16;
      c.lineTo(-10 + Math.cos(a) * q, -30 + Math.sin(a) * q);
    }
    c.fill();
    c.strokeStyle = '#7a5a3a';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(14, -18);
    c.lineTo(22, -44);
    c.stroke();
    paint(c, r, '#4f78a4', () => {
      c.moveTo(-34, -22);
      c.lineTo(34, -22);
      c.lineTo(34, 16);
      c.quadraticCurveTo(34, 40, 0, 44);
      c.quadraticCurveTo(-34, 40, -34, 16);
      c.closePath();
    }, [-34, -22, 68, 66], { edge: 0.5, lw: 3, dabs: 8 });
    c.strokeStyle = '#f0c27a';
    c.lineWidth = 2.5;
    c.setLineDash([5, 4]);
    c.beginPath();
    c.moveTo(-27, -14);
    c.lineTo(27, -14);
    c.moveTo(-27, -14);
    c.lineTo(-27, 15);
    c.quadraticCurveTo(-27, 33, 0, 37);
    c.quadraticCurveTo(27, 33, 27, 15);
    c.lineTo(27, -14);
    c.stroke();
    c.setLineDash([]);
  });

  // round UI buttons
  const btn = (key: string, draw: (c: Ctx) => void, bg = '#fdf6e3') => {
    tex(scene, key, 136, 136, (c, r) => {
      c.translate(68, 68);
      paint(c, r, bg, () => E(c, 0, 0, 62, 62), [-62, -62, 124, 124], { edge: 0.35, lw: 3, dabs: 4 });
      c.fillStyle = '#6b5544';
      c.strokeStyle = '#6b5544';
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      draw(c);
    });
  };
  btn('ui_left', (c) => { c.beginPath(); P(c, [-26, 0, 14, -26, 14, 26]); c.fill(); c.stroke(); });
  btn('ui_right', (c) => { c.beginPath(); P(c, [26, 0, -14, -26, -14, 26]); c.fill(); c.stroke(); });
  btn('ui_jump', (c) => { c.beginPath(); P(c, [0, -28, 26, 6, -26, 6]); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-18, 28); c.lineTo(18, 28); c.stroke(); }, '#f6e7b8');
  btn('ui_hand', (c) => {
    c.beginPath();
    R(c, -18, -6, 36, 32, 12);
    c.fill();
    [-14, -5, 4, 13].forEach((x, i) => { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, i === 1 || i === 2 ? -30 : -24); c.stroke(); });
    c.beginPath();
    c.moveTo(20, 8);
    c.lineTo(30, -6);
    c.stroke();
  }, '#dcebd9');
  btn('ui_heart', (c) => {
    c.fillStyle = '#c9706a';
    c.beginPath();
    c.moveTo(0, 26);
    c.bezierCurveTo(-44, -6, -18, -36, 0, -12);
    c.bezierCurveTo(18, -36, 44, -6, 0, 26);
    c.fill();
  }, '#f6dcd6');
  btn('ui_run', (c) => {
    c.lineWidth = 7;
    c.beginPath();
    P(c, [-28, -14, -6, 0, -28, 14]);
    c.fill();
    c.beginPath();
    P(c, [2, -14, 24, 0, 2, 14]);
    c.fill();
  }, '#dbe7ee');
  btn('ui_sound', (c) => {
    c.beginPath();
    P(c, [-26, -10, -12, -10, 4, -24, 4, 24, -12, 10, -26, 10]);
    c.fill();
    c.lineWidth = 6;
    c.beginPath();
    c.arc(6, 0, 16, -0.8, 0.8);
    c.stroke();
    c.beginPath();
    c.arc(6, 0, 28, -0.8, 0.8);
    c.stroke();
  });
  btn('ui_mute', (c) => {
    c.beginPath();
    P(c, [-26, -10, -12, -10, 4, -24, 4, 24, -12, 10, -26, 10]);
    c.fill();
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(14, -12);
    c.lineTo(34, 12);
    c.moveTo(34, -12);
    c.lineTo(14, 12);
    c.stroke();
  });
  btn('ui_back', (c) => {
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(-20, -20);
    c.lineTo(20, 20);
    c.moveTo(20, -20);
    c.lineTo(-20, 20);
    c.stroke();
  });
  // interact prompt (small hand bubble)
  tex(scene, 'prompt', 64, 72, (c, r) => {
    c.translate(32, 30);
    paint(c, r, '#fdf6e3', () => { E(c, 0, 0, 27, 27); P(c, [-8, 24, 8, 24, 0, 38]); }, [-27, -27, 54, 66], { edge: 0.4, lw: 2.5, dabs: 2 });
    c.fillStyle = '#6b5544';
    c.strokeStyle = '#6b5544';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath();
    R(c, -9, -2, 18, 16, 6);
    c.fill();
    [-7, -2.4, 2.4, 7].forEach((x, i) => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i === 1 || i === 2 ? -15 : -11); c.stroke(); });
  });
}
