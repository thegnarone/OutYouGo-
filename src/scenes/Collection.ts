// Overlay for the home displays: bug jars, rock shelf, treasure box and the sticker book.
// Pick a find to see it up close with a kid-friendly fact.
import Phaser from 'phaser';
import { Save } from '../core/Save';
import { Audio } from '../core/Audio';
import { COLLECTIBLES, displayOf, DISPLAY_TITLES, Display, STICKERS } from '../config/collectibles';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

interface Entry {
  icon: string;
  name: string;
  text: string;
  found: boolean;
  rare?: boolean;
}

export class Collection extends Phaser.Scene {
  private nav!: MenuNav;
  private parentKey = 'House';
  private big!: Phaser.GameObjects.Image;
  private nameT!: Phaser.GameObjects.Text;
  private factT!: Phaser.GameObjects.Text;
  private entries: Entry[] = [];

  constructor() {
    super('Collection');
  }

  create(data: { kind: Display | 'stickers'; parent: string }) {
    this.parentKey = data.parent;
    this.add.rectangle(640, 360, 1280, 720, 0x3d3028, 0.45).setInteractive();
    this.add.image(640, 360, 'panel').setScale(1.24, 1.1);
    const stickers = data.kind === 'stickers';
    this.entries = stickers
      ? STICKERS.map((s) => ({ icon: Save.hasSticker(s.id) ? `stk_${s.id}` : 'stk_unknown', name: s.name, text: s.how, found: Save.hasSticker(s.id) }))
      : COLLECTIBLES.filter((c) => displayOf(c) === data.kind).map((c) => ({ icon: Save.has(c.id) ? `col_${c.id}` : 'col_unknown', name: c.name, text: c.fact, found: Save.has(c.id), rare: c.rare }));
    const got = this.entries.filter((e) => e.found).length;
    title(this, 640, 92, stickers ? 'Sticker Book' : DISPLAY_TITLES[data.kind as Display], 50);
    label(this, 640, 140, `${got} of ${this.entries.length} found`, 24, '#a07a52');

    this.nav = new MenuNav(this);
    const cols = this.entries.length > 8 ? 5 : 4;
    const cell = this.entries.length > 8 ? 104 : 116;
    const gx = 150;
    const gy = 232;
    this.entries.forEach((e, i) => {
      const x = gx + (i % cols) * cell;
      const y = gy + Math.floor(i / cols) * cell;
      this.add.image(x, y, 'slot').setScale(cell / 128);
      const img = this.add.image(x, y, e.icon);
      img.setScale((cell - 34) / Math.max(img.width, img.height));
      if (!e.found) img.setAlpha(0.7);
      if (e.found && e.rare) this.add.image(x + cell / 2 - 22, y - cell / 2 + 22, 'p_star').setScale(0.9);
      this.nav.add(x, y, cell - 16, cell - 16, () => this.show(i, true));
    });

    // detail side
    this.add.image(940, 290, 'slot').setScale(2.1);
    this.big = this.add.image(940, 290, 'col_unknown');
    this.nameT = title(this, 940, 446, '', 34);
    this.factT = label(this, 940, 500, '', 25, '#6b5544', { wordWrap: { width: 400 }, lineSpacing: 4 }).setOrigin(0.5, 0);
    this.nav.onFocus = (i) => i < this.entries.length && this.show(i, false);
    pillButton(this, this.nav, 320, 620, 'Done', () => this.close(), 0xf6e7b8, 0.8);
    this.nav.onBack = () => this.close();
    this.show(0, false);
  }

  private show(i: number, click: boolean) {
    const e = this.entries[i];
    if (!e) return;
    this.big.setTexture(e.icon);
    this.big.setScale(190 / Math.max(this.big.width, this.big.height));
    this.nameT.setText(e.found ? e.name : '???');
    this.factT.setText(e.found ? e.text : e.icon.startsWith('stk') ? e.text : 'Still out there somewhere. Keep exploring!');
    if (click) {
      Audio.sfx('select');
      this.tweens.add({ targets: this.big, angle: { from: -8, to: 0 }, duration: 300, ease: 'Back.out' });
    }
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
