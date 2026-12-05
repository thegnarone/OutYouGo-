// Hub, part one: the cozy kitchen and living room. Mom sends the kids outside, the
// collection displays live here, and the stove and laundry basket start mini games.
import Phaser from 'phaser';
import { atmosphere } from '../fx/Atmosphere';
import { imagine } from '../fx/Imagine';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLES, displayOf, Display, STICKERS } from '../config/collectibles';
import { PlayScene } from './PlayScene';
import { signTag, tileStrip } from '../ui/widgets';
import { doorway } from './Bedroom';

const W = 2760;
const FLOOR = 600;

export class House extends PlayScene {
  private mom!: Phaser.GameObjects.Sprite;
  private dusk = false;
  private horse!: Phaser.GameObjects.Image;
  private riding = false;

  constructor() {
    super('House');
  }

  create(data: { from?: string; x?: number; msg?: string }) {
    this.dusk = !!this.game.registry.get('dinner');
    this.riding = false;
    this.setupWorld(W, 720, FLOOR, 2400, true);
    Audio.setMood(this.dusk ? 'dusk' : 'home');
    this.game.registry.set('modal', false);

    // room shell
    tileStrip(this, 'house_wall', -500, W + 500, FLOOR - 150 - 511, -50);
    tileStrip(this, 'house_wall', -500, W + 500, FLOOR - 150 - 1022, -50);
    tileStrip(this, 'house_wall_low', -500, W + 500, FLOOR - 150, -49);
    tileStrip(this, 'house_floor', -500, W + 500, FLOOR, -48);
    tileStrip(this, 'house_floor', -500, W + 500, FLOOR + 160, -48).forEach((t) => t.setCrop(0, 40, t.width, 160));
    this.add.image(640, 360, 'room_light').setScrollFactor(0).setDepth(-45).setDisplaySize(1280 / this.minZoom + 40, 720 / this.minZoom + 40);
    const win = this.dusk ? 'window_dusk' : 'window';
    [420, 1180, 2230].forEach((x) => {
      this.add.image(x, 300, win).setDepth(-40);
      if (!this.dusk) this.add.image(x + 150, 430, 'window_beam').setDepth(30).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8);
      // light pooling on the floor
      this.add.ellipse(x, FLOOR + 60, 300, 70, this.dusk ? 0xd9a8c0 : 0xfff0c0, 0.22).setDepth(-47);
    });
    this.add.image(800, 250, 'frame').setDepth(-40);
    this.add.image(1470, 215, 'frame').setDepth(-40).setScale(0.8).setAngle(-2);

    // ---- living room (left)
    this.add.image(398, FLOOR, 'lamp').setOrigin(0.5, 1).setDepth(1);
    // the boys' bedroom is through the doorway on the left
    doorway(this, 100, FLOOR, 'Bedroom');
    this.addInteract({ label: 'Bedroom', x: 100, y: FLOOR - 110, r: 85, action: () => this.go('Bedroom', { from: 'house' }) });
    // toy cars turn up in odd places
    this.addPickup('car_purple', 1290, FLOOR - 20);
    this.addPickup('car_white', 2560, FLOOR - 20);
    this.add.image(1180, FLOOR + 4, 'sofa').setOrigin(0.5, 1).setDepth(2);
    this.add.image(1180, FLOOR + 40, 'rug').setDepth(-46).setScale(1.5, 1.3);
    this.add.image(1352, FLOOR, 'plant').setOrigin(0.5, 1).setDepth(1);
    // a heap of cushions and blankets: fort time
    if (this.textures.exists('ft_pile')) {
      this.add.image(930, FLOOR + 6, 'ft_pile').setOrigin(0.5, 1).setDepth(3).setScale(0.72);
      this.addInteract({ label: 'Build a fort', x: 930, y: FLOOR - 60, r: 90, action: () => this.go('BlanketFort', {}) });
      this.pois.push({ x: 930 });
    }

    this.display('stickers', 280, 'bookstand');
    this.display('box', 520, 'chest');
    this.display('shelf', 800, 'shelf');
    this.display('jars', 1735, 'shelf');
    this.pois.push({ x: 1430 }, { x: 640 });

    // laundry basket: sock matching
    this.add.image(1010, FLOOR + 2, 'basket').setOrigin(0.5, 1).setDepth(3);
    this.addInteract({ label: 'Socks', x: 1010, y: FLOOR - 50, r: 90, action: () => this.go('Socks', { x: 1010 }) });
    this.pois.push({ x: 960 });

    // ---- the rocking horse: hop on, rock, and imagine the Wild West
    this.horse = this.add.image(1476, FLOOR + 4, 'rocking_horse').setOrigin(0.5, 1).setDepth(6).setScale(0.82);
    this.addInteract({ label: 'Ride', x: 1476, y: FLOOR - 90, r: 100, enabled: () => !this.dusk && !this.riding, action: () => this.rideHorse() });

    // ---- kitchen (right)
    // kitchen things at real size next to the boys (the paintings came in a little big)
    this.add.image(1960, FLOOR, 'fridge').setOrigin(0.5, 1).setDepth(2).setScale(0.72);
    this.fridgeArt();
    this.add.image(2150, FLOOR, 'stove').setOrigin(0.5, 1).setDepth(2).setScale(0.76);
    this.beat(1820, () => {
      // the kettle comes to the boil as they walk into the kitchen
      const steam = this.add.particles(2170, FLOOR - 128, 'p_dust', { speedY: { min: -90, max: -50 }, speedX: { min: -14, max: 14 }, lifespan: 1500, scale: { start: 0.25, end: 1.3 }, alpha: { start: 0.7, end: 0 }, frequency: 90, tint: 0xffffff }).setDepth(3);
      Audio.sfx('whistle');
      this.time.delayedCall(700, () => Audio.sfx('whistle'));
      this.time.delayedCall(5200, () => steam.stop());
    });
    this.beat(700, () => {
      // the clock on the wall cuckoos as they pass through the living room
      Audio.sfx('star');
      this.time.delayedCall(350, () => Audio.sfx('star'));
    });
    this.addInteract({ label: 'Cook', x: 2150, y: FLOOR - 90, r: 95, action: () => this.go('Pancakes', { x: 2150 }) });
    this.add.image(2440, FLOOR + 4, 'table').setOrigin(0.5, 1).setDepth(2).setScale(0.74);
    this.add.image(2482, FLOOR - 94, 'vase_flowers').setOrigin(0.5, 1).setDepth(3).setScale(0.85);
    this.pois.push({ x: 2320 });

    this.mom = this.add.sprite(2330, FLOOR + 2, 'mom', 0).setOrigin(66 / 140, 250 / 260).setDepth(10);
    this.addInteract({ label: 'Talk', x: 2330, y: FLOOR - 120, r: 80, action: () => this.momTalk() });

    // back door
    this.add.image(2640, FLOOR + 2, this.textures.exists('door_in') ? 'door_in' : 'door').setOrigin(0.5, 1).setDepth(1);
    const arrow = this.add.image(2640, FLOOR - 350, 'arrow').setAngle(90).setDepth(5).setVisible(!this.dusk);
    this.tweens.add({ targets: arrow, y: FLOOR - 335, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.addInteract({ label: 'Go outside',
      x: 2640,
      y: FLOOR - 110,
      r: 95,
      enabled: () => !this.dusk,
      action: () => this.go('Yard', { from: 'house' }),
    });

    const startX = data?.x ?? (data?.from === 'yard' ? 2540 : data?.from === 'bedroom' ? 230 : 2060);
    this.spawnKids(startX, FLOOR - 4);
    if (data?.from === 'yard') {
      this.kid1.facing = -1;
      this.kid1.setFlipX(true);
    }

    const lm = atmosphere(this, this.dusk ? 'houseDusk' : 'house', { ground: FLOOR, worldW: W, windows: [420, 1180, 2230] });
    this.kidLights(lm, 200, 0xffe8d0, this.dusk ? 0.45 : 0.3);
    this.softGlow(0.1);

    if (this.dusk) this.dinner();
    else if (!Save.flag('intro')) this.intro();
    else if (data?.msg) this.time.delayedCall(500, () => this.momSay(data.msg!));
    else if (data?.from === 'title') this.time.delayedCall(700, () => this.momSay('Too much energy!\nOutside, you two!'));
  }

  /** a collection display: furniture, found items shown on it, and an interact to open it */
  private display(kind: Display | 'stickers', x: number, texture: string) {
    const img = this.add.image(x, FLOOR + 2, texture).setOrigin(0.5, 1).setDepth(2);
    if (kind === 'stickers') {
      const got = STICKERS.filter((s) => Save.hasSticker(s.id));
      got.slice(0, 3).forEach((s, i) => this.add.image(x - 40 + i * 40, FLOOR - 160 - (i % 2) * 14, `stk_${s.id}`).setScale(0.32).setDepth(3));
    } else {
      const defs = COLLECTIBLES.filter((c) => displayOf(c) === kind);
      const found = defs.filter((d) => Save.has(d.id));
      if (kind === 'box') {
        found.slice(0, 5).forEach((d, i) => this.add.image(x - 56 + i * 28, FLOOR - 142 - (i % 2) * 10, `col_${d.id}`).setScale(0.34).setDepth(3).setAngle(i * 17 - 30));
      } else {
        // two shelves of four
        defs.forEach((d, i) => {
          if (!Save.has(d.id)) return;
          const sx = x - 100 + (i % 4) * 66;
          const sy = FLOOR - (i < 4 ? (this.textures.exists('doorway') ? 110 : 126) : 22);
          if (kind === 'jars') {
            this.add.image(sx, sy - 34, `col_${d.id}`).setScale(0.3).setDepth(3);
            this.add.image(sx, sy, 'jar').setOrigin(0.5, 1).setDepth(4).setScale(1.15);
          } else this.add.image(sx, sy - 26, `col_${d.id}`).setScale(0.5).setDepth(3);
        });
      }
    }
    const names = { stickers: 'Stickers', box: 'Treasures', shelf: 'Rocks', jars: 'Bugs' };
    signTag(this, x, FLOOR - img.height * img.scaleY - 26, names[kind], 24).setDepth(2);
    this.addInteract({ label: 'Look', x, y: FLOOR - 80, r: 100, action: () => this.overlay('Collection', { kind }) });
    return img;
  }

  /** both kids climb on, it rocks faster and faster, and the room turns into the desert */
  private rideHorse() {
    if (this.riding) return;
    this.riding = true;
    this.busy = true;
    const h = this.horse;
    // hats and bandanas on first
    this.dressUp('cowboy');
    [this.kid1, this.kid2].forEach((k, i) => {
      k.setRiding(true);
      k.setDepth(7);
      this.tweens.add({ targets: k, x: h.x - 20 + i * 34, y: h.y - 70 - i * 4, duration: 380, delay: 600 + i * 240, ease: 'Sine.out' });
    });
    if (this.dog?.withKids) (this.dog.body as Phaser.Physics.Arcade.Body).velocity.x = 0;
    this.time.delayedCall(1400, () => {
      Audio.sfx('neigh');
      const riders = [h, this.kid1, this.kid2];
      this.tweens.add({ targets: riders, angle: { from: -5, to: 5 }, duration: 420, yoyo: true, repeat: 2, ease: 'Sine.inOut' });
      this.time.delayedCall(1700, () => this.tweens.add({ targets: riders, angle: { from: -8, to: 8 }, duration: 220, yoyo: true, repeat: 6, ease: 'Sine.inOut' }));
      this.say({ x: h.x, y: h.y - 60 }, 'Giddy-up!', 1500, -110);
      this.time.delayedCall(2000, () => imagine(this, h.x, h.y - 90, [0xe8a23a, 0xc9564a, 0xf2d070, 0x9a6a44], () => this.scene.start('Cowboy', {})));
    });
  }

  private fridgeArt() {
    // kid drawings held up by magnets (the painting easel arrives in a later milestone)
    const cols = [0xd98f8f, 0x7fa3b8, 0xe2b46a];
    [[1938, FLOOR - 180, -5], [1982, FLOOR - 170, 4]].forEach(([x, y, a], i) => {
      this.add.image(x, y, 'art_paper').setAngle(a).setDepth(3).setScale(0.72);
      this.add.image(x, y + 3, i ? 'p_heart' : 'p_star').setScale(i ? 0.6 : 0.95).setTint(cols[i]).setAngle(a).setDepth(3);
      this.add.circle(x, y - 22, 3, cols[2 - i]).setDepth(3);
    });
  }

  private momSay(text: string, ms = 3000) {
    this.mom.play('mom_talk');
    this.time.delayedCall(ms, () => this.mom.active && this.mom.stop().setFrame(0));
    return this.say({ x: this.mom.x, y: this.mom.y }, text, ms, -265);
  }

  private momTalk() {
    const lines = Save.count() === 0
      ? ['Go on, the yard is waiting!', 'I bet there are bugs out there.']
      : ['What did you find today?', 'Put your treasures on the shelves!', 'Pancakes later? Try the stove.', 'Those socks need matching...'];
    this.momSay(Phaser.Utils.Array.GetRandom(lines), 2400);
  }

  private intro() {
    this.busy = true;
    this.time.delayedCall(900, () => this.momSay('Too much energy!', 2000));
    this.time.delayedCall(3100, () => {
      this.mom.setFrame(1);
      this.momSay('Outside, you two!', 2400);
    });
    this.time.delayedCall(5200, () => {
      this.busy = false;
      Save.setFlag('intro');
      this.game.events.emit('hint', 'Walk to the door and touch it to go outside');
    });
  }

  private dinner() {
    this.busy = true;
    this.time.delayedCall(700, () => this.momSay("There you are!\nDinner's ready.", 2800));
    this.time.delayedCall(3800, () => {
      this.game.registry.set('modal', true);
      this.scene.launch('EndCard');
    });
  }

  update(time: number, delta: number) {
    super.update(time, delta);
    // Mom turns to watch the kids
    if (!this.mom.anims.isPlaying) this.mom.setFlipX(this.kid1.x < this.mom.x);
  }
}
