// Cowboy world, reached by riding the rocking horse in the living room. A painted desert at
// golden hour: mesas, cacti, a log cabin, a friendly pony, rolling tumbleweeds, hay bales to
// climb, things to find, and a campfire at the end of the trail.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { atmosphere } from '../fx/Atmosphere';
import { PlayScene } from './PlayScene';
import { tileStrip } from '../ui/widgets';

const W = 8700;
/** the campfire at the very end of the trail */
const FIRE = 8380;
const G = 600;

export class Cowboy extends PlayScene {
  private finished = false;
  private pony!: Phaser.GameObjects.Image;
  private fire!: Phaser.GameObjects.Image;
  private ponyPets = 0;
  private weeds: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Cowboy');
  }

  create(data: { x?: number }) {
    this.outfit = 'cowboy';
    this.setupWorld(W, 720, G, 2400, true);
    this.finished = false;
    this.ponyPets = 0;
    this.weeds = [];
    Audio.setMood('cowboy');
    this.game.registry.set('modal', false);

    // ---- backdrop: sunset sky, far mesas, nearer buttes, the trail
    this.backdrop('desert_sky');
    tileStrip(this, 'mesas', -700, W * 0.15 + 2200, G - 420, -92, 0.15).forEach((t) => t.setAlpha(0.95));
    tileStrip(this, 'buttes', -700, W * 0.4 + 2200, G - 330, -86, 0.4);
    tileStrip(this, 'dry_grass', -700, W * 0.7 + 1600, G - 118, -80, 0.7).forEach((t) => t.setAlpha(0.7));
    tileStrip(this, 'ranch_fence', -700, 1800, G - 128, -70);
    tileStrip(this, 'sand', -700, W + 700, G - 8, -60);
    const near = tileStrip(this, 'dry_grass', -900, W * 1.3 + 1400, G + 40, 60, 1.3);
    near.forEach((t, i) => t.setTint(0x6a4a3a).setFlipX(i % 2 === 1));

    const lm = atmosphere(this, 'cowboy', { ground: G, worldW: W, grass: near, lamps: [{ x: FIRE, y: G - 70, r: 520, color: 0xffa040, a: 0.95, flicker: 0.35 }] });

    // ---- scenery
    [[620, 1], [1500, 0.8], [2650, 1.1], [3300, 0.7], [4500, 0.9]].forEach(([x, s]) => this.add.image(x, G + 8, 'cactus').setOrigin(0.5, 1).setDepth(-12).setScale(s));
    [[880, 0.9], [2050, 1], [3640, 0.8], [4470, 1.1]].forEach(([x, s]) => this.add.image(x, G + 6, 'cactus_small').setOrigin(0.5, 1).setDepth(3).setScale(s));
    // buildings at grown-up size: the door is taller than a dad, not level with the boys
    this.add.image(2300, G + 10, 'cabin').setOrigin(0.5, 1).setDepth(-15).setScale(1.38);
    this.add.image(3540, G + 10, 'boulder').setOrigin(0.5, 1).setDepth(-11);

    // ---- the way home: the rocking horse, standing in the desert
    const rh = this.add.image(200, G + 4, 'rocking_horse').setOrigin(0.5, 1).setDepth(5).setScale(0.9);
    this.tweens.add({ targets: rh, angle: { from: -2, to: 2 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.addInteract({ label: 'Ride home', x: 200, y: G - 90, r: 95, enabled: () => !this.finished, action: () => this.go('House', { x: 1380 }, [255, 236, 210]) });

    // ---- a friendly pony by the fence
    this.pony = this.add.image(1200, G + 4, 'pony').setOrigin(0.5, 1).setDepth(4).setFlipX(true);
    this.tweens.add({ targets: this.pony, scaleY: 1.015, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.addInteract({ label: 'Pet', x: 1200, y: G - 90, r: 110, action: () => this.petPony() });

    // ---- hay bales to climb, with treasure up top
    this.addPlatform(1820, G - 100, 'hay', 6).setOrigin(0.5, 0);
    this.addPlatform(1960, G - 200, 'hay', 6).setOrigin(0.5, 0);
    this.add.image(1890, G + 6, 'hay').setOrigin(0.5, 1).setDepth(2);
    this.addPickup('sheriffstar', 1960, G - 250);
    this.addPickup('car_orange', 1180, G - 20);
    this.addPickup('car_green', 2950, G - 20);
    this.addPlatform(3540, G - 120, 'boulder', 30).setVisible(false);
    this.addPickup('desertrose', 3560, G - 170);

    // ---- other finds
    this.addPickup('feather', 3250, G - 220, 'flutter');
    // ---- the windmill by the water trough: the wheel turns in the evening breeze
    this.add.image(2800, G + 10, 'mill_tower').setOrigin(0.5, 1).setDepth(-13);
    const wheel = this.add.image(2800, G - 360, 'mill_wheel').setDepth(-12);
    this.wheel = wheel;
    this.tweens.add({ targets: wheel, angle: '+=360', duration: 9000, repeat: -1 });
    this.add.image(2990, G + 8, 'trough').setOrigin(0.5, 1).setDepth(3);
    this.addInteract({ label: 'Splash', x: 3010, y: G - 50, r: 90, action: (k) => this.splash(k) });
    // ---- a covered wagon to climb, with something left on top of the bonnet
    this.add.image(4190, G + 6, 'wagon_west').setOrigin(0.5, 1).setDepth(-10);
    this.addPlatform(3930, G - 100, 'hay', 6).setOrigin(0.5, 0);
    this.add.image(4010, G + 6, 'hay').setOrigin(0.5, 1).setDepth(2);
    this.addPlatform(4010, G - 200, 'hay', 6).setOrigin(0.5, 0);
    for (const x of [4130, 4250]) this.addPlatform(x, G - 266, 'hay', 0).setVisible(false);
    this.addPickup('arrowhead', 4200, G - 290);
    this.pois.push({ x: 2990 }, { x: 4160 });
    if (!Save.has('goldnugget')) {
      const mound = this.add.image(3760, G + 4, 'mound').setOrigin(0.5, 1).setDepth(2).setTint(0xd9a06a);
      this.digSpots.push({ x: 3760, id: 'goldnugget', dug: false, mound });
    }
    this.pois.push({ x: 1200 }, { x: 2300 }, { x: 3540 });

    // ---- the campfire at the end of the trail
    this.add.image(FIRE, G + 8, 'campfire').setOrigin(0.5, 1).setDepth(3);
    this.fire = this.add.image(FIRE, G - 18, 'flame_big').setOrigin(0.5, 1).setDepth(4).setBlendMode(Phaser.BlendModes.SCREEN).setScale(0.2).setAlpha(0);
    const lit = Save.hasSticker('cowboy');
    if (lit) this.lightFire(false);
    lm.lights[0].on = lit;
    this.addInteract({ label: 'Light it', x: FIRE, y: G - 80, r: 110, enabled: () => !this.finished, action: () => this.finish(lm.lights[0]) });

    this.farTrail();

    // ---- kids and dog
    this.spawnKids(data?.x ?? 360, G - 4);
    this.kidLights(lm, 230, 0xffe0b8, 0.45);
    if (this.game.registry.get('dogWith')) this.spawnDog(this.kid1.x - 150, G - 4, 'cowboy', false);

    // tumbleweeds roll by now and then
    this.time.addEvent({ delay: 5200, loop: true, callback: () => this.tumble() });
    this.time.delayedCall(1500, () => this.tumble());

    this.comeToLife();
    this.softGlow(0.2);
    if (!Save.flag('cowboyHint')) {
      Save.setFlag('cowboyHint');
      this.time.delayedCall(1200, () => this.game.events.emit('hint', 'Yee-haw! Say hi to the pony, climb the hay, and find the campfire'));
    }
  }

  private dusk!: Phaser.GameObjects.Rectangle;
  private duskStars: Phaser.GameObjects.Image[] = [];
  private wheel?: Phaser.GameObjects.Image;
  private pdogs: { x: number; img: Phaser.GameObjects.Image; up: boolean }[] = [];
  private cow?: Phaser.GameObjects.Image;

  /** the second half of the trail: prairie dog town, the ranch, the little frontier street, and coyote rock */
  private farTrail() {
    const T = this.textures;
    const has = (k: string) => T.exists(k);
    [[5080, 0.9], [5990, 1.1], [6720, 0.8], [7760, 1], [8600, 0.9]].forEach(([x, s]) => this.add.image(x, G + 8, 'cactus').setOrigin(0.5, 1).setDepth(-12).setScale(s));
    [[4800, 1], [5640, 0.8], [6880, 1], [8120, 0.9]].forEach(([x, s]) => this.add.image(x, G + 6, 'cactus_small').setOrigin(0.5, 1).setDepth(3).setScale(s));
    // prairie dog town: five burrows, somebody home in each
    this.pdogs = [];
    [5220, 5370, 5530, 5700, 5860].forEach((x) => {
      if (has('prairie_dog')) {
        const img = this.add.image(x, G - 4, 'prairie_dog').setOrigin(0.5, 1).setDepth(1).setScale(1, 0).setFlipX(true);
        this.pdogs.push({ x, img, up: false });
      }
      this.add.image(x, G + 6, 'mound').setOrigin(0.5, 1).setDepth(2).setTint(0xd9a06a).setScale(0.8);
    });
    // the ranch: a longhorn behind the rail fence
    tileStrip(this, 'ranch_fence', 6040, 6700, G - 128, -70);
    if (has('longhorn')) {
      this.cow = this.add.image(6380, G + 2, 'longhorn').setOrigin(0.5, 1).setDepth(-71);
      this.tweens.add({ targets: this.cow, scaleY: 1.012, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.addInteract({ label: 'Say hi', x: 6380, y: G - 90, r: 110, action: () => this.moo() });
    }
    this.addPlatform(6820, G - 100, 'hay', 6).setOrigin(0.5, 0);
    // the frontier street: a water tower and the general store, lamps lit for the evening
    if (has('water_tower')) this.add.image(6930, G + 10, 'water_tower').setOrigin(0.5, 1).setDepth(-14).setScale(1.25);
    if (has('saloon')) {
      this.add.image(7420, G + 14, 'saloon').setOrigin(0.5, 1).setDepth(-15).setScale(1.32);
      this.addInteract({ label: 'Knock', x: 7400, y: G - 90, r: 110, action: (k) => this.storeMusic(k) });
    }
    this.add.image(7990, G + 10, 'boulder').setOrigin(0.5, 1).setDepth(-11);
    if (has('coyote')) this.add.image(7990, G - 122, 'coyote').setOrigin(0.5, 1).setDepth(-12).setName('coyote');
    this.pois.push({ x: 5530 }, { x: 6380 }, { x: 7400 });
    // walking on, the sun goes down: the sky deepens and the first stars come out
    this.dusk = this.add.rectangle(640, 360, 1280 / this.minZoom + 40, 720 / this.minZoom + 40, 0x241a52, 1).setScrollFactor(0).setDepth(38).setAlpha(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.duskStars = [];
    for (let i = 0; i < 34; i++) this.duskStars.push(this.add.image(Phaser.Math.Between(-150, 1430), Phaser.Math.Between(-80, 330), 'p_spark').setScrollFactor(0).setDepth(-95).setScale(Phaser.Math.FloatBetween(0.15, 0.4)).setAlpha(0));
  }

  /** moments that happen as the boys walk the trail */
  private comeToLife() {
    const has = (k: string) => this.textures.exists(k);
    const k = () => this.kid1.x;
    const hawk = () => {
      if (!has('hawk')) return;
      Audio.sfx('whistle');
      this.passBy('hawk', k() - 1000, k() + 1500, 190, 11000, { sf: 0.7, depth: -84, y1: 110, scale: 0.9 });
    };
    this.beat(760, hawk);
    this.beat(1020, () => {
      // the pony trots a few steps along the fence to meet them
      Audio.sfx('neigh');
      this.tweens.add({ targets: this.pony, x: this.pony.x - 60, duration: 900, ease: 'Sine.inOut' });
      this.tweens.add({ targets: this.pony, y: this.pony.y - 8, duration: 150, yoyo: true, repeat: 2 });
    });
    this.beat(2120, () => {
      // somebody is home in the cabin: smoke starts up the chimney
      this.add.particles(2399, G - 442, 'p_dust', { speedY: { min: -60, max: -30 }, speedX: { min: 4, max: 26 }, lifespan: 3200, scale: { start: 0.5, end: 2.2 }, alpha: { start: 0.5, end: 0 }, frequency: 240, tint: 0xd9c8c0 }).setDepth(-14);
      this.say({ x: 2300, y: G - 210 }, 'Howdy, partners!', 2000, -60, true);
    });
    this.beat(2680, () => {
      // a gust: the windmill races, dust blows and tumbleweeds come bowling through
      if (this.wheel) this.tweens.add({ targets: this.wheel, angle: '+=1440', duration: 3800, ease: 'Cubic.out' });
      this.fx.dust.emitParticleAt(k() + 200, G - 20, 14);
      this.tumble();
      this.time.delayedCall(700, () => this.tumble());
    });
    this.beat(3900, () => {
      if (!has('jackrabbit')) return;
      this.fx.dust.emitParticleAt(4120, G - 10, 6);
      this.passBy('jackrabbit', 4110, 5600, G - 26, 3600, { depth: 16, bob: 74, bobMs: 240 });
    });
    this.beat(4700, () => {
      // far off, the evening train crosses the plain
      if (!has('train')) return;
      Audio.sfx('whistle');
      this.time.delayedCall(500, () => Audio.sfx('whistle'));
      const tr = this.passBy('train', k() * 0.4 - 1000, k() * 0.4 + 2100, G - 152, 21000, { sf: 0.4, depth: -83, scale: 0.72 });
      const smoke = this.add.particles(0, 0, 'p_dust', { speedY: { min: -40, max: -20 }, speedX: { min: -50, max: -20 }, lifespan: 2600, scale: { start: 0.35, end: 1.6 }, alpha: { start: 0.6, end: 0 }, frequency: 150, tint: 0xe8d8d0 }).setDepth(-83).setScrollFactor(0.4, 1);
      smoke.startFollow(tr, 178, -44);
      this.time.delayedCall(21000, () => smoke.destroy());
    });
    this.beat(5900, hawk);
    this.beat(6100, () => this.moo());
    this.beat(7080, () => {
      // music drifts out of the store
      [0, 500, 1000, 1500].forEach((d) => this.time.delayedCall(d, () => {
        this.fx.note.emitParticleAt(7400 + Phaser.Math.Between(-40, 40), G - 150, 2);
        Audio.sfx('star');
      }));
    });
    this.beat(7700, () => {
      const c = this.children.getByName('coyote') as Phaser.GameObjects.Image | null;
      if (!c) return;
      Audio.sfx('whistle');
      this.tweens.add({ targets: c, angle: { from: 0, to: -6 }, duration: 700, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
      this.say({ x: 7990, y: G - 270 }, 'Aroooooo!', 2200, -20, true);
    });
  }

  private moos = 0;
  private moo() {
    if (!this.cow) return;
    this.moos++;
    Audio.sfx('bark');
    this.cow.setFlipX(this.kid1.x > this.cow.x);
    this.tweens.add({ targets: this.cow, angle: { from: -2, to: 0 }, duration: 400, ease: 'Back.out' });
    this.say({ x: this.cow.x, y: this.cow.y }, this.moos % 2 ? 'Mooooo!' : 'Moo?', 1600, -190, true);
  }
  private storeMusic(kid: { x: number; y: number }) {
    this.fx.note.emitParticleAt(7400, G - 160, 8);
    [0, 140, 280, 420].forEach((d) => this.time.delayedCall(d, () => Audio.sfx('star')));
    this.say(kid, 'Somebody is playing the piano!', 2000, -150, true);
  }

  private petPony() {
    this.ponyPets++;
    Audio.sfx('neigh');
    this.fx.heart.emitParticleAt(this.pony.x, this.pony.y - 170, 4);
    this.tweens.add({ targets: this.pony, angle: { from: -3, to: 0 }, duration: 300, ease: 'Back.out' });
    if (this.ponyPets === 2) this.addPickup('horseshoe', this.pony.x - 90, G - 40, 'still', true);
    this.say({ x: this.pony.x, y: this.pony.y }, Phaser.Utils.Array.GetRandom(['Neigh!', 'Hrrrmph!', '*happy snort*']), 1500, -200, true);
  }

  private splashes = 0;
  private splash(kid: { x: number; y: number; pose: (n: string, ms: number) => void }) {
    Audio.sfx('splash');
    this.fx.drop.emitParticleAt(3000, G - 60, 14);
    this.splashes++;
    if (this.dog?.withKids) this.dog.chase(2960);
    if (this.splashes === 3) this.say(kid, 'Cool and wet!', 1500, -150, true);
  }

  private tumble() {
    if (this.weeds.length > 2) return;
    const cam = this.cameras.main;
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? cam.worldView.x - 120 : cam.worldView.right + 120;
    const w = this.add.image(x, G - 40, 'tumbleweed').setDepth(16).setScale(Phaser.Math.FloatBetween(0.7, 1.1));
    this.weeds.push(w);
    const dir = fromLeft ? 1 : -1;
    const dist = cam.worldView.width + 400;
    const ms = dist * 4.2;
    this.tweens.add({ targets: w, x: x + dir * dist, angle: dir * 900, duration: ms, onComplete: () => { w.destroy(); this.weeds = this.weeds.filter((q) => q !== w); } });
    this.tweens.add({ targets: w, y: G - 90, duration: 330, yoyo: true, repeat: Math.floor(ms / 660), ease: 'Sine.out' });
  }

  private lightFire(burst: boolean) {
    this.fire.setAlpha(1);
    this.tweens.add({ targets: this.fire, scale: 1, duration: burst ? 700 : 1, ease: 'Back.out' });
    this.tweens.add({ targets: this.fire, scaleX: { from: 0.94, to: 1.06 }, scaleY: { from: 1.05, to: 0.95 }, duration: 260, yoyo: true, repeat: -1, delay: 700, ease: 'Sine.inOut' });
    this.add.particles(FIRE, G - 70, 'p_spark', { speedY: { min: -140, max: -60 }, speedX: { min: -30, max: 30 }, lifespan: 1400, scale: { start: 0.35, end: 0 }, tint: [0xffc060, 0xff8a40], blendMode: 'ADD', frequency: 120 }).setDepth(5);
  }

  private finish(light: { on?: boolean }) {
    this.finished = true;
    this.busy = true;
    if (this.fire.alpha === 0) this.lightFire(true);
    light.on = true;
    Audio.sfx('cheer');
    this.kid1.pose('cheer', 2500);
    this.kid2.pose('cheer', 2500);
    this.time.delayedCall(900, () => this.awardSticker('cowboy'));
    this.time.delayedCall(3400, () => {
      Audio.sfx('dinner');
      const cam = this.cameras.main;
      this.say({ x: cam.worldView.centerX, y: cam.worldView.y + 210 }, 'Mom:  "Dinner time, partners!"', 3200, 0).setDepth(90);
    });
    this.time.delayedCall(7000, () => {
      this.game.registry.set('dinner', true);
      this.busy = false;
      this.go('House', { x: 1380 }, [110, 70, 60]);
    });
  }

  update(time: number, delta: number) {
    super.update(time, delta);
    // the further along the trail, the later in the evening
    const late = Phaser.Math.Clamp((this.kid1.x - 4300) / 3600, 0, 1);
    this.dusk.setAlpha(late * 0.34);
    this.duskStars.forEach((s, i) => s.setAlpha(Math.max(0, late * 1.4 - 0.25 - (i % 5) * 0.06) * (0.6 + 0.4 * Math.sin(time / 500 + i))));
    // prairie dogs pop up as the boys come near, and duck when they get too close
    for (const p of this.pdogs) {
      const d = Math.abs(this.kid1.x - p.x);
      const want = d < 330 && d > 85;
      if (want !== p.up) {
        p.up = want;
        this.tweens.killTweensOf(p.img);
        this.tweens.add({ targets: p.img, scaleY: want ? 1 : 0, duration: want ? 260 : 130, ease: want ? 'Back.out' : 'Sine.in' });
        if (want) Audio.sfx('select');
        p.img.setFlipX(this.kid1.x < p.x);
      }
    }
    // a tumbleweed bumps a kid who is standing in its way, which makes them hop
    for (const w of this.weeds) {
      for (const k of [this.kid1, this.kid2]) {
        if (k.onFloor && Math.abs(k.x - w.x) < 40 && Math.abs(k.y - 40 - w.y) < 70 && !k.riding) {
          (k.body as Phaser.Physics.Arcade.Body).velocity.y = -520;
          Audio.sfx('bonk');
        }
      }
    }
  }
}
