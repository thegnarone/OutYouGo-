// Overlay: pick a difficulty for a challenge. Difficulty is chosen per challenge.
import Phaser from 'phaser';
import { Save } from '../core/Save';
import { Audio } from '../core/Audio';
import { CHALLENGES, DIFFICULTIES, DIFFICULTY_INFO } from '../config/worlds';
import { label, title, MenuNav, pillButton } from '../ui/widgets';
import { num } from '../art/paint';

export class Picker extends Phaser.Scene {
  private nav!: MenuNav;
  private parentKey = 'Space';
  constructor() {
    super('Picker');
  }
  create(data: { challenge: string; returnX: number; parent: string }) {
    this.parentKey = data.parent;
    const def = CHALLENGES[data.challenge];
    this.add.rectangle(640, 360, 1280, 720, 0x3d3028, 0.45).setInteractive();
    this.add.image(640, 360, 'panel').setScale(1.2, 1.08);
    title(this, 640, 100, def.name, 54);
    label(this, 640, 152, def.blurb, 26, '#6b5544');
    this.nav = new MenuNav(this);
    DIFFICULTIES.forEach((d, i) => {
      const info = DIFFICULTY_INFO[d];
      const x = 205 + i * 290;
      const y = 370;
      this.add.image(x, y, 'card').setScale(0.95, 1).setTint(num(info.color)).setAlpha(0.95);
      this.add.image(x, y, 'card').setScale(0.86, 0.92).setAlpha(0.55);
      title(this, x, y - 98, info.label, 40);
      label(this, x, y - 40, info.blurb, 21, '#6b5544', { wordWrap: { width: 196 } });
      const best = Save.getStars(def.id, d);
      for (let s = 0; s < 3; s++) this.add.image(x - 54 + s * 54, y + 50, `medal_${best > s ? best : 0}`).setScale(0.6);
      label(this, x, y + 108, best ? 'Best so far' : 'Not tried yet', 20, '#a07a52');
      this.nav.add(x, y, 236, 300, () => {
        Audio.sfx('select');
        this.game.registry.set('modal', false);
        this.scene.stop(this.parentKey);
        this.scene.start(def.scene, { difficulty: d, returnX: data.returnX });
      });
    });
    pillButton(this, this.nav, 640, 600, 'Not now', () => this.close(), 0xffffff, 0.7);
    this.nav.onBack = () => this.close();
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
