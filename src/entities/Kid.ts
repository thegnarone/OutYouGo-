import Phaser from 'phaser';
import { ART } from '../art/pixel';
import { Audio } from '../core/Audio';
import { KID_FRAME, TODDLER_FRAME, KID_ORIGIN_Y, TODDLER_ORIGIN_Y, HAND_AT, ensureOutfit } from '../art/characters';

/** One of the two siblings. Driven by a player's input or by ToddlerBrain. */
export class Kid extends Phaser.Physics.Arcade.Sprite {
  toddler: boolean;
  tex: string;
  walkSp: number;
  runSp: number;
  jumpV: number;
  facing = 1;
  frozen = false;
  /** body is disabled while riding (swing, wagon, bubble) */
  riding = false;
  carrying: string | null = null;
  carryImg?: Phaser.GameObjects.Image;
  jumpedAt = -1;
  private poseUntil = 0;
  private lastFloor = 0;
  wasOnFloor = true;
  private jumpBuffer = -999;
  private airVy = 0;
  private landUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, toddler: boolean, outfit = '') {
    const base = toddler ? 'toddler' : 'kid';
    // dressed for the world they are in, when that outfit has been painted
    if (outfit) ensureOutfit(scene, outfit);
    const tex = outfit && scene.textures.exists(`${base}_${outfit}`) ? `${base}_${outfit}` : base;
    super(scene, x, y, tex, 0);
    this.toddler = toddler;
    this.tex = tex;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, toddler ? TODDLER_ORIGIN_Y : KID_ORIGIN_Y);
    const b = this.body as Phaser.Physics.Arcade.Body;
    if (toddler) {
      b.setSize(30, 60);
      b.setOffset(TODDLER_FRAME.ox - 15, TODDLER_FRAME.oy - 60);
    } else {
      b.setSize(32, 86);
      b.setOffset(KID_FRAME.ox - 16, KID_FRAME.oy - 86);
    }
    this.walkSp = toddler ? 270 : 310;
    this.runSp = toddler ? 410 : 460;
    this.jumpV = toddler ? -640 : -815;
    this.setDepth(toddler ? 21 : 22);
    this.setCollideWorldBounds(true);
    this.play(`${this.tex}_idle`);
  }

  get onFloor() {
    const b = this.body as Phaser.Physics.Arcade.Body;
    return b.blocked.down || b.touching.down;
  }

  /** returns true when a jump started this frame */
  drive(ix: number, run: boolean, jumpPressed: boolean, jumpHeld: boolean, jumpBoost = 1): boolean {
    const b = this.body as Phaser.Physics.Arcade.Body;
    if (this.riding) return false;
    const now = this.scene.time.now;
    const dt = Math.min(0.05, this.scene.game.loop.delta / 1000);
    if (this.frozen) {
      b.velocity.x *= 0.7;
      this.updateAnim();
      return false;
    }
    const g = this.scene.physics.world.gravity.y;
    const floaty = g < 1200;
    const sp = run ? this.runSp : this.walkSp;
    const floor = this.onFloor;
    if (floor) this.lastFloor = now;
    // acceleration based: quick to start, quicker to turn, a short slide to stop
    const target = ix * sp;
    const vx = b.velocity.x;
    let acc: number;
    if (Math.abs(ix) < 0.1) acc = floor ? 3400 : 900;
    else if (Math.sign(target) !== Math.sign(vx) && Math.abs(vx) > 30) acc = floor ? 5200 : 2600;
    else acc = floor ? 3000 : 2000;
    if (floaty) acc *= 0.75;
    const step = acc * dt;
    b.velocity.x = Math.abs(target - vx) <= step ? target : vx + Math.sign(target - vx) * step;
    if (Math.abs(ix) > 0.1) {
      this.facing = ix > 0 ? 1 : -1;
      this.setFlipX(this.facing < 0);
    }
    if (jumpPressed) this.jumpBuffer = now;
    let jumped = false;
    if (now - this.jumpBuffer < 130 && now - this.lastFloor < 110 && b.velocity.y > -50) {
      b.velocity.y = this.jumpV * jumpBoost;
      this.lastFloor = -999;
      this.jumpBuffer = -999;
      this.jumpedAt = now;
      jumped = true;
      Audio.sfx('jump');
      if (floor) this.puff(4);
    }
    if (!floor) {
      // short hop when the button is let go early, and a slightly heavier fall
      if (!jumpHeld && b.velocity.y < -80 && now - this.jumpedAt < 600) b.velocity.y += g * 1.5 * dt;
      else if (b.velocity.y > 0 && !floaty) b.velocity.y += g * 0.35 * dt;
      this.airVy = b.velocity.y;
    } else if (!this.wasOnFloor) {
      if (this.airVy > 420) this.puff(5);
      this.landUntil = now + (this.airVy > 420 ? 110 : 0);
    }
    // lean into the motion
    const lean = ART.pixel ? 0 : Phaser.Math.Clamp(b.velocity.x / this.runSp, -1, 1) * (floor ? 0.07 : 0.12);
    this.rotation += (lean - this.rotation) * Math.min(1, dt * 14);
    this.updateAnim();
    this.wasOnFloor = floor;
    return jumped;
  }

  private puff(n: number) {
    const fx = (this.scene as any).fx;
    fx?.dust?.emitParticleAt(this.x, this.y - 4, n);
  }

  pose(name: string, ms: number) {
    this.poseUntil = this.scene.time.now + ms;
    this.play(`${this.tex}_${name}`, true);
  }
  clearPose() {
    this.poseUntil = 0;
  }

  updateAnim() {
    const now = this.scene.time.now;
    if (now < this.poseUntil) {
      this.anims.timeScale = 1;
      return;
    }
    const b = this.body as Phaser.Physics.Arcade.Body;
    const sp = Math.abs(b.velocity.x);
    let a = 'idle';
    let ts = 1;
    if (this.riding) a = 'sit';
    else if (!this.onFloor && Math.abs(b.velocity.y) > 40) a = b.velocity.y < -140 ? 'jump' : b.velocity.y < 160 ? 'apex' : 'fall';
    else if (now < this.landUntil) a = 'land';
    else if (sp > this.walkSp * 1.15) {
      a = 'run';
      ts = Phaser.Math.Clamp(sp / this.runSp, 0.7, 1.2);
    } else if (sp > 24) {
      a = 'walk';
      ts = Phaser.Math.Clamp(sp / this.walkSp, 0.45, 1.15);
    }
    this.anims.timeScale = ts;
    // carrying something: the same moves with both hands held out round it
    if (this.carrying && (a === 'idle' || a === 'walk' || a === 'run')) a = 'c' + a;
    this.play(`${this.tex}_${a}`, true);
  }

  setCarry(key: string | null, texture?: string) {
    this.carrying = key;
    this.carryImg?.destroy();
    this.carryImg = undefined;
    if (key && texture) {
      this.carryImg = this.scene.add.image(this.x, this.y, texture).setDepth(this.depth + 1);
      const maxDim = Math.max(this.carryImg.width, this.carryImg.height);
      this.carryImg.setScale(Math.min(1, (this.toddler ? 30 : 38) / maxDim));
      this.updateAnim();
      this.placeCarry();
    }
  }

  /** how soaked the clothes are, 0 to 1; it creeps up from the shoes and dries out over time */
  wet = 0;
  private wetImg?: Phaser.GameObjects.Sprite;
  addWet(n: number) {
    this.wet = Math.min(1, this.wet + n);
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    this.placeCarry();
    this.showWet(delta);
    this.showLight();
  }

  /** how the scene's light falls on him: a colour wash, a thin lit edge on the side the light
   *  comes from, and a soft shadow that stays on the ground. This is what seats him in the painting. */
  private lit?: SceneLight;
  private rimImg?: Phaser.GameObjects.Sprite;
  private castImg?: Phaser.GameObjects.Image;
  private floorY = NaN;
  setLight(l: SceneLight) {
    this.lit = l;
    // light side bright, far side in the scene's shadow colour, and a touch darker toward the ground
    const lo = l.shade ?? l.tint;
    const hi = l.top ?? l.tint;
    const mix = (c1: number, c2: number, t: number) => {
      const A = Phaser.Display.Color.IntegerToColor(c1);
      const B = Phaser.Display.Color.IntegerToColor(c2);
      const o = Phaser.Display.Color.Interpolate.ColorWithColor(A, B, 100, t * 100);
      return Phaser.Display.Color.GetColor(o.r, o.g, o.b);
    };
    const near = [hi, mix(hi, l.tint, 0.7)];
    const far = [mix(hi, lo, 0.75), lo];
    if (l.dir > 0) this.setTint(far[0], near[0], far[1], near[1]);
    else this.setTint(near[0], far[0], near[1], far[1]);
  }
  private showLight() {
    const l = this.lit;
    if (!l) return;
    const sc = this.scene;
    if (!this.castImg) {
      this.castImg = sc.add.image(this.x, this.y, softShadow(sc));
      this.rimImg = sc.add.sprite(this.x, this.y, 'glow_soft').setBlendMode(Phaser.BlendModes.ADD).setTint(l.rim);
    }
    const show = this.visible && this.alpha > 0.5;
    const tall = this.toddler ? 78 : 118;
    this.rimImg!.setPosition(this.x, this.y - tall * 0.55).setDisplaySize(tall * 1.5, tall * 1.9).setAlpha(l.glow ?? 0.15).setDepth(this.depth - 0.04).setVisible(show);
    if (this.onFloor || Number.isNaN(this.floorY) || this.y > this.floorY) this.floorY = this.y;
    const h = Math.max(0, this.floorY - this.y);
    const k = 1 - Math.min(0.6, h / 380);
    const w = (this.toddler ? 0.82 : 1) * k;
    this.castImg!.setPosition(this.x - l.dir * 5, this.floorY + 1).setScale(w * 1.25, w * 0.24).setAlpha((l.cast ?? 0.5) * k).setDepth(this.depth - 0.05).setVisible(show && !this.riding);
  }

  /** a darker copy of the figure, shown only up to the water line */
  private showWet(delta: number) {
    if (this.wet <= 0) {
      this.wetImg?.setVisible(false);
      return;
    }
    this.wet = Math.max(0, this.wet - delta / 60000);
    if (!this.wetImg) this.wetImg = this.scene.add.sprite(this.x, this.y, this.tex, 0).setOrigin(this.originX, this.originY).setTint(0x3a4466);
    const w = this.wetImg;
    const fh = this.frame.height;
    const feet = this.originY * fh;
    // shoes first, then up the legs, and at the most to the chest
    const line = 6 + Math.min(1, this.wet) * (this.toddler ? 64 : 98);
    w.setFrame(this.frame.name).setFlipX(this.flipX).setPosition(this.x, this.y).setRotation(this.rotation).setScale(this.scaleX, this.scaleY);
    w.setCrop(0, feet + 6 - line, this.frame.width, line + 6);
    w.setDepth(this.depth + 0.2).setAlpha(0.3 + 0.3 * Math.min(1, this.wet * 2.5)).setVisible(this.visible && this.alpha > 0.5);
    if (this.wet > 0.3 && Math.random() < 0.025) (this.scene as any).fx?.drop?.emitParticleAt(this.x + (Math.random() - 0.5) * 14, this.y - 12, 1);
  }

  /** keep a held thing between the two hands of whatever frame is showing */
  placeCarry() {
    const img = this.carryImg;
    if (!img) return;
    const hands = HAND_AT[this.tex]?.[Number(this.frame.name)];
    let hx = 24;
    let hy = this.toddler ? -40 : -58;
    if (hands) {
      // the frame origin sits on the sprite's origin; average the hands and nudge up so it rests on them
      hx = (hands[0].x + hands[1].x) / 2 + 2;
      hy = (hands[0].y + hands[1].y) / 2 - img.displayHeight * 0.32;
    }
    const lx = hx * this.facing;
    const c = Math.cos(this.rotation);
    const sn = Math.sin(this.rotation);
    img.setPosition(this.x + lx * c - hy * sn, this.y + lx * sn + hy * c);
    img.setRotation(this.rotation);
    img.setDepth(this.depth + 0.5);
  }

  /** change clothes on the spot ('' = their own clothes) */
  dress(outfit: string) {
    const base = this.toddler ? 'toddler' : 'kid';
    if (outfit) ensureOutfit(this.scene, outfit);
    const tex = outfit && this.scene.textures.exists(`${base}_${outfit}`) ? `${base}_${outfit}` : base;
    if (tex === this.tex) return false;
    const anim = this.anims.currentAnim?.key.slice(this.tex.length + 1) || 'idle';
    this.tex = tex;
    this.wetImg?.destroy();
    this.rimImg?.destroy();
    this.castImg?.destroy();
    this.rimImg = undefined;
    this.castImg = undefined;
    this.wetImg = undefined;
    this.play(`${tex}_${anim}`, true);
    return true;
  }

  /** take the body out of physics (riding something) or put it back */
  setRiding(on: boolean) {
    this.riding = on;
    const b = this.body as Phaser.Physics.Arcade.Body;
    b.enable = !on;
    this.rotation = 0;
    if (on) {
      b.stop();
      this.play(`${this.tex}_sit`, true);
    }
  }

  destroy(fromScene?: boolean) {
    this.carryImg?.destroy();
    this.wetImg?.destroy();
    this.rimImg?.destroy();
    this.castImg?.destroy();
    this.rimImg = undefined;
    this.castImg = undefined;
    super.destroy(fromScene);
  }
}

export interface SceneLight {
  /** colour wash over the figure (multiply) */
  tint: number;
  /** wash for the top of the figure, where the sky lights it */
  top?: number;
  /** colour of the lit edge, and which side the light comes from (1 = right) */
  rim: number;
  dir: number;
  /** tint for the side away from the light */
  shade?: number;
  /** soft glow behind the figure so he never sinks into a dark background */
  glow?: number;
  /** strength of the shadow on the ground */
  cast?: number;
}

export function softShadow(scene: Phaser.Scene) {
  if (!scene.textures.exists('soft_shadow')) {
    const t = scene.textures.createCanvas('soft_shadow', 64, 64)!;
    const c = t.getContext();
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(30,22,48,0.95)');
    g.addColorStop(0.5, 'rgba(30,22,48,0.5)');
    g.addColorStop(1, 'rgba(30,22,48,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    t.refresh();
  }
  return 'soft_shadow';
}
