// World 1: Space. Floaty low-gravity hopping across pastel moons, bounce craters, a shy
// alien who has lost his teddy, stars that light up constellations, and two challenges.
import Phaser from 'phaser';
import { atmosphere } from '../fx/Atmosphere';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { CHALLENGES } from '../config/worlds';
import { Kid } from '../entities/Kid';
import { PlayScene } from './PlayScene';
import { label, tileStrip } from '../ui/widgets';

const W = 9300;
const LANTERN = 9000;
const H = 1300;
const G = 1150;

// [x, topY, texture]
const MOONS: [number, number, string][] = [
  [720, 985, 'moon_b'],
  [1060, 860, 'moon_a'],
  [1460, 950, 'moon_s'],
  [2220, 960, 'moon_a'],
  [2560, 810, 'moon_b'],
  [2900, 670, 'moon_s'],
  [3460, 965, 'moon_c'],
  [4320, 950, 'moon_b'],
  [4660, 810, 'moon_a'],
  [5010, 670, 'moon_b'],
  [5360, 520, 'moon_s'],
  [5720, 955, 'moon_a'],
  [6900, 960, 'moon_b'],
  [7240, 820, 'moon_s'],
  [8560, 950, 'moon_a'],
];
const CRATERS = [900, 2400, 4480, 5200, 7060];
const CRYSTALS: [number, number][] = [[6180, 0.8], [6300, 1.1], [6440, 0.7], [6560, 1.2], [6690, 0.9], [6800, 0.75]];
const FLOWERS = [7380, 7460, 7560, 7650, 7730];
const HOMES = [7900, 8180, 8440];
// three constellations of five stars each
const STARS: [number, number][] = [
  [480, 1070], [720, 925], [1060, 800], [1460, 890], [1760, 1060],
  [2220, 900], [2560, 750], [2900, 610], [3260, 1060], [3460, 905],
  [4320, 890], [4660, 750], [4480, 640], [5720, 895], [5960, 1060],
];
const CONSTELLATIONS: { name: string; pts: [number, number][] }[] = [
  { name: 'The Puppy', pts: [[-60, 10], [-30, -22], [8, -8], [44, -30], [56, 16]] },
  { name: 'The Rocket', pts: [[0, -42], [26, -4], [18, 34], [-18, 34], [-26, -4]] },
  { name: 'The Butterfly', pts: [[-52, -26], [-8, 0], [-48, 30], [48, 30], [52, -26]] },
];

export class Space extends PlayScene {
  private alien!: Phaser.GameObjects.Sprite;
  private alienUp = 0;
  private alienHappy = false;
  private teddy?: Phaser.GameObjects.Image;
  private starSprites: (Phaser.GameObjects.Image | undefined)[] = [];
  private conGfx!: Phaser.GameObjects.Graphics;
  private conDots: Phaser.GameObjects.Image[][] = [];
  private lantern!: Phaser.GameObjects.Image;
  private finished = false;
  private lastBounce = 0;

  constructor() {
    super('Space');
  }

  create(data: { from?: string; x?: number }) {
    this.outfit = 'space';
    this.setupWorld(W, H, G, 800, false);
    this.finished = false;
    this.starSprites = [];
    this.conDots = [];
    this.alienUp = 0;
    this.teddy = undefined;
    Audio.setMood('space');
    this.game.registry.set('modal', false);

    // ---- backdrop
    this.backdrop('space_sky');
    tileStrip(this, 'space_far', -700, W * 0.12 + 2200, 60, -90, 0.12, 0.1).forEach((t) => t.setAlpha(0.9));
    tileStrip(this, 'moon_ground', -700, W + 700, G - 16, -10);
    for (let i = 0; i < 26; i++) {
      const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(100, G - 120), 'p_spark').setDepth(-20).setScale(Phaser.Math.FloatBetween(0.2, 0.5)).setAlpha(0.7).setScrollFactor(0.7, 0.9);
      this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(900, 2600), yoyo: true, repeat: -1 });
    }

    const lm = atmosphere(this, 'space', {
      ground: G,
      worldW: W,
      lamps: [...CRATERS.map((x) => ({ x, y: G - 30, r: 240, color: 0x9fe0ff, a: 0.7, flicker: 0.2 })), { x: 8180, y: G - 90, r: 380, color: 0xffd9a0, a: 0.5, flicker: 0.1 }, { x: 6500, y: G - 60, r: 420, color: 0xb8a0ff, a: 0.45, flicker: 0.25 }, { x: LANTERN, y: G - 160, r: 460, color: 0xfff0a0, a: 0.8, flicker: 0.1 }],
    });

    // ---- constellations in the sky (fixed to the screen)
    this.conGfx = this.add.graphics().setScrollFactor(0).setDepth(-80);
    CONSTELLATIONS.forEach((c, ci) => {
      const cx = 300 + ci * 340;
      this.conDots.push(c.pts.map(([x, y]) => this.add.image(cx + x, 110 + y, 'p_star').setScrollFactor(0).setDepth(-79).setAlpha(0.25).setScale(0.6)));
    });
    this.drawConstellations(false);

    // ---- moons, craters, stars
    MOONS.forEach(([x, y, key]) => {
      const img = this.addPlatform(x, y, key);
      this.tweens.add({ targets: img, y: img.y + 5, duration: 2600 + (x % 700), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    CRATERS.forEach((x) => {
      const pad = this.add.image(x, G + 6, 'crater_pad').setDepth(1);
      this.tweens.add({ targets: pad, scaleX: 1.06, alpha: 0.85, duration: 800, yoyo: true, repeat: -1 });
    });
    STARS.forEach(([x, y], i) => {
      if (Save.data.spaceStars.includes(i)) {
        this.starSprites.push(undefined);
        return;
      }
      const s = this.add.image(x, y, 'star').setDepth(17);
      this.tweens.add({ targets: s, y: y - 8, angle: 8, duration: 1300 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.starSprites.push(s);
    });

    // ---- the rocket they imagined their cardboard box into: the way home
    this.add.image(170, G + 6, 'dream_rocket').setOrigin(0.5, 1).setDepth(5).setScale(0.9);
    this.addInteract({ label: 'Fly home', x: 170, y: G - 90, r: 95, enabled: () => !this.finished, action: () => this.go('Yard', { from: 'space' }) });

    // ---- challenge signposts
    this.signpost(1940, 'sign_meteor', 'meteor');
    this.signpost(3900, 'sign_rings', 'rings');

    // ---- the shy alien and his lost teddy
    this.alienHappy = Save.flag('alienHelped');
    this.alien = this.add.sprite(3080, G - 6, 'alien', 0).setOrigin(0.5, 1).setDepth(4);
    this.add.image(3080, G + 10, 'alien_rock').setOrigin(0.5, 1).setDepth(6);
    if (this.alienHappy) this.alien.play('alien_happy');
    this.addInteract({ label: 'Say hi', x: 3080, y: G - 60, r: 110, quiet: true, enabled: () => this.alienUp > 0.6 || this.alienHappy, action: (k) => this.talkAlien(k) });
    if (!this.alienHappy) {
      this.teddy = this.add.image(5010, 670 - 30, 'teddy').setDepth(17);
      this.tweens.add({ targets: this.teddy, angle: { from: -6, to: 6 }, duration: 1200, yoyo: true, repeat: -1 });
    }
    this.pois.push({ x: 2700 }, { x: 4100 }, { x: 1300 });

    // ---- collectibles
    this.addPickup('moonrock', 1300, G - 24);
    this.addPickup('car_silver', 820, G - 20);
    this.addPickup('car_monster', 4300, G - 20);
    this.addPickup('starshard', 3460, 965 - 34);
    this.addPickup('spacecrystal', 5360, 520 - 36);
    if (!Save.has('cometice')) {
      const mound = this.add.image(4120, G + 4, 'mound').setOrigin(0.5, 1).setDepth(2).setTint(0xc9bfe0);
      this.digSpots.push({ x: 4120, id: 'cometice', dug: false, mound });
    }

    // ---- the Star Lantern at the far end
    this.lantern = this.add.image(LANTERN, G + 8, Save.hasSticker('space') ? 'lantern_lit' : 'lantern').setOrigin(0.5, 1).setDepth(3);
    this.addInteract({ label: 'Light it', x: LANTERN, y: G - 100, r: 110, enabled: () => !this.finished, action: () => this.finish() });

    this.farSide();

    // ---- kids and dog
    this.spawnKids(data?.x ?? 330, G - 4);
    this.kidLights(lm, 240, 0xf0e8ff, 0.5);
    for (const k of [this.kid1, this.kid2]) {
      k.jumpV = k.toddler ? -480 : -615;
      k.walkSp *= 0.95;
    }
    if (this.game.registry.get('dogWith')) this.spawnDog(this.kid1.x - 150, G - 4, 'space', false);

    this.comeToLife();
    this.softGlow(0.22);
    if (!Save.flag('spaceHint')) {
      Save.setFlag('spaceHint');
      this.time.delayedCall(1000, () => this.game.events.emit('hint', 'Collect stars, bounce on the glowing craters, and find the Star Lantern'));
    }
  }

  private gems: { x: number; img: Phaser.GameObjects.Image; lit: boolean }[] = [];
  private blooms: { x: number; img: Phaser.GameObjects.Image; open: boolean }[] = [];
  private folk: { x: number; img: Phaser.GameObjects.Sprite; out: boolean }[] = [];
  private rover?: Phaser.GameObjects.Image;
  private roverOn = false;

  /** the far side of the moon: a crystal field, a moon-flower garden and the little aliens' village */
  private farSide() {
    const has = (k: string) => this.textures.exists(k);
    this.gems = [];
    this.blooms = [];
    this.folk = [];
    this.rover = undefined;
    this.roverOn = false;
    if (has('crystals'))
      CRYSTALS.forEach(([x, s], i) => {
        const img = this.add.image(x, G + 10, 'crystals').setOrigin(0.5, 1).setDepth(i % 2 ? 3 : -12).setScale(s).setFlipX(i % 3 === 1).setTint(0x5a5a88);
        this.gems.push({ x, img, lit: false });
      });
    if (has('moon_flower'))
      FLOWERS.forEach((x, i) => {
        const img = this.add.image(x, G + 6, 'moon_flower').setOrigin(0.5, 1).setDepth(i % 2 ? 3 : -12).setScale(0.55, 0.3).setFlipX(i % 2 === 0).setTint(0x8080a8);
        this.blooms.push({ x, img, open: false });
      });
    if (has('alien_house'))
      HOMES.forEach((x, i) => {
        const a = this.add.sprite(x + (i % 2 ? -150 : 150), G + 90, 'alien', 0).setOrigin(0.5, 1).setDepth(-13).setScale(0.8).setFlipX(i % 2 === 0);
        this.add.image(x, G + 10, 'alien_house').setOrigin(0.5, 1).setDepth(-12).setScale(i === 1 ? 1.15 : 0.95).setFlipX(i === 2);
        this.add.image(a.x, G + 12, 'alien_rock').setOrigin(0.5, 1).setDepth(-11).setScale(0.8);
        this.folk.push({ x: a.x, img: a, out: false });
      });
    if (has('rover')) {
      this.rover = this.add.image(6020, G + 4, 'rover').setOrigin(0.5, 1).setDepth(4);
      this.addInteract({ label: 'Beep', x: 6020, y: G - 80, r: 90, quiet: true, enabled: () => !this.roverOn, action: () => this.wakeRover() });
    }
    this.pois.push({ x: 6500 }, { x: 7560 }, { x: 8180 });
  }

  private wakeRover() {
    if (!this.rover || this.roverOn) return;
    this.roverOn = true;
    Audio.sfx('star');
    this.say({ x: this.rover.x, y: this.rover.y }, 'Beep boop!', 1600, -120, true);
    this.tweens.add({ targets: this.rover, y: this.rover.y - 14, duration: 140, yoyo: true, repeat: 1 });
  }

  /** things that happen overhead and around the boys as they cross the moon */
  private comeToLife() {
    const has = (k: string) => this.textures.exists(k);
    const k = () => this.kid1.x;
    const shoot = () => {
      const cam = this.cameras.main;
      const y = cam.worldView.y + 60;
      const s = this.passBy('p_star', k() + 500, k() - 500, y, 1100, { depth: -60, y1: y + 260, scale: 0.9 });
      this.tweens.add({ targets: s, alpha: 0, duration: 1100, ease: 'Cubic.in' });
      const trail = this.add.particles(0, 0, 'p_spark', { lifespan: 500, scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 22 }).setDepth(-61);
      trail.startFollow(s);
      this.time.delayedCall(1100, () => trail.destroy());
      Audio.sfx('star');
    };
    [1200, 3700, 6050, 8700].forEach((x) => this.beat(x, shoot));
    this.beat(1650, () => {
      // a little saucer wobbles across to see who is visiting
      if (!has('ufo')) return;
      const u = this.passBy('ufo', k() + 1100, k() - 1300, G - 520, 9000, { depth: -40, sf: 0.85, scale: 0.8, ease: 'Sine.inOut' });
      this.tweens.add({ targets: u, angle: { from: -7, to: 7 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: u, y: u.y + 60, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    this.beat(2750, () => {
      if (!has('satellite')) return;
      const s = this.passBy('satellite', k() - 900, k() + 1700, G - 780, 26000, { depth: -62, sf: 0.6, scale: 0.7, y1: G - 700 });
      this.tweens.add({ targets: s, angle: 14, duration: 26000 });
    });
    this.beat(5150, () => {
      // the great space whale swims slowly by, far away
      if (!has('space_whale')) return;
      const w = this.passBy('space_whale', k() * 0.45 + 1500, k() * 0.45 - 900, G - 560, 30000, { depth: -64, sf: 0.45, alpha: 0.92 });
      w.setFlipX(false);
      this.tweens.add({ targets: w, y: w.y - 46, angle: { from: -3, to: 3 }, duration: 3600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const bub = this.add.particles(0, 0, 'p_spark', { speedY: { min: -30, max: -10 }, speedX: { min: 10, max: 40 }, lifespan: 2400, scale: { start: 0.5, end: 0 }, alpha: { start: 0.8, end: 0 }, frequency: 180 }).setDepth(-65).setScrollFactor(0.45, 1);
      bub.startFollow(w, 200, 0);
      this.time.delayedCall(30000, () => bub.destroy());
    });
    this.beat(5980, () => this.wakeRover());
    this.beat(7800, () => {
      // the saucer comes home and hovers over the village
      if (!has('ufo')) return;
      const u = this.passBy('ufo', 9000, 8180, G - 700, 5200, { depth: -14, y1: G - 330, ease: 'Sine.out', keep: true });
      this.tweens.add({ targets: u, angle: { from: -4, to: 4 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.time.delayedCall(5300, () => this.tweens.add({ targets: u, y: u.y + 16, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
    });
  }

  private signpost(x: number, key: string, challenge: string) {
    this.add.image(x, G + 6, key).setOrigin(0.5, 1).setDepth(3);
    const def = CHALLENGES[challenge];
    label(this, x, G - 220, def.name, 26, '#fdf6e3').setDepth(3);
    this.addInteract({ label: 'Play', x, y: G - 90, r: 100, action: () => this.overlay('Picker', { challenge, returnX: x }) });
  }

  private drawConstellations(celebrate: boolean) {
    const g = this.conGfx;
    g.clear();
    const have = Save.data.spaceStars;
    CONSTELLATIONS.forEach((c, ci) => {
      const cx = 300 + ci * 340;
      const lit = c.pts.map((_, i) => have.includes(ci * 5 + i));
      const all = lit.every(Boolean);
      g.lineStyle(all ? 3 : 2, 0xfbe9a0, all ? 0.9 : 0.5);
      for (let i = 0; i < c.pts.length; i++) {
        const j = (i + 1) % c.pts.length;
        if (lit[i] && lit[j] && (j !== 0 || all)) g.lineBetween(cx + c.pts[i][0], 110 + c.pts[i][1], cx + c.pts[j][0], 110 + c.pts[j][1]);
      }
      this.conDots[ci].forEach((d, i) => d.setAlpha(lit[i] ? 1 : 0.25).setScale(lit[i] ? 1 : 0.6));
      if (all && celebrate && !Save.flag(`con${ci}`)) {
        Save.setFlag(`con${ci}`);
        this.game.events.emit('toast', { icon: 'col_starshard', text: c.name, sub: 'Constellation complete!' });
        Audio.sfx('cheer');
      }
    });
    if (have.length >= STARS.length && celebrate) this.give('starmap');
  }

  private talkAlien(kid: Kid) {
    const a = { x: this.alien.x, y: this.alien.y };
    if (this.alienHappy) {
      this.say(a, 'Bleep bloop!\n(Thank you, friend!)', 2200, -120, true);
      this.fx.heart.emitParticleAt(a.x, a.y - 90, 2);
      return;
    }
    const holder = [this.kid1, this.kid2].find((k) => k.carrying === 'teddy');
    if (holder) {
      holder.setCarry(null);
      this.alienHappy = true;
      Save.setFlag('alienHelped');
      this.alien.play('alien_happy');
      Audio.sfx('cheer');
      this.fx.heart.emitParticleAt(a.x, a.y - 90, 6);
      this.say(a, 'My teddy! Bleep!', 2600, -120);
      const t = this.add.image(a.x + 36, a.y - 20, 'teddy').setDepth(5).setScale(0.8);
      this.tweens.add({ targets: t, angle: { from: -8, to: 8 }, duration: 700, yoyo: true, repeat: -1 });
      this.time.delayedCall(900, () => this.addPickup('glowpebble', a.x - 80, G - 40, 'still', true));
    } else {
      const b = this.say(a, 'Bloop... I lost my teddy.\nIt floated up high.', 3200, -120, true);
      void b;
      void kid;
    }
  }

  private finish() {
    this.finished = true;
    this.busy = true;
    this.lantern.setTexture('lantern_lit');
    Audio.sfx('cheer');
    this.fx.star.emitParticleAt(this.lantern.x, this.lantern.y - 200, 30);
    this.kid1.pose('cheer', 2500);
    this.kid2.pose('cheer', 2500);
    this.cameras.main.flash(600, 255, 244, 200);
    this.time.delayedCall(900, () => this.awardSticker('space'));
    this.time.delayedCall(3600, () => {
      Audio.sfx('dinner');
      const cam = this.cameras.main;
      const b = this.say({ x: cam.worldView.centerX, y: cam.worldView.y + 210 }, 'Mom:  "Dinner time!"', 3200, 0);
      b.setDepth(90);
    });
    this.time.delayedCall(7200, () => {
      this.game.registry.set('dinner', true);
      this.busy = false;
      this.go('Yard', { from: 'space' }, [106, 74, 122]);
    });
  }

  update(time: number, delta: number) {
    super.update(time, delta);
    const kids = [this.kid1, this.kid2];

    // bounce craters
    for (const k of kids) {
      const b = k.body as Phaser.Physics.Arcade.Body;
      if (k.riding || !k.onFloor || k.y < G - 20) continue;
      if (CRATERS.some((x) => Math.abs(k.x - x) < 64) && time - this.lastBounce > 120) {
        this.lastBounce = time;
        b.velocity.y = -985;
        Audio.sfx('bounce');
        this.fx.spark.emitParticleAt(k.x, G, 8);
        if (k === this.kid1) this.brain.leaderJumped(time - 250);
      }
    }
    if (this.dog && CRATERS.some((x) => Math.abs(this.dog!.x - x) < 50) && (this.dog.body as Phaser.Physics.Arcade.Body).blocked.down && Math.random() < 0.05) {
      (this.dog.body as Phaser.Physics.Arcade.Body).velocity.y = -820;
    }

    // stars
    this.starSprites.forEach((s, i) => {
      if (!s) return;
      if (kids.some((k) => Phaser.Math.Distance.Between(k.x, k.y - 45, s.x, s.y) < 62)) {
        this.starSprites[i] = undefined;
        Save.addSpaceStar(i);
        Audio.sfx('star');
        this.fx.star.emitParticleAt(s.x, s.y, 12);
        this.tweens.killTweensOf(s);
        this.tweens.add({ targets: s, y: s.y - 300, alpha: 0, scale: 0.3, duration: 800, ease: 'Cubic.in', onComplete: () => s.destroy() });
        this.drawConstellations(true);
      }
    });

    // the far side wakes up as the boys come by
    const near = (x: number, r: number) => kids.some((k) => Math.abs(k.x - x) < r);
    for (const g of this.gems) {
      if (g.lit || !near(g.x, 150)) continue;
      g.lit = true;
      g.img.clearTint();
      Audio.sfx('star');
      this.fx.spark.emitParticleAt(g.x, G - 90 * g.img.scaleY, 10);
      this.tweens.add({ targets: g.img, scaleY: g.img.scaleY * 1.12, duration: 160, yoyo: true, ease: 'Sine.out' });
      this.tweens.add({ targets: g.img, alpha: 0.82, duration: 900 + (g.x % 400), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    for (const f of this.blooms) {
      if (f.open || !near(f.x, 170)) continue;
      f.open = true;
      f.img.clearTint();
      this.tweens.add({ targets: f.img, scaleX: 1, scaleY: 1, duration: 900, ease: 'Back.out' });
      this.time.delayedCall(500, () => this.fx.spark.emitParticleAt(f.x, G - 110, 6));
    }
    for (const a of this.folk) {
      const want = near(a.x, 330);
      if (want === a.out) continue;
      a.out = want;
      this.tweens.add({ targets: a.img, y: want ? G - 2 : G + 90, duration: want ? 420 : 700, ease: want ? 'Back.out' : 'Sine.in' });
      if (want) {
        a.img.play('alien_happy');
        this.time.delayedCall(350, () => a.img.active && this.say({ x: a.x, y: G - 10 }, Phaser.Utils.Array.GetRandom(['Bleep!', 'Bloop bloop!', 'Zeep!']), 1500, -110, true));
      }
    }
    if (this.rover && this.roverOn) {
      const r = this.rover;
      const tx = Phaser.Math.Clamp(this.kid1.x + (this.kid1.flipX ? -150 : 150), 6020, LANTERN - 170);
      const dx = tx - r.x;
      if (Math.abs(dx) > 30) {
        r.x += Math.sign(dx) * Math.min(Math.abs(dx), delta * 0.17);
        r.setFlipX(dx < 0);
        r.y = G + 4 - Math.abs(Math.sin(time / 90)) * 2;
        if (Math.random() < 0.06) this.fx.dust.emitParticleAt(r.x - Math.sign(dx) * 40, G, 1);
      }
    }

    // teddy pickup
    if (this.teddy) {
      const k = kids.find((kk) => Phaser.Math.Distance.Between(kk.x, kk.y - 40, this.teddy!.x, this.teddy!.y) < 60 && !kk.carrying);
      if (k) {
        this.teddy.destroy();
        this.teddy = undefined;
        k.setCarry('teddy', 'teddy');
        Audio.sfx('pickup');
        this.game.events.emit('hint', "You found a teddy! Someone shy is missing it...");
      }
    }

    // the shy alien ducks when anyone rushes at him and peeks out when it is calm
    if (!this.alienHappy) {
      const near = kids.filter((k) => Math.abs(k.x - this.alien.x) < 330);
      const rushing = near.some((k) => Math.abs((k.body as Phaser.Physics.Arcade.Body).velocity.x) > 215 || !k.onFloor) || (this.dog && this.dog.mode === 'zoom');
      const target = rushing ? 0 : near.length ? 1 : 0.45;
      this.alienUp += (target - this.alienUp) * (rushing ? 0.2 : 0.03);
      this.alien.y = G - 6 + (1 - this.alienUp) * 74;
    } else {
      this.alien.y = G - 40;
    }
    // keep the part of him that is below the ground line out of sight
    this.alien.setCrop(0, 0, 90, Math.max(0, 92 - (this.alien.y - G) - 2));
  }
}
