// Hub, part three: the boys' bedroom. Bunk beds (the older boy has the top one), the toy
// car collection on the wall, and the play mat where the cars race down the ramp.
import Phaser from 'phaser';
import { atmosphere } from '../fx/Atmosphere';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { CARS } from '../config/collectibles';
import { PlayScene } from './PlayScene';
import { label, signTag, tileStrip } from '../ui/widgets';

const W = 1760;
const FLOOR = 600;

/** an open doorway through to the next room, drawn the same from both sides */
export function doorway(scene: Phaser.Scene, x: number, floor: number, name: string) {
  if (scene.textures.exists('doorway')) {
    scene.add.image(x, floor + 2, 'doorway').setOrigin(0.5, 1).setDepth(-39).setCrop(12, 0, 166, 330);
    signTag(scene, x, floor - 352, name, 24).setDepth(-38);
    return;
  }
  const g = scene.add.graphics().setDepth(-39);
  g.fillStyle(0xf4efe4, 1).fillRect(x - 92, floor - 318, 184, 318);
  g.fillStyle(0xd9cfbd, 1).fillRect(x - 92, floor - 318, 184, 6);
  g.fillGradientStyle(0x4a3628, 0x4a3628, 0x8a6a48, 0x8a6a48, 1).fillRect(x - 76, floor - 302, 152, 302);
  // a strip of the next room's floor, catching the light
  g.fillStyle(0xc9924e, 0.9).fillRect(x - 76, floor - 30, 152, 30);
  g.fillStyle(0xffe2a8, 0.25).fillTriangle(x - 76, floor, x + 76, floor, x + 76, floor - 120);
  signTag(scene, x, floor - 344, name, 24).setDepth(-38);
}

export class Bedroom extends PlayScene {
  private dusk = false;
  private napping = false;

  constructor() {
    super('Bedroom');
  }

  create(data: { from?: string; x?: number }) {
    this.dusk = !!this.game.registry.get('dinner');
    this.napping = false;
    this.setupWorld(W, 720, FLOOR, 2400, true);
    Audio.setMood(this.dusk ? 'dusk' : 'bedroom');
    this.game.registry.set('modal', false);
    const T = this.textures;

    // room shell: same walls and oak floor as the rest of the house
    tileStrip(this, 'house_wall', -500, W + 500, FLOOR - 150 - 511, -50);
    tileStrip(this, 'house_wall', -500, W + 500, FLOOR - 150 - 1022, -50);
    tileStrip(this, 'house_wall_low', -500, W + 500, FLOOR - 150, -49);
    tileStrip(this, 'house_floor', -500, W + 500, FLOOR, -48);
    tileStrip(this, 'house_floor', -500, W + 500, FLOOR + 160, -48).forEach((t) => t.setCrop(0, 40, t.width, 160));
    this.add.image(640, 360, 'room_light').setScrollFactor(0).setDepth(-45).setDisplaySize(1280 / this.minZoom + 40, 720 / this.minZoom + 40);
    const win = this.dusk ? 'window_dusk' : 'window';
    this.add.image(1330, 290, win).setDepth(-40);
    if (!this.dusk) this.add.image(1480, 420, 'window_beam').setDepth(30).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8);
    this.add.ellipse(1330, FLOOR + 60, 300, 70, this.dusk ? 0xd9a8c0 : 0xfff0c0, 0.22).setDepth(-47);

    const has = (k: string) => T.exists(k);
    // ---- bunk beds: the older boy sleeps on top
    // sized to the boys: about two metres tall, so the older boy just fits on top
    if (has('bunk')) this.add.image(260, FLOOR + 6, 'bunk').setOrigin(0.5, 1).setDepth(2).setScale(0.65);
    this.addInteract({ label: 'Bunks', x: 260, y: FLOOR - 90, r: 120, enabled: () => !this.napping, action: () => this.bunks() });
    if (has('poster')) this.add.image(700, 190, 'poster').setDepth(-40).setAngle(-2);
    if (has('dresser')) this.add.image(680, FLOOR + 2, 'dresser').setOrigin(0.5, 1).setDepth(2).setScale(0.75);

    // ---- the toy car collection
    if (has('car_shelf')) this.add.image(985, FLOOR + 2, 'car_shelf').setOrigin(0.5, 1).setDepth(2);
    CARS.forEach((c, i) => {
      if (!Save.has(c.id)) return;
      const img = this.add.image(985 - 82 + (i % 5) * 41, FLOOR - 330 + 62 + Math.floor(i / 5) * 69, `col_${c.id}`).setOrigin(0.5, 1).setDepth(3);
      img.setScale(36 / img.width);
    });
    signTag(this, 985, FLOOR - 356, 'Toy Cars', 24).setDepth(2);
    this.addInteract({ label: 'Look', x: 985, y: FLOOR - 80, r: 95, action: () => this.overlay('Collection', { kind: 'garage' }) });

    // ---- play mat and ramp: race two cars
    if (has('playmat')) this.add.image(1330, FLOOR + 44, 'playmat').setDepth(-46).setScale(1.15, 1.3);
    if (has('blocks')) this.add.image(1215, FLOOR + 4, 'blocks').setOrigin(0.5, 1).setDepth(3).setScale(0.6);
    // a little length of orange track propped on the blocks
    const tr = this.add.graphics().setDepth(4);
    tr.lineStyle(9, 0xb8551a, 1).lineBetween(1228, FLOOR - 92, 1420, FLOOR - 8);
    tr.lineStyle(5, 0xf08a2a, 1).lineBetween(1228, FLOOR - 94, 1420, FLOOR - 10);
    this.addInteract({ label: 'Race', x: 1330, y: FLOOR - 60, r: 110, action: (k) => {
      const n = CARS.filter((c) => Save.has(c.id)).length;
      if (n < 2) this.say(k, n ? 'One more car and we can race!\nLook around the house.' : 'We need toy cars to race!\nLook around the room.', 2800, -130, true);
      else this.go('CarRace', {});
    } });
    // a box of loose track by the mat: build your own
    this.addInteract({ label: 'Build a track', x: 1160, y: FLOOR - 60, r: 80, action: (k) => {
      const n = CARS.filter((c) => Save.has(c.id)).length;
      if (n < 2) this.say(k, 'We need two toy cars first!', 2400, -130, true);
      else this.go('TrackBuilder', {});
    } });
    this.pois.push({ x: 1330 }, { x: 985 }, { x: 420 });
    if (has('toybin')) this.add.image(1575, FLOOR + 4, 'toybin').setOrigin(0.5, 1).setDepth(3).setScale(0.9);

    // two cars to start the collection: one on the mat, one tucked under the bunk
    this.addPickup('car_red', 1470, FLOOR - 20);
    this.addPickup('car_blue', 150, FLOOR - 20);

    // ---- door back to the living room
    doorway(this, 1690, FLOOR, 'Living room');
    this.addInteract({ label: 'Living room', x: 1690, y: FLOOR - 110, r: 85, action: () => this.go('House', { from: 'bedroom' }) });

    this.spawnKids(data?.x ?? (data?.from === 'race' ? 1330 : 1560), FLOOR - 4);
    if (!data?.x && data?.from !== 'race') {
      this.kid1.facing = -1;
      this.kid1.setFlipX(true);
    }
    const dogWith = !!this.game.registry.get('dogWith');
    if (dogWith) this.spawnDog(this.kid1.x + 120, FLOOR - 4, '', false);

    const lm = atmosphere(this, this.dusk ? 'houseDusk' : 'house', { ground: FLOOR, worldW: W, windows: [1330] });
    this.kidLights(lm, 200, 0xffe8d0, this.dusk ? 0.45 : 0.3);
    this.softGlow(0.1);
    if (!Save.flag('bedroomHint')) {
      Save.setFlag('bedroomHint');
      this.time.delayedCall(900, () => this.game.events.emit('hint', 'Find toy cars everywhere you go, then race them here!'));
    }
  }

  /** up the ladder: the big brother on the top bunk, the little one below, a quick pretend nap */
  private bunks() {
    this.napping = true;
    this.busy = true;
    const spots: [typeof this.kid1, number, number][] = [[this.kid1, 240, FLOOR - 166], [this.kid2, 220, FLOOR - 56]];
    spots.forEach(([k, x, y], i) => {
      k.setRiding(true);
      k.setFlipX(true);
      k.setDepth(1.5);
      this.tweens.add({ targets: k, x: 390, y: y + 20, duration: 380, delay: i * 200, ease: 'Sine.out', onComplete: () => this.tweens.add({ targets: k, x, y, duration: 420, ease: 'Sine.inOut' }) });
    });
    this.time.delayedCall(1200, () => {
      Audio.sfx('giggle');
      this.say({ x: 240, y: FLOOR - 300 }, 'Top bunk!', 1600, -40);
      const z = this.time.addEvent({ delay: 420, repeat: 5, callback: () => this.fx.note.emitParticleAt(Phaser.Math.Between(170, 330), FLOOR - (Math.random() < 0.5 ? 210 : 90), 1) });
      this.events.once('shutdown', () => z.remove());
    });
    this.time.delayedCall(4200, () => {
      spots.forEach(([k], i) => {
        k.setDepth(k.toddler ? 21 : 22);
        this.tweens.add({ targets: k, x: 470 + i * 60, y: FLOOR - 4, duration: 420, ease: 'Sine.in', onComplete: () => {
          k.setRiding(false);
          (k.body as Phaser.Physics.Arcade.Body).reset(k.x, FLOOR - 4);
        } });
      });
      this.time.delayedCall(500, () => {
        this.napping = false;
        this.busy = false;
      });
    });
  }
}
