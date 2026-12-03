// Cowboy world, reached by riding the rocking horse in the living room. A painted desert at
// golden hour: mesas, cacti, a log cabin, a friendly pony, rolling tumbleweeds, hay bales to
// climb, things to find, and a campfire at the end of the trail.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { atmosphere } from '../fx/Atmosphere';
import { PlayScene } from './PlayScene';
import { tileStrip } from '../ui/widgets';

const W = 5200;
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

    const lm = atmosphere(this, 'cowboy', { ground: G, worldW: W, grass: near, lamps: [{ x: 4900, y: G - 70, r: 520, color: 0xffa040, a: 0.95, flicker: 0.35 }] });

    // ---- scenery
    [[620, 1], [1500, 0.8], [2650, 1.1], [3300, 0.7], [4500, 0.9]].forEach(([x, s]) => this.add.image(x, G + 8, 'cactus').setOrigin(0.5, 1).setDepth(-12).setScale(s));
    [[880, 0.9], [2050, 1], [3640, 0.8], [4470, 1.1]].forEach(([x, s]) => this.add.image(x, G + 6, 'cactus_small').setOrigin(0.5, 1).setDepth(3).setScale(s));
    this.add.image(2300, G + 10, 'cabin').setOrigin(0.5, 1).setDepth(-15);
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
    this.tweens.add({ targets: wheel, angle: 360, duration: 9000, repeat: -1 });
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
    this.add.image(4900, G + 8, 'campfire').setOrigin(0.5, 1).setDepth(3);
    this.fire = this.add.image(4900, G - 18, 'flame_big').setOrigin(0.5, 1).setDepth(4).setBlendMode(Phaser.BlendModes.SCREEN).setScale(0.2).setAlpha(0);
    const lit = Save.hasSticker('cowboy');
    if (lit) this.lightFire(false);
    lm.lights[0].on = lit;
    this.addInteract({ label: 'Light it', x: 4900, y: G - 80, r: 110, enabled: () => !this.finished, action: () => this.finish(lm.lights[0]) });

    // ---- kids and dog
    this.spawnKids(data?.x ?? 360, G - 4);
    this.kidLights(lm, 230, 0xffe0b8, 0.45);
    if (this.game.registry.get('dogWith')) this.spawnDog(this.kid1.x - 150, G - 4, 'cowboy', false);

    // tumbleweeds roll by now and then
    this.time.addEvent({ delay: 5200, loop: true, callback: () => this.tumble() });
    this.time.delayedCall(1500, () => this.tumble());

    this.softGlow(0.2);
    if (!Save.flag('cowboyHint')) {
      Save.setFlag('cowboyHint');
      this.time.delayedCall(1200, () => this.game.events.emit('hint', 'Yee-haw! Say hi to the pony, climb the hay, and find the campfire'));
    }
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
    this.add.particles(4900, G - 70, 'p_spark', { speedY: { min: -140, max: -60 }, speedX: { min: -30, max: 30 }, lifespan: 1400, scale: { start: 0.35, end: 0 }, tint: [0xffc060, 0xff8a40], blendMode: 'ADD', frequency: 120 }).setDepth(5);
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
