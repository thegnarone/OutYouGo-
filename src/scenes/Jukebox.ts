// A song player: every piece of music in the game on one page, one button each.
// Open it from the title screen ("Songs") or with ?songs in the address.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { MenuNav, pillButton, KID_FONT, ensureCrayon, paper } from '../ui/widgets';

const LIST: [string, string, string][] = [
  ['title', 'Title', 'setting out'],
  ['home', 'Home', 'the house'],
  ['bedroom', "Boys' room", 'and Sock Match'],
  ['kitchen', 'Pancake Flip', 'kitchen rag'],
  ['fort', 'Blanket fort', 'hushed'],
  ['race', 'Car races', 'ramp and track'],
  ['yard', 'Back yard', 'daytime'],
  ['dusk', 'Dusk', 'evening lullaby'],
  ['dogs', 'Dog course', 'bouncy reel'],
  ['space', 'The Moon', 'floating'],
  ['chase', 'Space challenges', 'racing'],
  ['cowboy', 'Wild West', 'trail song'],
  ['pirate', 'Open sea', 'sailing jig'],
  ['port', 'Peanut Port', 'market'],
  ['battle', 'Sea battle', 'war dance'],
];

export class Jukebox extends Phaser.Scene {
  private nav!: MenuNav;
  constructor() {
    super('Jukebox');
  }
  create() {
    this.game.registry.set('modal', true);
    ensureCrayon(this);
    this.cameras.main.setBackgroundColor('#3a5a7a');
    paper(this, 1200, 660).setPosition(640, 360);
    this.add.text(640, 76, 'Songs', { fontFamily: KID_FONT, fontSize: '64px', color: '#4a3a6a' }).setOrigin(0.5);
    const now = this.add.text(640, 128, 'Tap a song to hear it', { fontFamily: KID_FONT, fontSize: '30px', color: '#a07a52' }).setOrigin(0.5);
    this.nav = new MenuNav(this, 20);
    LIST.forEach(([mood, name, sub], i) => {
      const x = 250 + (i % 3) * 390;
      const y = 206 + Math.floor(i / 3) * 86;
      pillButton(this, this.nav, x, y - 12, name, () => {
        Audio.unlock();
        Audio.setMood('none');
        Audio.setMood(mood as any);
        Audio.skipIntro();
        now.setText(`Now playing: ${name}`);
      }, 0xffffff, 0.74);
      this.add.text(x, y + 30, sub, { fontFamily: KID_FONT, fontSize: '21px', color: '#a07a52' }).setOrigin(0.5);
    });
    pillButton(this, this.nav, 500, 644, 'Stop', () => {
      Audio.setMood('none');
      now.setText('Tap a song to hear it');
    }, 0xf6c0b0, 0.7);
    pillButton(this, this.nav, 780, 644, 'Back to the game', () => this.scene.start('Title'), 0xf6e08a, 0.7);
    this.nav.onBack = () => this.scene.start('Title');
  }
  update() {
    this.nav.update();
  }
}
