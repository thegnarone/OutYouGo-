// Overlay shown when a challenge ends: bronze, silver or gold stars and any rewards.
import Phaser from 'phaser';
import { Save } from '../core/Save';
import { Audio } from '../core/Audio';
import { CHALLENGES, Difficulty, DIFFICULTY_INFO, MEDAL_NAMES } from '../config/worlds';
import { COLLECTIBLE_BY_ID } from '../config/collectibles';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

export interface ResultData {
  challenge: string;
  difficulty: Difficulty;
  medal: number;
  line: string;
  bonus: boolean;
  returnX: number;
  parent: string;
}

export class Result extends Phaser.Scene {
  private nav!: MenuNav;
  constructor() {
    super('Result');
  }
  create(data: ResultData) {
    const def = CHALLENGES[data.challenge];
    this.game.registry.set('modal', true);
    Save.setStars(def.id, data.difficulty, data.medal);
    const rewards: string[] = [];
    if (data.medal === 3 && Save.collect(def.goldReward)) rewards.push(def.goldReward);
    if (data.bonus && def.trickyBonus && Save.collect(def.trickyBonus)) rewards.push(def.trickyBonus);

    this.add.rectangle(640, 360, 1280, 720, 0x3d3028, 0.45).setInteractive();
    this.add.image(640, 360, 'panel').setScale(0.95, 1.0);
    title(this, 640, 130, `${MEDAL_NAMES[data.medal]} stars!`, 56);
    label(this, 640, 186, `${def.name}  ·  ${DIFFICULTY_INFO[data.difficulty].label}`, 24, '#a07a52');
    for (let s = 0; s < 3; s++) {
      const m = this.add.image(520 + s * 120, 290, `medal_${data.medal > s ? data.medal : 0}`).setScale(0);
      this.tweens.add({ targets: m, scale: 1.25, duration: 420, delay: 250 + s * 220, ease: 'Back.out', onStart: () => data.medal > s && Audio.sfx('star') });
    }
    label(this, 640, 386, data.line, 28, '#6b5544', { wordWrap: { width: 700 } });
    rewards.forEach((id, i) => {
      const c = COLLECTIBLE_BY_ID[id];
      const x = 640 + (i - (rewards.length - 1) / 2) * 300;
      this.add.image(x - 96, 462, `col_${id}`).setScale(0.72);
      label(this, x - 56, 450, c.name, 26).setOrigin(0, 0.5);
      label(this, x - 56, 478, 'New find for the treasure box!', 18, '#a07a52').setOrigin(0, 0.5);
    });
    if (!rewards.length && data.medal < 3) label(this, 640, 456, 'Gold stars unlock a special find.', 22, '#a07a52');
    Audio.sfx('cheer');

    this.nav = new MenuNav(this);
    const back = () => {
      this.game.registry.set('modal', false);
      this.scene.stop(data.parent);
      this.scene.start('Space', { x: data.returnX });
    };
    pillButton(this, this.nav, 500, 570, 'Play again', () => {
      this.game.registry.set('modal', false);
      this.scene.stop(data.parent);
      this.scene.start(def.scene, { difficulty: data.difficulty, returnX: data.returnX });
    }, 0xffffff, 0.8);
    pillButton(this, this.nav, 790, 570, 'Done', back, 0xf6e7b8, 0.8);
    this.nav.focus(1);
    this.nav.onBack = back;
  }
  update() {
    this.nav.update();
  }
}
