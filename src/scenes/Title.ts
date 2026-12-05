import Phaser from 'phaser';
import { ART } from '../art/pixel';
import { paintCamera } from '../fx/PaintFX';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, title, MenuNav, pillButton } from '../ui/widgets';
import { dogOrigin } from '../art/characters';

export class Title extends Phaser.Scene {
  private nav!: MenuNav;
  private started = false;
  constructor() {
    super('Title');
  }
  create() {
    if (!ART.pixel) paintCamera(this);
    this.started = false;
    this.game.registry.set('modal', true);
    Audio.setMood('title');
    this.add.image(640, 360, 'sky_day');
    this.add.tileSprite(640, 470, 1280, 380, 'hills').setAlpha(0.9);
    this.add.tileSprite(640, 500, 1280, 440, 'trees_far').setAlpha(0.85);
    this.add.tileSprite(640, 640, 1280, 330, 'grass');
    this.add.image(160, 420, 'cloud').setAlpha(0.8);
    this.add.image(1080, 150, 'cloud').setAlpha(0.7).setScale(0.8);

    const t = title(this, 640, 170, 'Out You Go!', 120, '#7a4a32');
    t.setStroke('#fdf6e3', 14).setShadow(0, 6, 'rgba(90,60,40,0.25)', 8, true, false);
    this.tweens.add({ targets: t, y: 178, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    label(this, 640, 262, 'A backyard adventure for two', 34, '#5a3a26', { stroke: '#fdf6e3', strokeThickness: 7 });

    const kid = this.add.sprite(560, 520, 'kid').setOrigin(0.5, 164 / 176).setScale(1.5).play('kid_idle');
    const tod = this.add.sprite(470, 520, 'toddler').setOrigin(0.5, 118 / 128).setScale(1.5).play('toddler_cheer');
    const dog = this.add.sprite(720, 520, 'dog').setOrigin(0.5, dogOrigin(this, 'dog')[1]).setScale(1.5).play('dog_idle');
    void kid; void tod; void dog;
    this.add.image(920, 520, 'box_rocket').setOrigin(0.5, 1).setScale(0.9).setAngle(6);

    if (new URLSearchParams(location.search).has('songs') && !this.game.registry.get('songsShown')) {
      this.game.registry.set('songsShown', true);
      this.scene.start('Jukebox');
      return;
    }
    this.nav = new MenuNav(this);
    pillButton(this, this.nav, 640, 590, Save.count() || Save.flag('intro') ? 'Keep playing' : 'Play', () => this.begin(), 0xf6e7b8, 1);
    pillButton(this, this.nav, 160, 590, 'Songs', () => this.scene.start('Jukebox'), 0xffffff, 0.55);
    if (Save.count() || Save.flag('intro')) {
      pillButton(this, this.nav, 1120, 590, 'Start over', () => {
        Save.reset();
        this.begin();
      }, 0xffffff, 0.55);
    }
    const hg = this.add.graphics();
    hg.fillStyle(0xfffaf0, 0.72);
    hg.fillRoundedRect(250, 640, 780, 64, 18);
    // a phone or tablet gets touch tips, not keyboard keys
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (coarse) {
      label(this, 640, 660, 'Hold and drag on the left to walk.  Push far to run.', 24, '#5a4636');
      label(this, 640, 688, 'The big button on the right does whatever is close by.', 20, '#7a5f4a');
    } else {
      label(this, 640, 660, 'A D move    Space jump    Shift sprint    E touch things    Q hold hands', 21, '#5a4636');
      label(this, 640, 686, 'Player 2 joins with Enter.  Esc or P shows all the controls.  Gamepads and touch work too.', 17, '#7a5f4a');
    }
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
    this.nav?.update();
    void controls;
  }
}
