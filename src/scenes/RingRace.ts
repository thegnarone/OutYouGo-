// Space challenge 2: Ring Race. Fly the cardboard rocket through every ring, in order.
//   Easy:   big rings and no timer.
//   Normal: a relaxed timer.
//   Tricky: smaller rings, a quicker timer, and stardust to scoop up for a bonus find.
// Steer with the stick or keys. On a touch screen the rocket follows your finger.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Difficulty } from '../config/worlds';
import { label, title, tileStrip } from '../ui/widgets';
import { ensureDogCostume } from '../art/characters';

//   Expert: tiny rings that drift up and down, a long wild course, and a tight clock.
const SET = {
  easy: { rings: 8, scale: 1.25, speed: 300, gold: 0, silver: 0, amp: 150, drift: 0 },
  normal: { rings: 12, scale: 0.95, speed: 340, gold: 27, silver: 38, amp: 190, drift: 0 },
  tricky: { rings: 14, scale: 0.72, speed: 400, gold: 26, silver: 34, amp: 230, drift: 40 },
  expert: { rings: 16, scale: 0.56, speed: 450, gold: 25, silver: 32, amp: 250, drift: 95 },
};
const GAP = 520;

interface Ring {
  x: number;
  y: number;
  r: number;
  back: Phaser.GameObjects.Image;
  front: Phaser.GameObjects.Image;
  done: boolean;
}

export class RingRace extends Phaser.Scene {
  private diff: Difficulty = 'easy';
  private returnX = 3900;
  private ship!: Phaser.GameObjects.Container;
  private vx = 0;
  private vy = 0;
  private rings: Ring[] = [];
  private next = 0;
  private elapsed = 0;
  private started = false;
  private over = false;
  private dust: Phaser.GameObjects.Image[] = [];
  private dustGot = 0;
  private hud!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Image;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private stars!: Phaser.GameObjects.Particles.ParticleEmitter;
  private worldW = 6000;

  constructor() {
    super('RingRace');
  }

  create(data: { difficulty: Difficulty; returnX: number }) {
    this.diff = data.difficulty;
    this.returnX = data.returnX;
    const cfg = SET[this.diff];
    this.rings = [];
    this.dust = [];
    this.next = 0;
    this.elapsed = 0;
    this.dustGot = 0;
    this.started = false;
    this.over = false;
    this.vx = 0;
    this.vy = 0;
    this.worldW = 900 + cfg.rings * GAP + 700;
    this.game.registry.set('modal', true); // hides the walking buttons; the rocket follows a finger
    Audio.setMood('space');
    this.cameras.main.fadeIn(400, 58, 54, 96);

    this.add.image(640, 360, 'space_sky').setScrollFactor(0);
    tileStrip(this, 'space_far', -200, this.worldW * 0.25 + 1700, -30, 0, 0.25).forEach((t) => t.setAlpha(0.85));
    tileStrip(this, 'moon_ground', -200, this.worldW + 200, 650);
    for (let i = 0; i < 40; i++) {
      const s = this.add.image(Phaser.Math.Between(0, this.worldW), Phaser.Math.Between(40, 600), 'p_spark').setScale(Phaser.Math.FloatBetween(0.15, 0.45)).setAlpha(0.6).setScrollFactor(0.6, 1);
      this.tweens.add({ targets: s, alpha: 0.1, duration: Phaser.Math.Between(900, 2400), yoyo: true, repeat: -1 });
    }

    // course: a gentle wave of rings
    const rnd = new Phaser.Math.RandomDataGenerator([`rings-${this.diff}`]);
    for (let i = 0; i < cfg.rings; i++) {
      const x = 900 + i * GAP;
      const y = Phaser.Math.Clamp(330 + Math.sin(i * 1.15) * cfg.amp + rnd.between(-50, 50), 110, 580);
      const back = this.add.image(x, y, 'ring_back').setScale(cfg.scale).setDepth(4);
      const front = this.add.image(x, y, 'ring_front').setScale(cfg.scale).setDepth(12);
      this.rings.push({ x, y, r: 104 * cfg.scale, back, front, done: false });
      if (cfg.drift) {
        const dir = y > 330 ? -1 : 1;
        this.tweens.add({ targets: [back, front], y: y + dir * cfg.drift, duration: 1300 + rnd.between(0, 700), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      if ((this.diff === 'tricky' || this.diff === 'expert') && i < cfg.rings - 1 && i % 2 === 0) {
        const d = this.add.image(x + GAP / 2, y + (i % 4 ? -150 : 150), 'stardust_bit').setDepth(6);
        d.y = Phaser.Math.Clamp(d.y, 80, 600);
        this.tweens.add({ targets: d, angle: 360, duration: 3000, repeat: -1 });
        this.dust.push(d);
      }
    }
    this.add.image(this.worldW - 300, 648, 'lantern_lit').setOrigin(0.5, 1).setScale(0.8);

    // the rocket, with everyone peeking out
    const parts: Phaser.GameObjects.GameObject[] = [];
    ensureDogCostume(this, 'space');
    if (this.game.registry.get('dogWith')) parts.push(this.add.sprite(-52, -22, 'dog_space', 8).setScale(0.62));
    parts.push(this.add.sprite(-6, -34, 'toddler', 0).setScale(0.9));
    parts.push(this.add.sprite(36, -36, 'kid', 0).setScale(0.9));
    parts.push(this.add.image(0, 0, 'rocket_fly'));
    this.ship = this.add.container(260, 330, parts).setDepth(8);
    this.trail = this.add.particles(0, 0, 'p_flame', { follow: this.ship, followOffset: { x: -110, y: 4 }, speedX: { min: -220, max: -90 }, speedY: { min: -30, max: 30 }, lifespan: 420, scale: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: 28 }).setDepth(7);
    this.stars = this.add.particles(0, 0, 'p_star', { speed: { min: 80, max: 260 }, lifespan: 700, scale: { start: 1.1, end: 0 }, emitting: false }).setDepth(20);
    this.arrow = this.add.image(0, 0, 'arrow').setDepth(30).setScrollFactor(0).setVisible(false);

    title(this, 640, 46, 'Ring Race', 40, '#fdf6e3').setScrollFactor(0).setDepth(40);
    this.hud = label(this, 640, 92, '', 28, '#fdf6e3').setScrollFactor(0).setDepth(40);
    this.timerText = label(this, 1150, 56, '', 30, '#fdf6e3').setOrigin(1, 0.5).setScrollFactor(0).setDepth(40);
    const ready = title(this, 640, 250, 'Fly through the rings!', 54, '#fdf6e3').setScrollFactor(0).setDepth(40);
    this.tweens.add({ targets: ready, alpha: 0, delay: 1300, duration: 500, onComplete: () => { ready.destroy(); this.started = true; } });
    this.cameras.main.setBounds(0, 0, this.worldW, 720);
    this.highlight();
  }

  private highlight() {
    this.rings.forEach((r, i) => {
      const on = i === this.next;
      const tint = r.done ? 0x9fe0c8 : on ? 0xfff0a8 : 0xffffff;
      r.back.setTint(tint).setAlpha(r.done ? 0.35 : on ? 1 : 0.6);
      r.front.setTint(tint).setAlpha(r.done ? 0.35 : on ? 1 : 0.6);
      const base = SET[this.diff].scale;
      const pulse = r.back.getData('pulse') as Phaser.Tweens.Tween | undefined;
      pulse?.stop();
      r.back.setScale(base);
      r.front.setScale(base);
      if (on) r.back.setData('pulse', this.tweens.add({ targets: [r.back, r.front], scale: base * 1.08, duration: 500, yoyo: true, repeat: -1 }));
    });
  }

  private finish() {
    this.over = true;
    const cfg = SET[this.diff];
    const t = this.elapsed / 1000;
    const medal = cfg.gold === 0 ? 3 : t <= cfg.gold ? 3 : t <= cfg.silver ? 2 : 1;
    const bonus = (this.diff === 'tricky' || this.diff === 'expert') && this.dustGot >= 4;
    let line = cfg.gold === 0 ? 'Every ring! What a pilot.' : `Every ring in ${t.toFixed(1)} seconds.`;
    if (bonus) line += ` You scooped up ${this.dustGot} bits of stardust!`;
    Audio.sfx('cheer');
    this.time.delayedCall(900, () => this.scene.launch('Result', { challenge: 'rings', difficulty: this.diff, medal, line, bonus, returnX: this.returnX, parent: this.scene.key }));
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    const cfg = SET[this.diff];
    const cam = this.cameras.main;
    if (controls.p1.back && !this.over) {
      this.game.registry.set('modal', false);
      this.scene.start('Space', { x: this.returnX });
      return;
    }
    // steering: keys / stick from either player, or follow a finger
    let ix = Phaser.Math.Clamp(controls.p1.x + controls.p2.x, -1, 1);
    let iy = Phaser.Math.Clamp(controls.p1.y + controls.p2.y, -1, 1);
    const ptr = this.input.activePointer;
    if (ptr.isDown && !ix && !iy) {
      const wx = ptr.x + cam.scrollX;
      const dx = wx - this.ship.x;
      const dy = ptr.y - this.ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) {
        ix = dx / d;
        iy = dy / d;
      }
    }
    if (!this.started || this.over) {
      ix = this.over ? 0.6 : 0;
      iy = 0;
    }
    this.vx += (ix * cfg.speed - this.vx) * 0.07;
    this.vy += (iy * cfg.speed - this.vy) * 0.07;
    const prevX = this.ship.x;
    this.ship.x = Phaser.Math.Clamp(this.ship.x + this.vx * dt, 120, this.worldW - 120);
    this.ship.y = Phaser.Math.Clamp(this.ship.y + this.vy * dt, 70, 610);
    this.ship.rotation = Phaser.Math.Clamp(this.vy / 900, -0.4, 0.4) * (this.vx < -40 ? -1 : 1);
    this.ship.scaleX = this.vx < -40 ? -1 : 1;
    this.trail.followOffset.x = this.ship.scaleX * -110;
    cam.scrollX += (this.ship.x - 420 - cam.scrollX) * 0.08;

    if (this.started && !this.over) {
      this.elapsed += delta;
      const r = this.rings[this.next];
      if (r) {
        const crossed = (prevX < r.x && this.ship.x >= r.x) || (prevX > r.x && this.ship.x <= r.x);
        if (crossed && Math.abs(this.ship.y - r.back.y) < r.r) {
          r.done = true;
          this.next++;
          Audio.sfx('star');
          this.stars.explode(12, r.x, r.y);
          this.highlight();
          if (this.next >= this.rings.length) this.finish();
        }
      }
      for (const d of [...this.dust]) {
        if (Phaser.Math.Distance.Between(d.x, d.y, this.ship.x, this.ship.y) < 70) {
          this.dust = this.dust.filter((q) => q !== d);
          this.dustGot++;
          Audio.sfx('pickup');
          this.stars.explode(8, d.x, d.y);
          d.destroy();
        }
      }
    }

    // HUD and a pointer to the next ring when it is off screen
    this.hud.setText(`Ring ${Math.min(this.next + 1, this.rings.length)} of ${this.rings.length}` + (this.diff === 'tricky' || this.diff === 'expert' ? `   Stardust: ${this.dustGot}` : ''));
    this.timerText.setText(cfg.gold ? `${(this.elapsed / 1000).toFixed(1)} s` : '');
    const r = this.rings[this.next];
    if (r && !this.over) {
      const sx = r.x - cam.scrollX;
      const off = sx < 40 || sx > 1240;
      this.arrow.setVisible(off);
      if (off) this.arrow.setPosition(sx < 40 ? 60 : 1220, Phaser.Math.Clamp(r.back.y, 140, 600)).setFlipX(sx < 40);
    } else this.arrow.setVisible(false);
  }
}
