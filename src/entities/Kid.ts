import Phaser from 'phaser';
import { Audio } from '../core/Audio';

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

  constructor(scene: Phaser.Scene, x: number, y: number, toddler: boolean) {
    super(scene, x, y, toddler ? 'toddler' : 'kid', 0);
    this.toddler = toddler;
    this.tex = toddler ? 'toddler' : 'kid';
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, toddler ? 0.93 : 0.944);
    const b = this.body as Phaser.Physics.Arcade.Body;
    if (toddler) {
      b.setSize(30, 60);
      b.setOffset(27, 33);
    } else {
      b.setSize(32, 86);
      b.setOffset(32, 31);
    }
    this.walkSp = toddler ? 150 : 180;
    this.runSp = toddler ? 265 : 320;
    this.jumpV = toddler ? -500 : -640;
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
    if (this.frozen) {
      b.velocity.x *= 0.7;
      this.updateAnim();
      return false;
    }
    const sp = run ? this.runSp : this.walkSp;
    const floor = this.onFloor;
    if (floor) this.lastFloor = now;
    const k = floor ? 0.3 : 0.1;
    b.velocity.x += (ix * sp - b.velocity.x) * k;
    if (Math.abs(ix) > 0.1) {
      this.facing = ix > 0 ? 1 : -1;
      this.setFlipX(this.facing < 0);
    }
    let jumped = false;
    if (jumpPressed && now - this.lastFloor < 130 && b.velocity.y > -50) {
      b.velocity.y = this.jumpV * jumpBoost;
      this.lastFloor = -999;
      this.jumpedAt = now;
      jumped = true;
      Audio.sfx('jump');
    }
    if (!jumpHeld && b.velocity.y < -120 && this.scene.physics.world.gravity.y > 800) b.velocity.y *= 0.92;
    this.updateAnim();
    this.wasOnFloor = floor;
    return jumped;
  }

  pose(name: string, ms: number) {
    this.poseUntil = this.scene.time.now + ms;
    this.play(`${this.tex}_${name}`, true);
  }
  clearPose() {
    this.poseUntil = 0;
  }

  updateAnim() {
    if (this.scene.time.now < this.poseUntil) return;
    const b = this.body as Phaser.Physics.Arcade.Body;
    let a = 'idle';
    if (this.riding) a = 'sit';
    else if (!this.onFloor && Math.abs(b.velocity.y) > 40) a = b.velocity.y < 0 ? 'jump' : 'fall';
    else if (Math.abs(b.velocity.x) > this.walkSp * 1.25) a = 'run';
    else if (Math.abs(b.velocity.x) > 18) a = 'walk';
    this.play(`${this.tex}_${a}`, true);
  }

  setCarry(key: string | null, texture?: string) {
    this.carrying = key;
    this.carryImg?.destroy();
    this.carryImg = undefined;
    if (key && texture) {
      this.carryImg = this.scene.add.image(this.x, this.y, texture).setDepth(this.depth + 1);
      const maxDim = Math.max(this.carryImg.width, this.carryImg.height);
      this.carryImg.setScale(Math.min(1, 44 / maxDim));
    }
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (this.carryImg) this.carryImg.setPosition(this.x + this.facing * 22, this.y - (this.toddler ? 40 : 58));
  }

  /** take the body out of physics (riding something) or put it back */
  setRiding(on: boolean) {
    this.riding = on;
    const b = this.body as Phaser.Physics.Arcade.Body;
    b.enable = !on;
    if (on) {
      b.stop();
      this.play(`${this.tex}_sit`, true);
    }
  }

  destroy(fromScene?: boolean) {
    this.carryImg?.destroy();
    super.destroy(fromScene);
  }
}
