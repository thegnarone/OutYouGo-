import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

export class Title extends Phaser.Scene {
  private nav!: MenuNav;
  private started = false;
  constructor() {
    super('Title');
  }
  create() {
    this.started = false;
    this.game.registry.set('modal', true);
    this.add.image(640, 360, 'sky_day');
    this.add.tileSprite(640, 470, 1280, 380, 'hills').setAlpha(0.9);
    this.add.tileSprite(640, 500, 1280, 440, 'trees_far').setAlpha(0.85);
    this.add.tileSprite(640, 640, 1280, 330, 'grass');
    this.add.image(160, 420, 'cloud').setAlpha(0.8);
    this.add.image(1080, 150, 'cloud').setAlpha(0.7).setScale(0.8);

    const t = title(this, 640, 170, 'Out You Go!', 120, '#7a4a32');
    t.setStroke('#fdf6e3', 14).setShadow(0, 6, 'rgba(90,60,40,0.25)', 8, true, false);
    this.tweens.add({ targets: t, y: 178, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    label(this, 640, 262, 'A backyard adventure for two', 34, '#7a5a42');

    const kid = this.add.sprite(560, 520, 'kid').setOrigin(0.5, 0.944).setScale(1.5).play('kid_idle');
    const tod = this.add.sprite(470, 520, 'toddler').setOrigin(0.5, 0.93).setScale(1.5).play('toddler_cheer');
    const dog = this.add.sprite(720, 520, 'dog').setOrigin(0.5, 116 / 130).setScale(1.5).play('dog_idle');
    void kid; void tod; void dog;
    this.add.image(920, 520, 'box_rocket').setOrigin(0.5, 1).setScale(0.9).setAngle(6);

    this.nav = new MenuNav(this);
    pillButton(this, this.nav, 640, 590, Save.count() || Save.flag('intro') ? 'Keep playing' : 'Play', () => this.begin(), 0xf6e7b8, 1);
    if (Save.count() || Save.flag('intro')) {
      pillButton(this, this.nav, 1120, 590, 'Start over', () => {
        Save.reset();
        this.begin();
      }, 0xffffff, 0.55);
    }
    const help = [
      'Player 1:  A / D move   W or Space jump   Shift run   E touch things   Q hold hands',
      'Player 2:  press Enter to join   Arrows move   Enter touch things',
      'Gamepads and touch screens work too',
    ];
    label(this, 640, 680, help.join('\n'), 18, '#6b5544', { align: 'center', lineSpacing: 0 }).setAlpha(0.85);
  }
  private begin() {
    if (this.started) return;
    this.started = true;
    Audio.unlock();
    Audio.sfx('select');
    this.game.registry.set('dogWith', false);
    this.game.registry.set('dinner', false);
    this.cameras.main.fadeOut(500, 246, 236, 217);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.game.registry.set('modal', false);
      this.scene.start('House', { from: 'title' });
    });
  }
  update() {
    this.nav.update();
    void controls;
  }
}
