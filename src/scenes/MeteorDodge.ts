// Space challenge 1: Meteor Dodge. Sleepy, fluffy meteors drift down and the kids wiggle
// out of the way. A bonk is just a bonk: it costs a star at most, never a restart.
//   Easy:   no timer, a set number of slow meteors.
//   Normal: a relaxed 40 second timer.
//   Tricky: faster, plus stardust to catch for a bonus find.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Difficulty } from '../config/worlds';
import { Kid } from '../entities/Kid';
import { label, title } from '../ui/widgets';

const G = 600;
//   Expert: fast, dense, and many meteors aim right at you; it speeds up as it goes.
const SET = {
  easy: { count: 14, time: 0, speed: 130, every: 1600, scale: 1.0, aim: 0, ramp: 0 },
  normal: { count: 0, time: 40, speed: 210, every: 880, scale: 0.95, aim: 0.15, ramp: 0.2 },
  tricky: { count: 0, time: 45, speed: 290, every: 580, scale: 0.9, aim: 0.35, ramp: 0.35 },
  expert: { count: 0, time: 50, speed: 370, every: 400, scale: 0.85, aim: 0.6, ramp: 0.55 },
};

interface Rock {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  vx: number;
  vy: number;
  r: number;
  dust: boolean;
}

export class MeteorDodge extends Phaser.Scene {
  private diff: Difficulty = 'easy';
  private returnX = 1940;
  private kids: Kid[] = [];
  private rocks: Rock[] = [];
  private bonks = 0;
  private spawned = 0;
  private left = 0;
  private nextSpawn = 0;
  private nextDust = 0;
  private dustGot = 0;
  private safeUntil: number[] = [0, 0];
  private over = false;
  private ptrWasDown = false;
  private started = false;
  private hud!: Phaser.GameObjects.Text;
  private bonkText!: Phaser.GameObjects.Text;
  private poof!: Phaser.GameObjects.Particles.ParticleEmitter;
  private stars!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('MeteorDodge');
  }

  create(data: { difficulty: Difficulty; returnX: number }) {
    this.diff = data.difficulty;
    this.returnX = data.returnX;
    this.rocks = [];
    this.bonks = 0;
    this.spawned = 0;
    this.dustGot = 0;
    this.over = false;
    this.started = false;
    this.safeUntil = [0, 0];
    const cfg = SET[this.diff];
    this.left = cfg.time * 1000;
    this.game.registry.set('modal', false);
    Audio.setMood('space');
    this.cameras.main.fadeIn(400, 58, 54, 96);
    this.physics.world.gravity.y = 800;
    this.physics.world.setBounds(40, -500, 1200, 1300);

    this.add.image(640, 360, 'space_sky');
    this.add.tileSprite(640, 300, 1280, 720, 'space_far').setAlpha(0.8);
    this.add.tileSprite(640, G + 194, 1280, 420, 'moon_ground');
    const ground = this.add.rectangle(640, G + 60, 1600, 120).setVisible(false);
    this.physics.add.existing(ground, true);

    // the toddler and dog cheer from under a bubble dome unless player 2 is playing
    this.kids = [new Kid(this, 640, G - 4, false)];
    if (controls.p2Active) this.kids.push(new Kid(this, 560, G - 4, true));
    else {
      this.add.sprite(120, G - 2, 'toddler').setOrigin(0.5, 118 / 128).play('toddler_cheer').setDepth(3);
      this.add.image(120, G - 50, 'bubble').setScale(1.15).setDepth(4);
    }
    if (this.game.registry.get('dogWith')) {
      this.add.sprite(1150, G, 'dog_space').setOrigin(0.5, 116 / 130).play('dog_space_sit').setFlipX(true).setDepth(3);
      this.add.image(1140, G - 50, 'bubble').setScale(1.3).setDepth(4);
    }
    this.kids.forEach((k) => {
      this.physics.add.collider(k, ground);
      k.jumpV = k.toddler ? -480 : -615;
    });

    this.poof = this.add.particles(0, 0, 'p_dust', { speed: { min: 40, max: 160 }, lifespan: 600, scale: { start: 0.5, end: 1.6 }, alpha: { start: 0.8, end: 0 }, emitting: false }).setDepth(20);
    this.stars = this.add.particles(0, 0, 'p_star', { speed: { min: 60, max: 220 }, lifespan: 700, scale: { start: 1, end: 0 }, emitting: false }).setDepth(20);
    title(this, 640, 50, 'Meteor Dodge', 40, '#fdf6e3');
    this.hud = label(this, 640, 98, '', 28, '#fdf6e3');
    this.bonkText = label(this, 1150, 60, '', 26, '#fdf6e3').setOrigin(1, 0.5);
    const ready = title(this, 640, 300, 'Wiggle out of the way!', 54, '#fdf6e3');
    this.tweens.add({ targets: ready, alpha: 0, delay: 1400, duration: 500, onComplete: () => { ready.destroy(); this.started = true; this.nextSpawn = this.time.now + 300; } });
  }

  private spawn(dust: boolean) {
    const cfg = SET[this.diff];
    // later in the round everything gets a little quicker
    const prog = cfg.time ? 1 - Math.max(0, this.left) / (cfg.time * 1000) : this.spawned / Math.max(1, cfg.count);
    const speed = cfg.speed * (1 + cfg.ramp * prog);
    let x = Phaser.Math.Between(110, 1170);
    const sc = dust ? 1 : cfg.scale * Phaser.Math.FloatBetween(0.85, 1.15);
    const img = this.add.image(x, -70, dust ? 'stardust_bit' : 'meteor').setScale(sc).setDepth(10);
    let vx = Phaser.Math.Between(-45, 45);
    const vy = dust ? 110 : speed * Phaser.Math.FloatBetween(0.85, 1.15);
    if (!dust && Math.random() < cfg.aim) {
      // aimed: it will land where a kid is standing right now
      const k = Phaser.Utils.Array.GetRandom(this.kids);
      x = Phaser.Math.Clamp(k.x + Phaser.Math.Between(-260, 260), 110, 1170);
      img.x = x;
      vx = ((k.x - x) * vy) / (G + 70);
    }
    const landX = x + (vx * (G + 70)) / vy;
    const shadow = this.add.ellipse(landX, G + 6, 20, 8, 0x3d3550, 0.28).setDepth(1).setVisible(!dust);
    this.rocks.push({ img, shadow, vx, vy, r: dust ? 34 : 36 * sc, dust });
  }

  private finish() {
    if (this.over) return;
    this.over = true;
    const medal = this.bonks <= 1 ? 3 : this.bonks <= 4 ? 2 : 1;
    const line = this.bonks === 0 ? 'Not a single bonk. Amazing wiggling!' : this.bonks === 1 ? 'Only one little bonk!' : `${this.bonks} bonks and lots of giggles.`;
    const bonus = (this.diff === 'tricky' || this.diff === 'expert') && this.dustGot >= 5;
    this.kids.forEach((k) => k.pose('cheer', 3000));
    this.time.delayedCall(700, () => this.scene.launch('Result', { challenge: 'meteor', difficulty: this.diff, medal, line: bonus ? `${line} You caught ${this.dustGot} bits of stardust!` : line, bonus, returnX: this.returnX, parent: this.scene.key }));
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    const cfg = SET[this.diff];
    const inputs = [controls.p1, controls.p2];
    this.kids.forEach((k, i) => {
      const p = inputs[i];
      let ix = p.x;
      let jp = p.jumpPressed;
      let jh = p.jump;
      // touch / mouse: player one follows the finger, tap high up to jump
      const ptr = this.input.activePointer;
      if (i === 0 && ptr.isDown && !ix) {
        const dx = ptr.x - k.x;
        ix = Math.abs(dx) > 18 ? Phaser.Math.Clamp(dx / 80, -1, 1) : 0;
        if (ptr.y < k.y - 170) {
          jh = true;
          if (!this.ptrWasDown) jp = true;
        }
      }
      if (i === 0) this.ptrWasDown = ptr.isDown;
      if (this.over) k.drive(0, false, false, false);
      else k.drive(ix, true, jp, jh);
    });
    if (controls.p1.back && !this.over) {
      this.scene.start('Space', { x: this.returnX });
      return;
    }
    if (!this.started) return;

    if (!this.over) {
      const timed = cfg.time > 0;
      if (timed) this.left -= delta;
      const more = timed ? this.left > 1500 : this.spawned < cfg.count;
      if (more && time > this.nextSpawn) {
        this.nextSpawn = time + cfg.every * Phaser.Math.FloatBetween(0.8, 1.2);
        this.spawned++;
        this.spawn(false);
      }
      if ((this.diff === 'tricky' || this.diff === 'expert') && more && time > this.nextDust) {
        this.nextDust = time + 4200;
        this.spawn(true);
      }
      this.hud.setText(timed ? `${Math.max(0, Math.ceil(this.left / 1000))}` : `${Math.max(0, cfg.count - this.spawned) + this.rocks.filter((r) => !r.dust).length} meteors to go`);
      this.bonkText.setText(`Bonks: ${this.bonks}` + (this.diff === 'tricky' || this.diff === 'expert' ? `   Stardust: ${this.dustGot}` : ''));
      if (!more && this.rocks.length === 0) this.finish();
    }

    for (const r of [...this.rocks]) {
      r.img.x += r.vx * dt;
      r.img.y += r.vy * dt;
      r.img.rotation += dt * (r.dust ? 2 : 0.6);
      const prog = Phaser.Math.Clamp((r.img.y + 70) / (G + 70), 0, 1);
      r.shadow.setSize(20 + prog * 70, 8 + prog * 10).setAlpha(0.15 + prog * 0.25);
      let gone = false;
      this.kids.forEach((k, i) => {
        if (gone || this.over) return;
        const d = Phaser.Math.Distance.Between(k.x, k.y - (k.toddler ? 34 : 50), r.img.x, r.img.y);
        if (d < r.r + 22) {
          if (r.dust) {
            this.dustGot++;
            Audio.sfx('star');
            this.stars.explode(8, r.img.x, r.img.y);
            gone = true;
          } else if (time > this.safeUntil[i]) {
            this.bonks++;
            this.safeUntil[i] = time + 1200;
            Audio.sfx('bonk');
            Audio.sfx('giggle');
            this.poof.explode(8, r.img.x, r.img.y);
            this.tweens.add({ targets: k, angle: 360 * k.facing, duration: 500, onComplete: () => k.setAngle(0) });
            this.cameras.main.shake(120, 0.004);
            gone = true;
          }
        }
      });
      if (!gone && r.img.y > G - 20) {
        gone = true;
        if (!r.dust) {
          this.poof.explode(6, r.img.x, G - 6);
          Audio.sfx('poof');
        }
      }
      if (gone) {
        r.img.destroy();
        r.shadow.destroy();
        this.rocks = this.rocks.filter((q) => q !== r);
      }
    }
  }
}
