// The calm end of a session: Mom has called everyone in for dinner.
import Phaser from 'phaser';
import { Save } from '../core/Save';
import { COLLECTIBLES, STICKERS } from '../config/collectibles';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

export class EndCard extends Phaser.Scene {
  private nav!: MenuNav;
  constructor() {
    super('EndCard');
  }
  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x3d3028, 0.5).setInteractive().setAlpha(0);
    const all = this.add.container(0, 30).setAlpha(0);
    all.add(this.add.image(640, 330, 'panel').setScale(0.98, 1.0));
    all.add(title(this, 640, 110, 'What a day!', 60));
    all.add(label(this, 640, 170, 'Time for dinner, a bath, and a story.', 28, '#6b5544'));
    const today = Save.today.slice(-10);
    if (today.length) {
      all.add(label(this, 640, 232, "Today's finds", 24, '#a07a52'));
      today.forEach((id, i) => {
        const x = 640 + (i - (today.length - 1) / 2) * 78;
        all.add(this.add.image(x, 296, `col_${id}`).setScale(0.68));
      });
    } else all.add(label(this, 640, 280, 'Tomorrow there will be more to find.', 26, '#a07a52'));
    const stickers = STICKERS.filter((s) => Save.hasSticker(s.id));
    stickers.forEach((s, i) => all.add(this.add.image(640 + (i - (stickers.length - 1) / 2) * 84, 400, `stk_${s.id}`).setScale(0.66)));
    all.add(label(this, 640, 468, `${Save.count()} of ${COLLECTIBLES.length} treasures at home   ·   ${stickers.length} of ${STICKERS.length} stickers`, 24, '#6b5544'));
    this.tweens.add({ targets: all, alpha: 1, y: 0, duration: 700, ease: 'Cubic.out' });

    this.nav = new MenuNav(this);
    const [img, t] = pillButton(this, this.nav, 640, 560, 'Play another day', () => {
      this.game.registry.set('dinner', false);
      this.game.registry.set('dogWith', false);
      this.game.registry.set('modal', false);
      Save.today = [];
      this.scene.stop('House');
      this.scene.start('House', { from: 'title' });
    }, 0xf6e7b8, 0.9);
    all.add([img, t]);
  }
  update() {
    this.nav.update();
  }
}
