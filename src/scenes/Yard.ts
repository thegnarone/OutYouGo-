// Hub, part two: the backyard. Puddles, tire swing, sandbox, sprinkler rainbow, bugs,
// the cat, the wagon, fetch with the dog, and the hidden imagination props that lead to
// the fantasy worlds when you walk out through the gate on the right.
import Phaser from 'phaser';
import { atmosphere } from '../fx/Atmosphere';
import { imagine } from '../fx/Imagine';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLES } from '../config/collectibles';
import { WORLDS } from '../config/worlds';
import { Kid } from '../entities/Kid';
import { HAND_AT } from '../art/characters';
import { PlayScene, Interactable, YARD_DUSK } from './PlayScene';
import { mirrorStrip } from '../art/painted';
import { tileStrip } from '../ui/widgets';

const W = 4300;
const G = 610;

export class Yard extends PlayScene {
  private dusk = false;
  private mast?: Phaser.GameObjects.Image;
  private puddles: { x: number; w: number }[] = [];
  private lastSplash = 0;
  private tire!: Phaser.GameObjects.Image;
  private swing?: { kid: Kid; t: number };
  private swings = 0;
  private sandDigs = 0;
  private sprinklerOn = false;
  private sprinkler!: Phaser.GameObjects.Image;
  private rainbow!: Phaser.GameObjects.Image;
  private water!: Phaser.GameObjects.Particles.ParticleEmitter;
  private cat?: Phaser.GameObjects.Sprite;
  private ball!: Phaser.GameObjects.Image;
  private frisbee!: Phaser.GameObjects.Image;
  private splashFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dogRipple = 0;
  private airborne = new Map<Kid, boolean>();
  private justLanded = new Map<Kid, boolean>();
  /** a ring spreading over the water */
  private ripple(x: number, big = false, strength = 1) {
    const e = this.add.ellipse(x, G + 5, 22, 6).setStrokeStyle(1.6, 0xffffff, 0.85 * strength).setDepth(-4);
    this.tweens.add({ targets: e, scaleX: big ? 6.5 : 3.6, scaleY: big ? 3.4 : 2.4, alpha: 0, duration: big ? 1100 : 800, ease: 'Sine.out', onComplete: () => e.destroy() });
  }
  /** water thrown up by feet: how much depends on how hard they came down */
  private splash(x: number, power: number) {
    this.splashFx.emitParticleAt(x, G - 2, Math.round(6 + power * 18));
    this.ripple(x, power > 0.4);
    if (power > 0.4) this.time.delayedCall(160, () => this.ripple(x, true, 0.6));
    Audio.sfx('splash');
  }
  private wagon!: Phaser.GameObjects.Image;
  /** the near wall and wheels again, drawn in front of whoever sits inside */
  private wagonFront?: Phaser.GameObjects.Image;
  private wagonHandle?: Phaser.GameObjects.Graphics;
  private wagonOwner?: Kid;
  private wagonRider?: Kid;
  private box?: Phaser.GameObjects.Image;
  private flies: Phaser.GameObjects.Sprite[] = [];
  private hinted = 0;
  private launching = false;

  constructor() {
    super('Yard');
  }

  create(data: { from?: string }) {
    this.dusk = !!this.game.registry.get('dinner');
    this.light = this.dusk ? YARD_DUSK : undefined;
    this.setupWorld(W, 720, G, 2400, true);
    this.puddles = [];
    this.flies = [];
    this.swing = undefined;
    this.swings = 0;
    this.sandDigs = 0;
    this.sprinklerOn = false;
    this.wagonOwner = undefined;
    this.wagonRider = undefined;
    this.box = undefined;
    this.cat = undefined;
    this.launching = false;
    Audio.setMood(this.dusk ? 'dusk' : 'yard');
    this.game.registry.set('modal', false);

    // ---- backdrop: sky, hills, trees, fence, lawn (soft parallax)
    this.backdrop(this.dusk ? 'sky_dusk' : 'sky_day');
    const painted = !!this.game.registry.get('painted');
    if (painted) {
      // the fence painting is drawn smaller so the pickets stand about as tall as the older boy
      const FS = 0.7;
      // real paintings: the far view drifts slowly, the fence and lawn move with the ground
      const far = mirrorStrip(this, 'ai_far', -900, W * 0.12 + 2600, G - 60 - 672, -90, 0.12, 1, false);
      const fence = mirrorStrip(this, 'ai_fence', -900, W + 900, G - 29 - 314 * FS, -70, 1, FS);
      const lawn = mirrorStrip(this, 'ai_lawn', -900, W + 900, G - 29 - 314 * FS + 430 * FS - 72, -69);
      if (this.dusk) [...far, ...fence, ...lawn].forEach((t) => t.setTint(0xb6a4d8));
    } else {
      if (!this.dusk) {
        [[260, 120, 1.1], [880, 210, 0.75], [1500, 100, 1.3]].forEach(([x, y, s]) => {
          const c = this.add.image(x, y, 'cloud').setScrollFactor(0.06).setDepth(-95).setAlpha(0.95).setScale(s);
          this.tweens.add({ targets: c, x: x + 60, duration: 30000, yoyo: true, repeat: -1 });
        });
      }
      tileStrip(this, 'hills', -700, W * 0.2 + 2200, G - 460, -90, 0.2);
      tileStrip(this, 'trees_far', -700, W * 0.45 + 2200, G - 470, -85, 0.45).forEach((t) => t.setAlpha(0.92));
      tileStrip(this, 'fence', -700, W + 700, G - 181, -70);
      tileStrip(this, 'grass', -700, W + 700, G - 29, -60);
    }
    // light and depth: sun beams, shade under the tree, dark grass sliding past up close
    if (!this.dusk) this.add.image(640, 360, 'sunrays').setScrollFactor(0).setDepth(40).setScale(2 / this.minZoom).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.32);
    this.add.image(850, G + 26, 'tree_shade').setDepth(-9).setAlpha(this.dusk ? 0.6 : 1);
    const near = tileStrip(this, 'fg_grass', -900, W * 1.3 + 1400, G - 6, 60, 1.3);
    near.forEach((t, i) => t.setTint(this.dusk ? 0x8a7aa8 : 0xffffff).setFlipX(i % 2 === 1));
    const lm = atmosphere(this, this.dusk ? 'yardDusk' : 'yard', { ground: G, worldW: W, trees: [840, 3560], grass: near });

    // ---- the house and porch
    this.add.image(-100, G + 12, 'house_back').setOrigin(0, 1).setDepth(-20);
    this.add.image(150, G + 2, 'door').setOrigin(0.5, 1).setDepth(-19);
    this.addInteract({ label: 'Go inside', x: 150, y: G - 110, r: 95, action: () => this.go('House', { from: 'yard' }) });
    this.add.image(380, G + 6, 'dogbed').setOrigin(0.5, 1).setDepth(1);

    // ---- big tree with the tire swing
    this.add.image(840, G + 14, 'tree').setOrigin(0.5, 1).setDepth(-10);
    this.tire = this.add.image(986, G - 372, 'tire').setOrigin(0.5, 0).setDepth(15);
    this.addInteract({ label: 'Swing', x: 986, y: G - 110, r: 85, enabled: () => !this.swing, action: (k) => this.startSwing(k) });
    this.shakeables.push({ x: 840, done: false, shake: () => this.shakeTree(840, 'acorn') });

    // wagon
    if (painted) this.cutWagonHandle();
    this.wagon = this.add.image(1180, G + 4, 'wagon').setOrigin(0.5, 1).setDepth(19);
    if (painted) {
      this.wagonFront = this.add.image(1180, G + 4, 'wagon').setOrigin(0.5, 1).setDepth(20).setCrop(0, 51, 150, 61);
      this.wagonHandle = this.add.graphics().setDepth(21.6);
    }
    this.addInteract({ label: 'Wagon', x: 0, y: 0, target: this.wagon, r: 90, enabled: () => !this.swing, action: (k) => this.toggleWagon(k) });

    // toys for fetch: a ball, and a Frisbee that floats a long way
    this.ball = this.add.image(600, G - 11, 'ball').setDepth(23).setData('free', true).setData('kind', 'ball');
    this.frisbee = this.add.image(700, G - 6, 'frisbee').setDepth(23).setData('free', true).setData('kind', 'frisbee');
    for (const toy of [this.ball, this.frisbee]) {
      this.addInteract({ label: 'Pick up', x: 0, y: 0, target: toy, r: 60, enabled: () => !!toy.getData('free') && !this.kid1.carrying && !this.kid2.carrying, action: (k) => this.pickToy(k, toy) });
    }
    this.events.off('fetched');
    this.events.on('fetched', (n: number) => n >= 3 && this.awardSticker('fetch'));

    // ---- sandbox
    this.add.image(1560, G + 10, 'sandbox').setOrigin(0.5, 1).setDepth(1);
    this.addInteract({ label: 'Dig', x: 1500, y: G - 40, r: 90, action: (k) => this.digSand(k) });
    // a broom mast and a pillowcase sail: the sandbox is a pirate ship waiting to happen
    if (this.textures.exists('pirate_mast')) {
      this.mast = this.add.image(1668, G + 2, 'pirate_mast').setOrigin(0.5, 1).setDepth(2).setScale(0.92);
      this.tweens.add({ targets: this.mast, angle: { from: -1.2, to: 1.2 }, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.addInteract({ label: 'Set sail', x: 1668, y: G - 60, r: 78, enabled: () => !this.dusk && !this.launching, action: () => this.setSail() });
    }
    this.pois.push({ x: 1470, onPoke: () => this.fx.dust.emitParticleAt(1490, G - 30, 3) });

    // ---- sprinkler and its rainbow
    this.rainbow = this.add.image(2050, G - 10, 'rainbow').setOrigin(0.5, 1).setDepth(-12).setAlpha(0);
    this.sprinkler = this.add.image(2050, G + 6, 'sprinkler').setOrigin(0.5, 1).setDepth(16);
    this.water = this.add.particles(2050, G - 44, 'p_drop', { speed: { min: 380, max: 600 }, angle: { min: 215, max: 325 }, gravityY: 800, lifespan: 1200, scale: { start: 1.5, end: 0.8 }, alpha: { start: 0.95, end: 0.4 }, frequency: 9, emitting: false }).setDepth(17);
    this.addInteract({ label: 'Water', x: 2050, y: G - 30, r: 80, action: () => this.toggleSprinkler() });

    // ---- water: a garden hose trails out of the flower bed and keeps one big puddle topped up
    const PX = 2480;
    const PW = 520;
    this.add.image(PX, G + 6, painted ? 'pond' : 'puddle').setDepth(-5).setDisplaySize(PW, painted ? 56 : 40);
    this.puddles.push({ x: PX, w: PW });
    const hoseX = PX - PW / 2 + 34;
    this.add.image(hoseX, G + 2, 'hose').setOrigin(1, 1).setDepth(-4).setScale(painted ? 0.6 : 1);
    this.add.particles(hoseX + 6, G - 20, 'p_drop', { speedX: { min: 110, max: 190 }, speedY: { min: -40, max: 10 }, gravityY: 620, lifespan: 300, scale: { start: 1.1, end: 0.6 }, alpha: { start: 0.95, end: 0.5 }, frequency: 26 }).setDepth(-3);
    this.time.addEvent({ delay: 420, loop: true, callback: () => this.ripple(hoseX + 52 + Math.random() * 14, false, 0.7) });
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.ripple(PX + (Math.random() - 0.5) * (PW - 140), false, 0.35) });
    this.splashFx = this.add.particles(0, 0, 'p_drop', { speed: { min: 150, max: 400 }, angle: { min: 205, max: 335 }, gravityY: 1100, lifespan: { min: 300, max: 560 }, scale: { start: 1.3, end: 0.4 }, alpha: { start: 1, end: 0.3 }, emitting: false }).setDepth(26);
    this.pois.push({ x: 2480, onPoke: () => this.fx.drop.emitParticleAt(2460, G - 6, 6) });

    // ---- flower bed with bugs and butterflies
    for (let i = 0; i < (painted ? 0 : 16); i++) {
      const x = 2620 + i * 28 + ((i * 37) % 13);
      const f = this.add.image(x, G + 8 + (i % 3) * 3, `flower_${i % 5}`).setOrigin(0.5, 1).setDepth(i % 2 ? 24 : 3).setScale(0.8 + ((i * 7) % 5) * 0.08);
      this.tweens.add({ targets: f, angle: { from: -3, to: 3 }, duration: 1800 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.pois.push({ x: 2700 }, { x: 2900 });
    if (!this.dusk) {
      ['butterfly_b', 'butterfly_c', 'butterfly_b'].forEach((key, i) => {
        const b = this.add.sprite(2650 + i * 170, G - 130 - i * 30, key).play(`${key}_fly`).setDepth(25).setScale(0.8);
        b.setData('hx', b.x).setData('hy', b.y).setData('ph', i * 2.1).setData('flee', 0);
        this.flies.push(b);
      });
    }

    // flat rock hiding a roly-poly
    const rock = this.add.image(3330, G + 6, 'flatrock').setOrigin(0.2, 1).setDepth(3);
    let flipped = Save.has('rolypoly');
    this.addInteract({ label: 'Flip rock',
      x: 3350,
      y: G - 30,
      r: 80,
      enabled: () => !flipped,
      action: () => {
        flipped = true;
        this.tweens.add({ targets: rock, angle: -38, duration: 400, ease: 'Back.out' });
        this.addPickup('rolypoly', 3380, G - 20, 'still', true);
      },
    });

    // second tree: the cat sits under it, and zoomies shake loose a cicada shell
    this.add.image(3560, G + 14, 'tree').setOrigin(0.5, 1).setDepth(-10).setFlipX(true).setScale(0.86);
    this.shakeables.push({ x: 3560, done: false, shake: () => this.shakeTree(3560, 'cicada') });
    if (!this.dusk) {
      this.cat = this.add.sprite(3440, G - 150, 'cat', 0).setDepth(-65).setOrigin(0.5, 1);
    }

    // ---- the dog's agility gear, piled by the back fence
    if (this.textures.exists('ag_kit')) {
      this.add.image(3110, G + 6, 'ag_kit').setOrigin(0.5, 1).setDepth(2).setScale(0.8);
      this.addInteract({ label: 'Dog course', x: 3110, y: G - 70, r: 110, enabled: () => !this.dusk, action: () => this.go('DogCourse', {}) });
      this.pois.push({ x: 3110 });
    }
    this.comeToLife();

    // ---- collectibles lying around
    if (!this.dusk) {
      this.addPickup('ladybug', 2780, G - 76);
      this.addPickup('car_yellow', 1700, G - 20);
      this.addPickup('car_fire', 4090, G - 20);
      this.addPickup('monarch', 2900, G - 150, 'flutter');
      this.addPickup('grasshopper', 1900, G - 22, 'hop');
      this.addPickup('snail', 2330, G - 22);
      this.addPickup('quartz', 1330, G - 24);
      this.addPickup('riverstone', 3110, G - 16);
      this.addPickup('granite', 3760, G - 24);
    } else {
      this.addPickup('firefly', 1750, G - 150, 'flutter');
    }
    // dog-only dig spots
    [[1820, 'mica'], [3220, 'geode']].forEach(([x, id]: any) => {
      if (Save.has(id)) return;
      const mound = this.add.image(x, G + 4, 'mound').setOrigin(0.5, 1).setDepth(2);
      const spot = { x, id, dug: false, mound };
      this.digSpots.push(spot);
      this.addInteract({ label: 'Dig',
        x,
        y: G - 20,
        r: 70,
        enabled: () => !spot.dug,
        action: (k) => this.say(k, this.dog?.withKids ? 'Here, boy! Dig!' : 'Too hard to dig.\nA dog could help!', 2200, -130, true),
      });
    });

    // ---- hidden imagination props and the gate out to the worlds
    this.add.image(W - 90, G + 8, 'gate').setOrigin(0.5, 1).setDepth(-15).setScale(painted ? 0.72 : 1);
    // the cardboard box sits out on the lawn in plain sight
    if (!Save.prop(WORLDS[0].id)) Save.setProp(WORLDS[0].id);
    this.placeBox();

    // ---- decorations that grow with the collection
    this.decorate();

    // ---- kids and dog
    const fromWorld = data?.from && data.from !== 'house';
    this.spawnKids(data?.from === 'course' ? 3000 : data?.from === 'sea' ? 1800 : fromWorld ? W - 560 : 250, G - 4);
    if (fromWorld && data?.from !== 'sea') {
      this.kid1.facing = -1;
      this.kid1.setFlipX(true);
    }
    const dogWith = !!this.game.registry.get('dogWith');
    this.spawnDog(dogWith ? this.kid1.x - 140 : 380, G - 4, '', !dogWith);
    // take a toy back out of the dog's mouth
    this.takeToy = this.addInteract({ label: 'Take ball', x: 0, y: 0, target: this.dog!, r: 95, enabled: () => !!this.dog?.holding, action: (k) => {
      if (k.carrying) return;
      const toy = this.dog!.takeToy();
      if (toy) this.pickToy(k, toy);
    } });

    if (this.dusk) {
      this.kidLights(lm, 230, 0xb8b0e8, 0.55);
      this.time.delayedCall(900, () => this.game.events.emit('hint', 'Dinner time! Walk home to the door'));
    } else if (!Save.flag('yardHint')) {
      Save.setFlag('yardHint');
      this.time.delayedCall(1200, () => this.game.events.emit('hint', 'Pet the dog to bring him along. Explore to the right!'));
    }
    this.softGlow(this.dusk ? 0.16 : 0.12);
  }

  // ------------------------------------------------------------ pieces
  private decorate() {
    const rocks = COLLECTIBLES.filter((c) => c.category === 'rock' && Save.has(c.id));
    rocks.forEach((r, i) => this.add.image(470 + i * 46, G + 2, `col_${r.id}`).setOrigin(0.5, 1).setScale(0.4).setDepth(2));
    if (Save.count() >= 5) {
      const p = this.add.image(300, G + 6, 'pinwheel').setOrigin(0.5, 1).setDepth(2);
      this.tweens.add({ targets: p, angle: { from: -2, to: 2 }, duration: 900, yoyo: true, repeat: -1 });
    }
    if (Save.hasSticker('space')) this.add.image(520, G - 300, 'moonflag').setOrigin(0.16, 1).setDepth(-18).setAngle(-8);
    const bugs = COLLECTIBLES.filter((c) => c.category === 'bug' && Save.has(c.id)).length;
    for (let i = 0; i < Math.min(3, Math.floor(bugs / 2)); i++) this.add.image(230 + i * 30, G - 34, 'jar').setOrigin(0.5, 1).setScale(0.6).setDepth(-18);
  }

  /** bandanas on, everybody into the sandbox, and the yard turns into the sea */
  private setSail() {
    if (this.launching || !this.mast) return;
    this.launching = true;
    this.busy = true;
    this.detachWagon();
    this.dressUp('pirate');
    [this.kid1, this.kid2].forEach((k, i) => {
      this.tweens.add({ targets: k, x: 1520 + i * 70, duration: 520, delay: 700 + i * 220, ease: 'Sine.inOut' });
      this.tweens.add({ targets: k, y: k.y - 70, duration: 260, delay: 700 + i * 220, yoyo: true, ease: 'Sine.out' });
    });
    this.time.delayedCall(1700, () => {
      this.say({ x: 1560, y: G - 170 }, 'Anchors aweigh!', 1600, -40);
      if (this.dog?.withKids) Audio.sfx('bark');
      this.tweens.add({ targets: this.mast, angle: { from: -4, to: 4 }, duration: 300, yoyo: true, repeat: 4 });
    });
    this.time.delayedCall(2600, () => imagine(this, 1600, G - 150, [0x3a8fb0, 0xf6d77a, 0xc8443a, 0xfffaf0], () => this.scene.start('Sea', { from: 'yard' })));
  }

  private placeBox() {
    const x = 3920;
    this.box = this.add.image(x, G + 6, 'box_rocket').setOrigin(0.5, 1).setDepth(18).setScale(0.86);
    this.addInteract({ label: 'Climb in', x, y: G - 80, r: 95, enabled: () => !this.dusk && !this.launching, action: () => this.launch() });
  }

  /** the kids climb into the box and imagine it into a rocket */
  private launch() {
    if (this.launching || !this.box) return;
    const world = WORLDS[0];
    this.launching = true;
    this.busy = true;
    this.detachWagon();
    const box = this.box;
    const riders: Phaser.GameObjects.Sprite[] = [this.kid1, this.kid2];
    if (this.dog?.withKids) riders.push(this.dog);
    // space suits on first, then in they go
    this.dressUp(world.id);
    const T0 = 650;
    // hop in, one after another, and sink down inside the box
    riders.forEach((r, i) => {
      (r.body as Phaser.Physics.Arcade.Body).enable = false;
      r.setDepth(17);
      this.tweens.add({ targets: r, x: box.x + (i - 1) * 26, y: box.y - 150, duration: 320, delay: T0 + i * 260, ease: 'Sine.out',
        onComplete: () => this.tweens.add({ targets: r, y: box.y - 70, duration: 260, ease: 'Sine.in', onComplete: () => Audio.sfx('flip') }) });
    });
    this.time.delayedCall(T0 + riders.length * 260 + 700, () => {
      // the flaps fold up over their heads into a pointed nose: now it is a rocket
      if (this.textures.exists('box_closed')) {
        this.tweens.add({ targets: box, scaleY: 0.74, duration: 120, yoyo: true, ease: 'Sine.inOut', onYoyo: () => {
          box.setTexture('box_closed');
          riders.forEach((r) => r.setVisible(false));
          this.fx.dust.emitParticleAt(box.x, box.y - 150, 10);
          Audio.sfx('flip');
        } });
      }
      this.time.delayedCall(350, () => this.say({ x: box.x, y: box.y - 190 }, '3... 2... 1...', 1600, -60));
      this.time.delayedCall(450, () => this.tweens.add({ targets: box, angle: { from: -2, to: 2 }, duration: 90, yoyo: true, repeat: 10 }));
      this.time.delayedCall(1750, () => {
        // a little hop off the grass on a puff of sparks, and imagination does the rest
        box.setAngle(0);
        this.tweens.add({ targets: box, y: box.y - 46, duration: 900, ease: 'Sine.in' });
        const puff = this.time.addEvent({ delay: 60, repeat: 14, callback: () => this.fx.spark.emitParticleAt(box.x + Phaser.Math.Between(-30, 30), box.y, 3) });
        this.events.once('shutdown', () => puff.remove());
        imagine(this, box.x, box.y - 110, [0xf6d77a, 0xa99cc5, 0x7fb6d0, 0xf2b78f], () => this.scene.start(world.scene, { from: 'yard' }));
      });
    });
  }

  private shakeTree(x: number, id: string) {
    this.fx.leaf.emitParticleAt(x, G - 380, 24);
    if (!this.dusk) this.addPickup(id, x + 80, G - 330, 'still', true);
  }

  // ---- tire swing
  private startSwing(kid: Kid) {
    if (kid.carrying) return;
    if (kid === this.wagonOwner) this.detachWagon();
    if (kid === this.kid2 && this.handsLinked) this.handsLinked = false;
    kid.setRiding(true);
    this.swing = { kid, t: 0 };
    this.swings++;
    Audio.sfx('giggle');
    if (this.swings === 2) this.time.delayedCall(1500, () => {
      this.fx.leaf.emitParticleAt(986, G - 380, 10);
      this.addPickup('oldkey', 1040, G - 360, 'still', true);
    });
  }
  private updateSwing(delta: number) {
    const s = this.swing;
    const painted = !!this.game.registry.get('painted');
    if (!s) {
      this.tire.angle *= 0.96;
      return;
    }
    s.t += delta / 1000;
    const amp = 34 * Math.min(1, s.t / 1.2) * (s.t > 5 ? Math.max(0, 1 - (s.t - 5) / 1.5) : 1);
    this.tire.angle = Math.sin(s.t * 2.4) * amp;
    const a = Phaser.Math.DegToRad(this.tire.angle);
    const L = painted ? 281 : 200;
    s.kid.setPosition(this.tire.x - Math.sin(a) * L, this.tire.y + Math.cos(a) * L + 34);
    s.kid.setAngle(this.tire.angle * 0.6);
    if (s.t > 6.5) {
      s.kid.setAngle(0);
      s.kid.setPosition(this.tire.x + 60, G - 4);
      s.kid.setRiding(false);
      (s.kid.body as Phaser.Physics.Arcade.Body).reset(s.kid.x, s.kid.y);
      s.kid.pose('cheer', 800);
      this.swing = undefined;
    }
  }

  // ---- sandbox
  private digSand(kid: Kid) {
    this.sandDigs++;
    Audio.sfx('dig');
    this.fx.dust.emitParticleAt(kid.x + kid.facing * 30, G - 30, 5);
    this.fx.dirt.emitParticleAt(kid.x + kid.facing * 30, G - 30, 5);
    if (this.sandDigs === 2) this.addPickup('marble', 1560, G - 60, 'still', true);
    else if (this.sandDigs === 4) this.addPickup('dino', 1600, G - 60, 'still', true);
    else if (this.sandDigs > 4 && this.sandDigs % 3 === 0) this.say(kid, 'Just sand!', 1200, -130, true);
  }

  // ---- sprinkler
  private toggleSprinkler() {
    this.sprinklerOn = !this.sprinklerOn;
    if (this.sprinklerOn) {
      this.water.start();
      Audio.sfx('splash');
      this.tweens.add({ targets: this.rainbow, alpha: 0.9, duration: 1800 });
      this.time.delayedCall(1800, () => this.sprinklerOn && this.awardSticker('rainbow'));
    } else {
      this.water.stop();
      this.tweens.add({ targets: this.rainbow, alpha: 0, duration: 1200 });
    }
  }

  // ---- fetch
  private takeToy!: Interactable;
  private pickToy(kid: Kid, toy: Phaser.GameObjects.Image) {
    toy.setData('free', false).setVisible(false);
    this.tweens.killTweensOf(toy);
    kid.setCarry(toy.getData('kind'), toy.texture.key);
    // found toys join the hotbar
    Save.setFlag(`toy_${toy.getData('kind')}`);
  }
  /** hotbar: get the toy out, or throw it if it is already in hand */
  protected useToy(kid: Kid, id: string) {
    const toy = this.toyOf(id)!;
    if (kid.carrying === id) return this.useCarried(kid);
    if (kid.carrying || kid.riding) return;
    if (this.dog?.holding === toy) {
      if (Math.abs(this.dog.x - kid.x) < 170) {
        this.dog.takeToy();
        this.pickToy(kid, toy);
      } else this.say(kid, 'He has it! Call him over.', 1500, -150, true);
      return;
    }
    if (toy.getData('free')) this.pickToy(kid, toy);
  }
  private toyOf(kind: string | null) {
    return kind === 'ball' ? this.ball : kind === 'frisbee' ? this.frisbee : undefined;
  }
  protected useCarried(kid: Kid) {
    const toy = this.toyOf(kid.carrying);
    if (!toy) return;
    const disc = toy === this.frisbee;
    kid.setCarry(null);
    kid.pose('cheer', 400);
    toy.setVisible(true).setPosition(kid.x + kid.facing * 24, kid.y - 70).setData('landed', false).setData('thrownAt', this.time.now).setAngle(0).setFlipX(false).setDepth(23);
    const tx = Phaser.Math.Clamp(kid.x + kid.facing * (disc ? 980 : 520), 80, W - 80);
    const rest = G - toy.displayHeight / 2 - 2;
    Audio.sfx('flip');
    const landed = () => {
      toy.setData('landed', true);
      if (!(this.dog?.withKids && (this.dog.chasing(toy) || this.dog.fetch(toy, kid)))) toy.setData('free', true);
    };
    // the dog is off as soon as it leaves the hand
    if (this.dog?.withKids) this.dog.fetch(toy, kid);
    if (disc) {
      // a Frisbee climbs a little, then floats flat for a long way before it settles
      this.tweens.add({ targets: toy, x: tx, duration: 2300, ease: 'Sine.out' });
      this.tweens.add({ targets: toy, y: kid.y - 150, duration: 500, ease: 'Sine.out', onComplete: () =>
        this.tweens.add({ targets: toy, y: kid.y - 128, duration: 1100, ease: 'Sine.inOut', onComplete: () =>
          this.tweens.add({ targets: toy, y: rest, duration: 700, ease: 'Sine.in', onComplete: landed }) }) });
      this.tweens.add({ targets: toy, angle: { from: -10 * kid.facing, to: 6 * kid.facing }, duration: 380, yoyo: true, repeat: 2, onComplete: () => toy.setAngle(0) });
    } else {
      this.tweens.add({ targets: toy, x: tx, duration: 900, ease: 'Sine.out' });
      this.tweens.add({ targets: toy, y: kid.y - 240, duration: 420, ease: 'Quad.out', onComplete: () =>
        this.tweens.add({ targets: toy, y: rest, duration: 480, ease: 'Bounce.out', onComplete: landed }) });
      this.tweens.add({ targets: toy, angle: 720 * kid.facing, duration: 900 });
    }
  }

  // ---- wagon
  private toggleWagon(kid: Kid) {
    if (this.wagonOwner) {
      this.detachWagon();
      return;
    }
    if (kid.toddler) {
      // the little one climbs in and waits for a ride
      this.seat(kid);
      return;
    }
    this.wagonOwner = kid;
    const other = this.kid2;
    if (!other.riding && Math.abs(other.x - this.wagon.x) < 260) this.seat(other);
  }
  private seat(kid: Kid) {
    if (this.handsLinked) this.handsLinked = false;
    this.wagonRider = kid;
    kid.setRiding(true);
    if (this.wagonFront) kid.setDepth(19.5);
    Audio.sfx('giggle');
  }
  private detachWagon() {
    this.wagonOwner = undefined;
    const r = this.wagonRider;
    if (r) {
      this.wagonRider = undefined;
      r.setRiding(false);
      r.setDepth(r.toddler ? 21 : 22);
      r.setPosition(this.wagon.x, G - 4);
      (r.body as Phaser.Physics.Arcade.Body).reset(r.x, r.y);
    }
  }
  protected onRidingInteract(kid: Kid) {
    // a riding kid can hop out with the interact button
    if (kid === this.wagonRider) {
      const owner = this.wagonOwner;
      this.detachWagon();
      this.wagonOwner = owner;
    }
    return false;
  }
  private updateWagon() {
    const o = this.wagonOwner;
    if (o) {
      const tx = o.x - o.facing * (this.wagonFront ? 142 : 130);
      this.wagon.x += (tx - this.wagon.x) * 0.12;
      this.wagon.setFlipX(o.facing < 0);
      this.wagon.x = Phaser.Math.Clamp(this.wagon.x, 120, W - 120);
    }
    this.wagonFront?.setPosition(this.wagon.x, this.wagon.y).setFlipX(this.wagon.flipX);
    this.drawWagonHandle();
    const r = this.wagonRider;
    if (r) {
      r.setPosition(this.wagon.x - (this.wagon.flipX ? -6 : 6), G - (this.wagonFront ? (r.toddler ? 40 : 34) : 58));
      r.setFlipX(this.wagon.flipX);
      if (controls.p2Active && r === this.kid2 && controls.p2.jumpPressed) {
        const owner = this.wagonOwner;
        this.detachWagon();
        this.wagonOwner = owner;
      }
    }
  }

  /** the painted wagon comes with its handle sticking up: take that off, so a handle can be drawn into a hand */
  /** the yard wakes up as the boys cross it: birds off the fence, a squirrel up the tree, a bunny in the grass */
  private comeToLife() {
    const has = (k: string) => this.textures.exists(k);
    if (this.dusk) return;
    if (has('bird') && has('bird_fly')) {
      const flock = [1240, 1296, 1372, 1420].map((x, i) => this.add.image(x, G - 150, 'bird').setOrigin(0.5, 1).setDepth(-64).setFlipX(i % 2 === 0));
      flock.forEach((b, i) => this.tweens.add({ targets: b, y: b.y - 5, duration: 120, yoyo: true, repeat: -1, repeatDelay: 1400 + i * 610 }));
      this.beat(1120, () => {
        Audio.sfx('whistle');
        flock.forEach((b, i) => this.time.delayedCall(i * 130, () => {
          this.passBy('bird', b.x, b.x + 900 + i * 120, b.y - 20, 3200 + i * 300, { depth: -64, y1: G - 620 - i * 30, flap: 'bird_fly' });
          b.destroy();
        }));
      });
    }
    if (has('squirrel')) {
      const sq = this.add.image(560, G - 4, 'squirrel').setOrigin(0.5, 1).setDepth(-9);
      this.tweens.add({ targets: sq, scaleY: 1.06, duration: 300, yoyo: true, repeat: -1 });
      this.beat(430, () => {
        // he bolts for the big tree and scampers up the trunk
        this.tweens.killTweensOf(sq);
        sq.setScale(1);
        this.tweens.add({ targets: sq, x: 800, duration: 700, ease: 'Sine.in' });
        this.tweens.add({ targets: sq, y: G - 26, duration: 120, yoyo: true, repeat: 2 });
        this.time.delayedCall(720, () => {
          sq.setAngle(-80).setOrigin(0.5, 0.8);
          this.tweens.add({ targets: sq, y: G - 420, x: 812, duration: 1100, ease: 'Sine.out', onComplete: () => {
            this.fx.leaf?.emitParticleAt(820, G - 430, 5);
            sq.destroy();
          } });
        });
      });
    }
    if (has('butterfly')) {
      this.beat(1950, () => {
        for (let i = 0; i < 5; i++) {
          const x = 2040 + i * 46;
          const b = this.passBy('butterfly', x, x + Phaser.Math.Between(260, 620), G - 30, 6000 + i * 500, { depth: 16, y1: G - 280 - i * 34, scale: 0.8 });
          this.tweens.add({ targets: b, scaleX: 0.25, duration: 110, yoyo: true, repeat: -1 });
          this.tweens.add({ targets: b, alpha: 0, delay: 5000, duration: 900 });
        }
      });
    }
    if (has('kite')) {
      this.beat(2300, () => {
        // a neighbour's kite climbs up over the back fence
        const kt = this.passBy('kite', 2760, 2900, G - 200, 4200, { depth: -72, y1: G - 560, ease: 'Sine.out', keep: true, scale: 0.8 });
        this.tweens.add({ targets: kt, angle: { from: -9, to: 9 }, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.time.delayedCall(4300, () => this.tweens.add({ targets: kt, x: kt.x + 60, y: kt.y - 24, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
      });
    }
    if (has('bunny')) {
      const bun = this.add.image(3180, G - 4, 'bunny').setOrigin(0.5, 1).setDepth(3).setVisible(false);
      this.beat(2620, () => {
        bun.setVisible(true).setX(3420);
        this.tweens.add({ targets: bun, x: 3180, duration: 1500 });
        this.tweens.add({ targets: bun, y: G - 40, duration: 250, yoyo: true, repeat: 2, ease: 'Sine.out' });
        bun.setFlipX(true);
      });
      this.beat(3040, () => {
        // close enough: off he goes in big hops
        bun.setFlipX(false);
        this.tweens.add({ targets: bun, x: W + 300, duration: 3000, onComplete: () => bun.destroy() });
        this.tweens.add({ targets: bun, y: G - 70, duration: 250, yoyo: true, repeat: 5, ease: 'Sine.out' });
      });
    }
  }

  private cutWagonHandle() {
    if (this.game.registry.get('wagonCut')) return;
    const t = this.textures.get('wagon') as Phaser.Textures.CanvasTexture;
    if (!t.getContext || t.width !== 150) return;
    const c = t.getContext();
    c.clearRect(0, 0, 150, 43);
    for (let y = 43; y < 73; y++) {
      const x = 129 + (y - 43) * 0.53 - 2.5;
      c.clearRect(x, y, 150 - x, 1);
    }
    t.refresh();
    this.game.registry.set('wagonCut', true);
  }
  /** the handle: from the tow bar to the hand of whoever pulls, or resting up against the wagon */
  private drawWagonHandle() {
    const g = this.wagonHandle;
    if (!g) return;
    const w = this.wagon;
    const dir = w.flipX ? -1 : 1;
    const px = w.x + dir * 70;
    const py = w.y - 35;
    let hx = px - dir * 30;
    let hy = py - 84;
    const o = this.wagonOwner;
    if (o) {
      const h = HAND_AT[o.tex]?.[Number(o.frame.name)]?.[0];
      hx = o.x + (h ? h.x : -6) * o.facing;
      hy = o.y + (h ? h.y : -62);
    }
    g.clear();
    g.lineStyle(5, 0x1c1714, 1).lineBetween(px, py, hx, hy);
    g.lineStyle(2, 0x5a524c, 1).lineBetween(px, py - 1.5, hx, hy - 1.5);
    // the grip
    const a = Math.atan2(hy - py, hx - px);
    g.lineStyle(8, 0x3a2a20, 1).lineBetween(hx - Math.cos(a) * 9, hy - Math.sin(a) * 9, hx + Math.cos(a) * 3, hy + Math.sin(a) * 3);
    g.setDepth(o ? o.depth - 0.4 : 19.2);
  }

  // ------------------------------------------------------------ per-frame
  update(time: number, delta: number) {
    super.update(time, delta);
    this.updateSwing(delta);
    this.updateWagon();
    // the dog cannot keep still while somebody is holding one of his toys
    const holder = [this.kid1, this.kid2].find((k) => this.toyOf(k.carrying));
    if (holder && this.dog?.withKids && !this.dog.excited) this.dog.excite(holder);
    const held = this.dog?.holding;
    if (held) this.takeToy.label = held === this.frisbee ? 'Take Frisbee' : 'Take ball';
    const kids = [this.kid1, this.kid2];

    // puddles: a splash and a giggle, never a problem
    // who has just come down from a jump (checked once, before the puddles)
    for (const k of kids) {
      const was = this.airborne.get(k) || false;
      this.justLanded.set(k, was && k.onFloor);
      this.airborne.set(k, !k.onFloor && !k.riding);
    }
    for (const p of this.puddles) {
      for (const k of kids) {
        const b = k.body as Phaser.Physics.Arcade.Body;
        if (Math.abs(k.x - p.x) > p.w / 2 - 10 || !k.onFloor || k.riding) continue;
        if (this.justLanded.get(k)) {
          // jumped in with both feet: a proper splash, and the water climbs their clothes
          this.splash(k.x, 1);
          k.addWet(0.3);
          if (Math.random() < 0.6) Audio.sfx('giggle');
          const other = k === this.kid1 ? this.kid2 : this.kid1;
          if (Math.abs(other.x - k.x) < 110) other.addWet(0.08);
        } else if (Math.abs(b.velocity.x) > 60 && time - this.lastSplash > 260) {
          this.lastSplash = time;
          this.splash(k.x, 0.1);
          k.addWet(0.035);
          if (Math.random() < 0.15) Audio.sfx('giggle');
        }
      }
      if (this.dog && Math.abs(this.dog.x - p.x) < p.w / 2) {
        this.dog.splash();
        if (time > this.dogRipple && Math.abs((this.dog.body as Phaser.Physics.Arcade.Body).velocity.x) > 60) {
          this.dogRipple = time + 240;
          this.splashFx.emitParticleAt(this.dog.x, G - 2, 4);
          this.ripple(this.dog.x);
        }
      }
    }
    // sprinkler shower
    if (this.sprinklerOn) {
      for (const k of kids) {
        if (Math.abs(k.x - 2050) < 150 && time - this.lastSplash > 500) {
          this.lastSplash = time;
          this.fx.drop.emitParticleAt(k.x, k.y - 80, 4);
          k.addWet(0.06);
          if (Math.random() < 0.3) Audio.sfx('giggle');
        }
      }
      if (this.dog && Math.abs(this.dog.x - 2050) < 150) this.dog.splash();
    }

    // the cat keeps its distance
    const cat = this.cat;
    if (cat && !cat.getData('gone')) {
      const scare = kids.some((k) => Math.abs(k.x - cat.x) < 250) || (this.dog && this.dog.withKids && Math.abs(this.dog.x - cat.x) < 300);
      if (scare) {
        cat.setData('gone', true);
        Audio.sfx('meow');
        cat.play('cat_run');
        this.cat = undefined;
        this.tweens.add({ targets: cat, x: cat.x + 900, duration: 2200, onComplete: () => cat.destroy() });
        this.time.delayedCall(300, () => this.addPickup('bottlecap', 3440, G - 150, 'still', true));
      }
    }

    // ambient butterflies scatter from zoomies and curious kids
    for (const b of this.flies) {
      const ph = b.getData('ph') + delta / 1000;
      b.setData('ph', ph);
      let flee = b.getData('flee');
      const dogNear = this.dog && this.dog.mode === 'zoom' && Math.abs(this.dog.x - b.x) < 200;
      if (dogNear || kids.some((k) => Phaser.Math.Distance.Between(k.x, k.y - 60, b.x, b.y) < 70)) flee = 1;
      flee = Math.max(0, flee - delta / 2500);
      b.setData('flee', flee);
      b.x = b.getData('hx') + Math.sin(ph * 0.8) * 90;
      b.y = b.getData('hy') + Math.sin(ph * 1.7) * 30 - flee * 170;
    }

    // gate on the right: leave through it with an imagination prop
    const k1 = this.kid1;
    if (k1.x > W - 70 && !this.launching && !this.busy) {
      if (this.dusk) {
        if (time - this.hinted > 4000) {
          this.hinted = time;
          this.say(k1, 'Dinner time!\nHome is the other way.', 2200, -130, true);
        }
      } else if (Save.prop(WORLDS[0].id)) this.launch();
      else if (time - this.hinted > 5000) {
        this.hinted = time;
        this.say(k1, 'Let us take the rocket box!', 2400, -130, true);
      }
    }
  }
}
