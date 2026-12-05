// Overlay: the kids' pockets. Everything they have picked up is in here, along with the
// things they can use (bubble wand, dog biscuit, paper plane). Tap a find to hear about
// it; tap a thing to use and press "Use it" to play with it right away.
import Phaser from 'phaser';
import { Save } from '../core/Save';
import { Audio } from '../core/Audio';
import { COLLECTIBLES, STICKERS } from '../config/collectibles';
import { ITEMS } from '../config/items';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

const DENIM = 0x4a719c;
const DENIM_DARK = 0x35557a;
const THREAD = 0xf0c27a;

/** a dashed line of orange thread, like the seams on jeans */
function stitch(g: Phaser.GameObjects.Graphics, pts: [number, number][], dash = 12, gap = 8) {
  g.lineStyle(3, THREAD, 0.95);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d < len; d += dash + gap) {
      const a = d / len;
      const b = Math.min(1, (d + dash) / len);
      g.lineBetween(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
    }
  }
}

export class Pockets extends Phaser.Scene {
  private nav!: MenuNav;
  private parentKey = 'Yard';
  private big!: Phaser.GameObjects.Image;
  private nameT!: Phaser.GameObjects.Text;
  private factT!: Phaser.GameObjects.Text;
  private useBtn!: Phaser.GameObjects.GameObject[];
  private ring!: Phaser.GameObjects.Graphics;
  private picked = '';
  private itemSpots: Record<string, { x: number; y: number }> = {};

  constructor() {
    super('Pockets');
  }

  create(data: { parent: string }) {
    this.parentKey = data.parent;
    this.add.rectangle(640, 360, 1280, 720, 0x241c2a, 0.62).setInteractive();
    const g = this.add.graphics();
    // the jeans: a big denim panel with seams, and a patch pocket on the left
    g.fillStyle(0x1c1622, 0.35);
    g.fillRoundedRect(46, 40, 1196, 656, 36);
    g.fillStyle(DENIM, 1);
    g.fillRoundedRect(40, 30, 1196, 656, 36);
    // weave: faint diagonal threads
    g.lineStyle(1, 0xffffff, 0.05);
    for (let x = -600; x < 1300; x += 9) g.lineBetween(Math.max(44, x), x < 44 ? 34 + (44 - x) : 34, Math.min(1232, x + 650), Math.min(682, 34 + (Math.min(1232, x + 650) - x)));
    g.lineStyle(4, DENIM_DARK, 1);
    g.strokeRoundedRect(40, 30, 1196, 656, 36);
    stitch(g, [[62, 52], [1214, 52], [1214, 664], [62, 664], [62, 52]]);
    // the pocket itself
    g.fillStyle(DENIM_DARK, 0.55);
    g.fillRoundedRect(76, 232, 744, 420, { tl: 10, tr: 10, bl: 70, br: 70 });
    g.lineStyle(3, 0x2c4868, 0.9);
    g.strokeRoundedRect(76, 232, 744, 420, { tl: 10, tr: 10, bl: 70, br: 70 });
    stitch(g, [[90, 246], [806, 246]]);
    stitch(g, [[90, 258], [90, 590]]);
    stitch(g, [[806, 258], [806, 590]]);
    // copper rivets at the pocket corners
    for (const x of [84, 812]) {
      g.fillStyle(0x8a5a34, 1);
      g.fillCircle(x, 240, 9);
      g.fillStyle(0xe2a56a, 1);
      g.fillCircle(x - 2, 238, 5);
    }

    title(this, 448, 80, 'My Pockets', 44, '#fdf3dc');
    const stickers = STICKERS.filter((s) => Save.hasSticker(s.id)).length;
    label(this, 448, 126, `${Save.count()} of ${COLLECTIBLES.length} finds   •   ${stickers} of ${STICKERS.length} stickers`, 22, '#d5e2f0');

    this.nav = new MenuNav(this);
    this.ring = this.add.graphics();

    // ---- things to use, along the top like the stuff that never leaves a kid's pocket
    label(this, 110, 186, 'Things to use', 24, '#fdf3dc').setOrigin(0, 0.5);
    ITEMS.forEach((it, i) => {
      const x = 330 + i * 110;
      const y = 186;
      const pg = this.add.graphics();
      pg.fillStyle(0x1c1622, 0.25);
      pg.fillCircle(x + 2, y + 4, 44);
      pg.fillStyle(0xfdf6e3, 1);
      pg.fillCircle(x, y, 44);
      pg.lineStyle(3, 0xd9c7a3, 1);
      pg.strokeCircle(x, y, 44);
      this.add.image(x, y, `itm_${it.id}`).setScale(0.58);
      this.itemSpots[it.id] = { x, y };
      this.nav.add(x, y, 92, 92, () => this.showItem(it.id, true));
    });

    // ---- finds, loose in the pocket
    // every find has to fit inside the pocket, however many there are
    const cols = 10;
    const rows = Math.ceil(COLLECTIBLES.length / cols);
    const cell = Math.min(72, Math.floor(316 / Math.max(1, rows - 1)));
    const half = Math.round(cell * 0.43);
    COLLECTIBLES.forEach((c, i) => {
      const x = 448 - ((cols - 1) / 2) * cell + (i % cols) * cell;
      const y = 292 + Math.floor(i / cols) * cell;
      const found = Save.has(c.id);
      const sg = this.add.graphics();
      sg.fillStyle(found ? 0xfdf6e3 : 0x2c4868, found ? 0.95 : 0.55);
      sg.fillRoundedRect(x - half, y - half, half * 2, half * 2, 14);
      const img = this.add.image(x, y, found ? `col_${c.id}` : 'col_unknown');
      img.setScale((half * 1.62) / Math.max(img.width, img.height)).setAngle(found ? ((i * 37) % 17) - 8 : 0);
      if (!found) img.setAlpha(0.35);
      if (found && c.rare) this.add.image(x + half - 6, y - half + 6, 'p_star').setScale(0.6);
      this.nav.add(x, y, cell - 4, cell - 4, () => this.showFind(i, true));
    });

    // ---- a note pinned on the right with the details
    const ng = this.add.graphics();
    ng.fillStyle(0x1c1622, 0.3);
    ng.fillRoundedRect(862, 86, 340, 520, 14);
    ng.fillStyle(0xfdf6e3, 1);
    ng.fillRoundedRect(856, 78, 340, 520, 14);
    ng.fillStyle(0xc9564a, 1);
    ng.fillCircle(1026, 78, 10);
    this.big = this.add.image(1026, 210, 'col_unknown');
    this.nameT = title(this, 1026, 340, '', 32);
    this.factT = label(this, 1026, 372, '', 24, '#6b5544', { wordWrap: { width: 290 }, lineSpacing: 4 }).setOrigin(0.5, 0);
    this.useBtn = pillButton(this, this.nav, 1026, 546, 'Use it', () => this.useNow(), 0xf6d88a, 0.8);
    pillButton(this, this.nav, 1026, 646, 'Back to playing', () => this.close(), 0xfdf6e3, 0.8);
    this.time.delayedCall(250, () => {
      this.nav.onBack = () => this.close();
      this.input.keyboard?.on('keydown-I', () => this.close());
    });
    this.showItem(Save.data.item || ITEMS[0].id, false);
  }

  private detail(icon: string, name: string, text: string, click: boolean) {
    this.big.setTexture(icon);
    this.big.setScale(170 / Math.max(this.big.width, this.big.height));
    this.nameT.setText(name);
    this.factT.setText(text);
    if (click) {
      Audio.sfx('select');
      this.tweens.add({ targets: this.big, angle: { from: -8, to: 0 }, duration: 300, ease: 'Back.out' });
    }
  }

  private showItem(id: string, click: boolean) {
    const it = ITEMS.find((q) => q.id === id) || ITEMS[0];
    this.picked = it.id;
    Save.setItem(it.id);
    this.detail(`itm_${it.id}`, it.name, it.text, click);
    this.useBtn.forEach((o) => (o as any).setVisible(true));
    const s = this.itemSpots[it.id];
    this.ring.clear();
    this.ring.lineStyle(6, 0xf0b848, 1);
    this.ring.strokeCircle(s.x, s.y, 48);
  }

  private showFind(i: number, click: boolean) {
    const c = COLLECTIBLES[i];
    const found = Save.has(c.id);
    this.picked = '';
    this.detail(found ? `col_${c.id}` : 'col_unknown', found ? c.name : '???', found ? c.fact : 'Still out there somewhere. Keep exploring!', click);
    this.useBtn.forEach((o) => (o as any).setVisible(false));
  }

  private useNow() {
    if (!this.picked) return;
    // the world wakes up on the next frame; use the item once it has
    this.scene.get(this.parentKey).events.once('resume', () => this.game.events.emit('useItem'));
    this.close();
  }

  private close() {
    this.game.registry.set('modal', false);
    this.scene.resume(this.parentKey);
    this.scene.stop();
  }

  update() {
    this.nav.update();
  }
}
