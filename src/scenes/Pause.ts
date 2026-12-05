// Overlay: pause menu with the controls on one card.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLES } from '../config/collectibles';
import { label, MenuNav, pillButton, KID_FONT, ensureCrayon, boil } from '../ui/widgets';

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
    ensureCrayon(this);
    this.add.image(640, 350, 'panel').setScale(1.12, 1.06);
    this.add.text(640, 126, 'Our Adventure Map', { fontFamily: KID_FONT, fontSize: '46px', color: '#4a3a6a' }).setOrigin(0.5).setAngle(-1.5);
    // the boys' own crayon map, with a star on the place they are right now
    const MX = 640;
    const MY = 338;
    const K = 0.66;
    const map = this.add.image(MX, MY, 'ui_map').setScale(K).setAngle(-1);
    const at = (fx: number, fy: number): [number, number] => [MX + (fx - 0.5) * 900 * K, MY + (fy - 0.5) * 506 * K];
    const SPOTS: Record<string, { p: [number, number]; name: string }> = {
      House: { p: [0.1, 0.3], name: 'Home' },
      Bedroom: { p: [0.3, 0.7], name: 'Our room' },
      Yard: { p: [0.53, 0.42], name: 'Back yard' },
      Space: { p: [0.74, 0.24], name: 'The Moon' },
      Cowboy: { p: [0.9, 0.5], name: 'Wild West' },
      Sea: { p: [0.66, 0.8], name: 'Pirate Sea' },
    };
    const been = (k: string) => k === 'House' || k === 'Yard' || k === this.parentKey || Save.flag(`been_${k}`);
    // the map has no sea on it, so the boys add one in crayon in the empty corner
    const [sx, sy] = at(...SPOTS.Sea.p);
    const sea = this.add.graphics();
    sea.fillStyle(0x7fb6e0, 0.85).fillEllipse(sx, sy - 6, 150, 62);
    sea.lineStyle(3, 0x2f6fb0, 0.9);
    for (let r = 0; r < 3; r++) {
      sea.beginPath();
      for (let j = 0; j <= 12; j++) sea.lineTo(sx - 58 + j * 9.6 + r * 4, sy - 20 + r * 13 + Math.sin(j * 1.4 + r) * 3.5);
      sea.strokePath();
    }
    sea.fillStyle(0x8a5a34, 1).fillTriangle(sx - 24, sy - 22, sx + 26, sy - 22, sx + 16, sy - 8).fillRect(sx - 18, sy - 22, 38, 4);
    sea.lineStyle(3, 0x5a3a22, 1).lineBetween(sx, sy - 22, sx, sy - 62);
    sea.fillStyle(0xfdf6e3, 1).fillTriangle(sx + 2, sy - 60, sx + 2, sy - 26, sx + 26, sy - 28);
    sea.fillStyle(0xc8443a, 1).fillTriangle(sx, sy - 62, sx - 12, sy - 58, sx, sy - 54);
    const left = MX - 280;
    const right = MX + 280;
    Object.entries(SPOTS).forEach(([k, sp], i) => {
      const [x, y] = at(...sp.p);
      const tag = this.add.text(x, k === 'Sea' ? y + 30 : y + 62, been(k) ? sp.name : '???', { fontFamily: KID_FONT, fontSize: '24px', color: '#4a3a6a', backgroundColor: '#fff6dc', padding: { x: 8, y: 2 } }).setOrigin(0.5).setAngle([-4, 3, -2, 4, -3, 2][i]);
      void tag;
      if (k === this.parentKey) {
        const star = this.add.image(x, y - 50, 'ui_star').setDisplaySize(74, 74);
        this.tweens.add({ targets: star, y: y - 64, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        boil(this, () => [star, map], 0.5);
        this.add.text(Phaser.Math.Clamp(x, left + 70, right - 70), y - 104 < MY - 150 ? y + 96 : y - 104, 'We are here!', { fontFamily: KID_FONT, fontSize: '24px', color: '#c8443a', stroke: '#fff6dc', strokeThickness: 6 }).setOrigin(0.5).setAngle(-3);
      }
    });
    label(this, 640, 536, `${Save.count()} of ${COLLECTIBLES.length} treasures found`, 26, '#a07a52', { fontFamily: KID_FONT });
    // the grown-up bit: how the keys work, on a sheet that flips over the map
    const help = this.add.container(0, 0).setVisible(false);
    const before = this.children.list.length;
    this.add.image(640, 322, 'ui_bubble').setDisplaySize(880, 420);
    controlsCard(this, 660, 170, 22);
    help.add(this.children.list.slice(before));
    this.nav = new MenuNav(this);
    pillButton(this, this.nav, 330, 596, 'Keep playing', () => this.close(), 0xfff0a8, 0.85);
    const how = pillButton(this, this.nav, 590, 596, 'How to play', () => {
      help.setVisible(!help.visible);
      (how[1] as Phaser.GameObjects.Text).setText(help.visible ? 'Show map' : 'How to play');
    }, 0xffffff, 0.7);
    const snd = pillButton(this, this.nav, 810, 596, Audio.muted ? 'Sound: off' : 'Sound: on', () => {
      Audio.unlock();
      Audio.setMuted(!Audio.muted);
      (snd[1] as Phaser.GameObjects.Text).setText(Audio.muted ? 'Sound: off' : 'Sound: on');
      this.game.events.emit('muted');
    }, 0xffffff, 0.7);
    pillButton(this, this.nav, 1020, 596, 'Title', () => {
      this.game.registry.set('modal', false);
      this.scene.stop(this.parentKey);
      this.scene.start('Title');
    }, 0xffffff, 0.6);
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
