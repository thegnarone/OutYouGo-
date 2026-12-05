// Shared UI bits: text styles, speech bubbles, and keyboard/gamepad/touch menu focus.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { ART } from '../art/pixel';

export const FONT = ART.pixel ? '"Pixelify Sans", "Patrick Hand", "Trebuchet MS", sans-serif' : '"Patrick Hand", "Comic Sans MS", "Chalkboard SE", sans-serif';
export const TITLE_FONT = ART.pixel ? '"Pixelify Sans", "Fredoka", "Trebuchet MS", sans-serif' : '"Fredoka", "Patrick Hand", "Trebuchet MS", sans-serif';
export const INK = '#5a4636';
export const KID_FONT = '"Gochi Hand", "Patrick Hand", "Comic Sans MS", sans-serif';

/** the crayon-and-paper pieces, with plain stand-ins when the artwork is switched off */
export function ensureCrayon(scene: Phaser.Scene) {
  const T = scene.textures;
  const mk = (key: string, w: number, h: number, fill: string, edge: string, r: number) => {
    if (T.exists(key)) return;
    const t = T.createCanvas(key, w, h)!;
    const c = t.getContext();
    c.fillStyle = fill;
    c.strokeStyle = edge;
    c.lineWidth = Math.max(4, w * 0.05);
    c.beginPath();
    (c as any).roundRect(c.lineWidth, c.lineWidth, w - c.lineWidth * 2, h - c.lineWidth * 2, r);
    c.fill();
    c.stroke();
    t.refresh();
  };
  for (const k of ['ui_btn', 'ui_btn_pause', 'ui_btn_sound', 'ui_btn_mute', 'ui_btn_full', 'ui_stick']) mk(k, 128, 128, '#fffaf0', '#e2a04a', 64);
  mk('ui_btn_jump', 160, 160, '#bfe0f6', '#3a62b0', 80);
  mk('ui_btn_act', 168, 168, '#f6e08a', '#c8443a', 84);
  mk('ui_btn_heart', 112, 112, '#f6c0d0', '#c8443a', 56);
  mk('ui_knob', 84, 84, '#f6d84a', '#e2903a', 42);
  mk('ui_star', 160, 160, '#f6d84a', '#e2903a', 80);
  mk('ui_bubble', 320, 180, '#fffaf0', '#6a4a36', 30);
  mk('ui_banner', 620, 170, '#fffaf0', '#c8443a', 20);
  mk('ui_map', 900, 506, '#f6ecd9', '#c9a36b', 10);
}

/** a sheet of cream paper with a crayon edge, any size */
export function paper(scene: Phaser.Scene, w: number, h: number, k = 0.55) {
  ensureCrayon(scene);
  return scene.add.nineslice(0, 0, 'ui_bubble', undefined, Math.max(100, w / k), Math.max(100, h / k), 46, 46, 46, 46).setScale(k);
}

/** hand-drawn wobble: things redrawn a little differently a few times a second, like a flip-book */
export function boil(scene: Phaser.Scene, items: () => Phaser.GameObjects.Image[], amount = 1) {
  return scene.time.addEvent({
    delay: 190,
    loop: true,
    callback: () => {
      for (const o of items()) if (o.active && o.visible) o.setAngle((Math.random() - 0.5) * 4.4 * amount);
    },
  });
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size = 28, color = INK, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', ...extra }).setOrigin(0.5);
}
/** a little paper tag for names on furniture and doorways: dark ink, easy to read on wallpaper */
export function signTag(scene: Phaser.Scene, x: number, y: number, text: string, size = 24) {
  return scene.add
    .text(x, y, text, { fontFamily: KID_FONT, fontSize: `${size}px`, color: '#4a3a2a', backgroundColor: '#fbf1d8', padding: { x: 10, y: 3 }, align: 'center' })
    .setOrigin(0.5)
    .setAngle(((x * 7) % 5) - 2);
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
  const t = scene.add.text(0, 0, text, { fontFamily: KID_FONT, fontSize: small ? '22px' : '27px', color: INK, align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5);
  const w = Math.max(70, t.width + 36);
  const h = t.height + 24;
  const g = paper(scene, w + 12, h + 12, 0.5);
  const tail = scene.add.graphics();
  tail.fillStyle(0xf7efdc, 1);
  tail.fillTriangle(-11, h / 2 - 1, 11, h / 2 - 1, 2, h / 2 + 15);
  tail.lineStyle(4, 0x6a4a36, 1);
  tail.lineBetween(-11, h / 2 + 1, 2, h / 2 + 15);
  tail.lineBetween(11, h / 2 + 1, 2, h / 2 + 15);
  const cont = scene.add.container(x, y - h / 2 - 14, [g, tail, t]).setDepth(80).setScale(0.3).setAngle(Phaser.Math.Between(-2, 2));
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
