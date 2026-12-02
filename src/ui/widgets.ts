// Shared UI bits: text styles, speech bubbles, and keyboard/gamepad/touch menu focus.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { ART } from '../art/pixel';

export const FONT = ART.pixel ? '"Pixelify Sans", "Patrick Hand", "Trebuchet MS", sans-serif' : '"Patrick Hand", "Comic Sans MS", "Chalkboard SE", sans-serif';
export const TITLE_FONT = ART.pixel ? '"Pixelify Sans", "Fredoka", "Trebuchet MS", sans-serif' : '"Fredoka", "Patrick Hand", "Trebuchet MS", sans-serif';
export const INK = '#5a4636';

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size = 28, color = INK, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', ...extra }).setOrigin(0.5);
}
export function title(scene: Phaser.Scene, x: number, y: number, text: string, size = 48, color = INK) {
  return scene.add.text(x, y, text, { fontFamily: TITLE_FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: '600' }).setOrigin(0.5);
}

/**
 * Repeat a texture sideways with plain images. (A big TileSprite would allocate one
 * texture the size of the whole level, which is too large for tablets.)
 */
export function tileStrip(scene: Phaser.Scene, key: string, x0: number, x1: number, topY: number, depth = 0, sfx = 1, sfy = 1) {
  const tw = (scene.textures.get(key).getSourceImage() as HTMLCanvasElement).width - 1;
  const out: Phaser.GameObjects.Image[] = [];
  for (let x = x0; x < x1; x += tw) out.push(scene.add.image(x, topY, key).setOrigin(0, 0).setScrollFactor(sfx, sfy).setDepth(depth));
  return out;
}

/** speech bubble; follows `target` if given */
export function bubble(scene: Phaser.Scene, x: number, y: number, text: string, ms = 2600, target?: { x: number; y: number; active?: boolean }, offY = 0, small = false) {
  const t = scene.add.text(0, 0, text, { fontFamily: FONT, fontSize: small ? '22px' : '28px', color: INK, align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5);
  const w = Math.max(70, t.width + 36);
  const h = t.height + 24;
  const g = scene.add.graphics();
  g.fillStyle(0x5a4636, 0.14);
  g.fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 18);
  g.fillStyle(0xfffaf0, 0.97);
  g.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  g.fillTriangle(-10, h / 2 - 2, 10, h / 2 - 2, 0, h / 2 + 14);
  g.lineStyle(2.5, 0xa98a66, 0.7);
  g.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  const cont = scene.add.container(x, y - h / 2 - 14, [g, t]).setDepth(80).setScale(0.3);
  scene.tweens.add({ targets: cont, scale: 1, duration: 220, ease: 'Back.out' });
  const follow = () => {
    if (target && target.active !== false) cont.setPosition(target.x, target.y + offY - h / 2 - 14);
  };
  if (target) {
    follow();
    scene.events.on('postupdate', follow);
  }
  scene.time.delayedCall(ms, () => {
    scene.tweens.add({
      targets: cont,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        scene.events.off('postupdate', follow);
        cont.destroy();
      },
    });
  });
  cont.once('destroy', () => scene.events.off('postupdate', follow));
  return cont;
}

interface NavItem {
  x: number;
  y: number;
  w: number;
  h: number;
  cb: () => void;
  zone: Phaser.GameObjects.Zone;
}

/** Focus ring that works with arrows/WASD, gamepad and direct taps. */
export class MenuNav {
  items: NavItem[] = [];
  idx = 0;
  enabled = true;
  private ring: Phaser.GameObjects.Graphics;
  onBack?: () => void;
  onFocus?: (i: number) => void;

  constructor(private scene: Phaser.Scene, depth = 50) {
    this.ring = scene.add.graphics().setDepth(depth);
    scene.tweens.add({ targets: this.ring, alpha: 0.55, duration: 600, yoyo: true, repeat: -1 });
  }
  add(x: number, y: number, w: number, h: number, cb: () => void) {
    const zone = this.scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    const i = this.items.length;
    zone.on('pointerdown', () => {
      if (!this.enabled) return;
      this.idx = i;
      this.draw();
      cb();
    });
    this.items.push({ x, y, w, h, cb, zone });
    if (i === 0) this.draw();
    return i;
  }
  remove(i: number) {
    const it = this.items[i];
    if (!it) return;
    it.zone.disableInteractive();
    it.w = 0;
    if (this.idx === i) {
      const next = this.items.findIndex((n) => n.w > 0);
      this.idx = Math.max(0, next);
    }
    this.draw();
  }
  focus(i: number) {
    this.idx = i;
    this.draw();
  }
  clear() {
    this.items.forEach((i) => i.zone.destroy());
    this.items = [];
    this.idx = 0;
    this.ring.clear();
  }
  private draw() {
    const it = this.items[this.idx];
    this.ring.clear();
    if (!it || it.w === 0) return;
    this.ring.lineStyle(6, 0xf2b05a, 1);
    this.ring.strokeRoundedRect(it.x - it.w / 2 - 6, it.y - it.h / 2 - 6, it.w + 12, it.h + 12, 20);
    this.ring.lineStyle(2, 0xfffaf0, 1);
    this.ring.strokeRoundedRect(it.x - it.w / 2 - 6, it.y - it.h / 2 - 6, it.w + 12, it.h + 12, 20);
    this.onFocus?.(this.idx);
  }
  private move(dx: number, dy: number) {
    const cur = this.items[this.idx];
    if (!cur) return;
    let best = -1;
    let bestScore = Infinity;
    this.items.forEach((it, i) => {
      if (i === this.idx || it.w === 0) return;
      const ox = it.x - cur.x;
      const oy = it.y - cur.y;
      const along = ox * dx + oy * dy;
      if (along < 8) return;
      const across = Math.abs(ox * dy) + Math.abs(oy * dx);
      const score = along + across * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    });
    if (best >= 0) {
      this.idx = best;
      Audio.sfx('select');
      this.draw();
    }
  }
  update() {
    if (!this.enabled) return;
    const m = controls.menu();
    if (m.left) this.move(-1, 0);
    else if (m.right) this.move(1, 0);
    else if (m.up) this.move(0, -1);
    else if (m.down) this.move(0, 1);
    if (m.ok) {
      const it = this.items[this.idx];
      if (it && it.w > 0) it.cb();
    } else if (m.back) this.onBack?.();
  }
}

/** pill-shaped text button registered with a MenuNav */
export function pillButton(scene: Phaser.Scene, nav: MenuNav, x: number, y: number, text: string, cb: () => void, tint = 0xffffff, scale = 0.8) {
  const img = scene.add.image(x, y, 'pill').setScale(scale).setTint(tint);
  const t = label(scene, x, y - 3, text, 30 * (scale / 0.8));
  nav.add(x, y, 300 * scale, 74 * scale, cb);
  return [img, t];
}
