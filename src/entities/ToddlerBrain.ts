// AI for the 3-year-old when nobody is holding the second controller: follow the big
// sibling, copy their jumps, sometimes wander off to poke at things, and never get lost.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import type { PlayScene } from '../scenes/PlayScene';

type State = 'follow' | 'wander' | 'poke' | 'bubble';

export class ToddlerBrain {
  state: State = 'follow';
  private jumpQueue: number[] = [];
  private nextWander = 0;
  private poi?: { x: number; onPoke?: () => void };
  private pokeEnd = 0;
  private stuck = 0;
  private nextTry = 0;
  private boosted = false;
  private bubbleImg?: Phaser.GameObjects.Image;

  constructor(private scene: PlayScene) {
    this.nextWander = scene.time.now + Phaser.Math.Between(9000, 16000);
  }

  get wandering() {
    return this.state === 'wander' || this.state === 'poke';
  }

  leaderJumped(time: number) {
    if (this.jumpQueue.length < 3) this.jumpQueue.push(time + 190);
  }
  comeHere() {
    if (this.wandering) this.state = 'follow';
    this.nextWander = this.scene.time.now + 15000;
  }
  playerControlled() {
    if (this.state !== 'bubble') this.state = 'follow';
    this.jumpQueue.length = 0;
    this.stuck = 0;
    this.nextWander = this.scene.time.now + 12000;
  }

  update(time: number, delta: number) {
    const s = this.scene;
    const me = s.kid2;
    const lead = s.kid1;
    if (this.state === 'bubble' || me.riding) return;
    if (s.busy) this.nextWander = Math.max(this.nextWander, time + 8000);
    const dx = lead.x - me.x;
    const adx = Math.abs(dx);

    if (adx > 950 || Math.abs(lead.y - me.y) > 700 || me.y > s.worldH + 200 || this.stuck > 3600) {
      this.bubbleTo();
      return;
    }

    if (this.state === 'follow') {
      const tx = lead.x - lead.facing * 78;
      const d = tx - me.x;
      let ix = 0;
      let run = false;
      if (Math.abs(d) > 34) {
        ix = Math.sign(d);
        run = Math.abs(d) > 110;
        if (!run && Math.abs(d) < 90) ix *= 0.6;
      }
      let jump = false;
      if (this.jumpQueue.length && time >= this.jumpQueue[0]) {
        this.jumpQueue.shift();
        jump = true;
      }
      const b = me.body as Phaser.Physics.Arcade.Body;
      if (me.onFloor && ix && (b.blocked.left || b.blocked.right)) jump = true;
      // big sibling is standing somewhere higher: keep trying, then ask for help
      const above = lead.onFloor && lead.y < me.y - 50;
      if (above && adx < 260) {
        this.stuck += delta;
        if (me.onFloor && time > this.nextTry) {
          jump = true;
          this.nextTry = time + 900;
        }
        if (Math.abs(d) < 40) ix = Math.sign(dx) || 1;
        if (this.stuck > 1500 && !this.boosted && s.dog && s.dog.canBoost(me)) {
          this.boosted = true;
          s.dog.boost(me);
        }
      } else {
        this.stuck = Math.max(0, this.stuck - delta * 2);
        if (this.stuck === 0) this.boosted = false;
      }
      me.drive(ix, run, jump, true);

      const leadStill = Math.abs((lead.body as Phaser.Physics.Arcade.Body).velocity.x) < 60;
      if (time > this.nextWander && adx < 300 && leadStill && me.onFloor && !s.busy) {
        const options = s.pois.filter((p) => Math.abs(p.x - me.x) < 520 && Math.abs(p.x - me.x) > 60 && Math.abs(p.x - lead.x) < 600);
        if (options.length) {
          this.poi = Phaser.Utils.Array.GetRandom(options);
          this.state = 'wander';
        } else this.nextWander = time + 6000;
      }
    } else if (this.state === 'wander') {
      const d = this.poi!.x - me.x;
      if (adx > 460) {
        this.state = 'follow';
        this.nextWander = time + 12000;
      } else if (Math.abs(d) < 22) {
        this.state = 'poke';
        this.pokeEnd = time + 1700;
        me.drive(0, false, false, false);
        me.pose('reach', 1500);
        this.poi!.onPoke?.();
        if (Math.random() < 0.6) Audio.sfx('giggle');
      } else {
        const b = me.body as Phaser.Physics.Arcade.Body;
        me.drive(Math.sign(d), false, me.onFloor && (b.blocked.left || b.blocked.right), true);
      }
    } else if (this.state === 'poke') {
      me.drive(0, false, false, false);
      if (time > this.pokeEnd || adx > 520) {
        me.clearPose();
        this.state = 'follow';
        this.nextWander = time + Phaser.Math.Between(16000, 30000);
      }
    }
  }

  /** float back to the big sibling in a bubble: nobody is ever left behind */
  bubbleTo() {
    const s = this.scene;
    const me = s.kid2;
    const lead = s.kid1;
    this.state = 'bubble';
    this.stuck = 0;
    this.boosted = false;
    this.jumpQueue.length = 0;
    me.setRiding(true);
    Audio.sfx('poof');
    this.bubbleImg = s.add.image(me.x, me.y - 36, 'bubble').setDepth(30).setScale(0.2);
    s.tweens.add({ targets: this.bubbleImg, scale: 0.72, duration: 200 });
    const tx = Phaser.Math.Clamp(lead.x - lead.facing * 60, 60, s.worldW - 60);
    const ty = lead.y - 10;
    const dist = Phaser.Math.Distance.Between(me.x, me.y, tx, ty);
    s.tweens.add({
      targets: me,
      x: tx,
      y: ty,
      duration: Phaser.Math.Clamp(dist * 1.6, 600, 1600),
      ease: 'Sine.inOut',
      onUpdate: () => this.bubbleImg?.setPosition(me.x, me.y - 36),
      onComplete: () => {
        this.bubbleImg?.destroy();
        this.bubbleImg = undefined;
        s.fx.spark.emitParticleAt(me.x, me.y - 36, 8);
        me.setRiding(false);
        (me.body as Phaser.Physics.Arcade.Body).reset(me.x, me.y);
        this.state = 'follow';
        this.nextWander = s.time.now + 14000;
        Audio.sfx('giggle');
      },
    });
  }
}
