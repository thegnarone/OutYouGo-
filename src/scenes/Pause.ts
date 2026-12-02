// Overlay: pause menu with the controls on one card.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLES } from '../config/collectibles';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

export const CONTROL_ROWS: [string, string, string][] = [
  ['Move', 'A  D', 'Arrows'],
  ['Jump', 'W or Space', 'Up'],
  ['Sprint', 'Shift', 'Right Shift'],
  ['Touch / pick up / pet', 'E', 'Enter'],
  ['Hold hands', 'Q', '/'],
  ['Whistle for the dog', 'E with nothing near', 'Enter'],
];

/** draws the controls table; returns nothing, positions are centred on x */
export function controlsCard(scene: Phaser.Scene, x: number, y: number, size = 22) {
  const col = [x - 250, x + 10, x + 230];
  label(scene, col[1], y, 'Player 1', size, '#a07a52');
  label(scene, col[2], y, 'Player 2', size, '#a07a52');
  CONTROL_ROWS.forEach(([what, a, b], i) => {
    const yy = y + (i + 1) * (size + 12);
    label(scene, col[0], yy, what, size, '#5a4636').setOrigin(0, 0.5).setX(col[0] - 110);
    label(scene, col[1], yy, a, size, '#6b5544');
    label(scene, col[2], yy, b, size, '#6b5544');
  });
  label(scene, x, y + 7 * (size + 12) + 6, 'Player 2 joins with Enter. Gamepads work too: A jump, X touch, B sprint, Y hold hands.', size - 4, '#8a6f58');
}

export class Pause extends Phaser.Scene {
  private nav!: MenuNav;
  private parentKey = 'Yard';
  constructor() {
    super('Pause');
  }
  create(data: { parent: string }) {
    this.parentKey = data.parent;
    this.add.rectangle(640, 360, 1280, 720, 0x2a2030, 0.6).setInteractive();
    this.add.image(640, 350, 'panel').setScale(1.12, 1.06);
    title(this, 640, 96, 'Paused', 52);
    label(this, 640, 146, `${Save.count()} of ${COLLECTIBLES.length} finds so far`, 24, '#a07a52');
    controlsCard(this, 640, 196, 22);
    this.nav = new MenuNav(this);
    pillButton(this, this.nav, 400, 590, 'Keep playing', () => this.close(), 0xf6e7b8, 0.85);
    const snd = pillButton(this, this.nav, 680, 590, Audio.muted ? 'Sound: off' : 'Sound: on', () => {
      Audio.unlock();
      Audio.setMuted(!Audio.muted);
      (snd[1] as Phaser.GameObjects.Text).setText(Audio.muted ? 'Sound: off' : 'Sound: on');
      this.game.events.emit('muted');
    }, 0xffffff, 0.7);
    pillButton(this, this.nav, 930, 590, 'Title screen', () => {
      this.game.registry.set('modal', false);
      this.scene.stop(this.parentKey);
      this.scene.start('Title');
    }, 0xffffff, 0.7);
    // the key that opened the menu must not close it again in the same breath
    this.time.delayedCall(250, () => {
      this.nav.onBack = () => this.close();
      this.input.keyboard?.on('keydown-P', () => this.close());
    });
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
