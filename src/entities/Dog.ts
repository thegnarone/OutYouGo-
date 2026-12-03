// The dog: a 70 lb black Staffordshire terrier. He is never player-controlled. He waits
// to be invited, follows the kids, minds the toddler, digs up finds, fetches, shakes off
// puddles, does idle gags and gets the zoomies.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import type { PlayScene, DigSpot } from '../scenes/PlayScene';
import type { Kid } from './Kid';
import { bubble } from '../ui/widgets';
import { dogOrigin, ensureDogCostume } from '../art/characters';

type State = 'wait' | 'follow' | 'gag' | 'zoom' | 'dig' | 'fetch' | 'return' | 'boost' | 'excite';

export class Dog extends Phaser.Physics.Arcade.Sprite {
  mode: State = 'follow';
  tex: string;
  facing = 1;
  wet = false;
  inPuddle = false;
  /** flopped over asking for belly rubs */
  belly = false;
  private until = 0;
  private nextGag = 0;
  private nextZoom = 0;
  private nextDigCheck = 0;
  private zoomLegs = 0;
  private zoomDir = 1;
  private zoomL = 0;
  private zoomR = 0;
  private spot?: DigSpot;
  private digging = false;
  private ball?: Phaser.GameObjects.Image;
  private hasBall = false;
  private boostKid?: Kid;
  private snack?: Phaser.GameObjects.Image;
  private lastLeaf = 0;
  fetchCount = 0;

  constructor(private ps: PlayScene, x: number, y: number, costume: string, waiting: boolean) {
    ensureDogCostume(ps, costume);
    const tex = costume && ps.textures.exists(`dog_${costume}`) ? `dog_${costume}` : 'dog';
    super(ps, x, y, tex, 0);
    this.tex = tex;
    ps.add.existing(this);
    ps.physics.add.existing(this);
    const [ox, oy, padX, padY] = dogOrigin(ps, tex);
    this.setOrigin(ox, oy);
    const b = this.body as Phaser.Physics.Arcade.Body;
    b.setSize(64, 46);
    b.setOffset(48 + padX, 70 + padY);
    this.setDepth(20);
    // a big Staffy stands about hip high on the older boy
    this.setScale(0.84);
    this.setCollideWorldBounds(true);
    this.mode = waiting ? 'wait' : 'follow';
    const now = ps.time.now;
    this.nextGag = now + Phaser.Math.Between(7000, 12000);
    this.nextZoom = now + Phaser.Math.Between(28000, 45000);
    this.nextDigCheck = now + 4000;
    this.play(`${this.tex}_${waiting ? 'sit' : 'idle'}`);
    if (ps.game.registry.get('paintedDog')) {
      // the painted dog has no shadow in his drawings, so it can stay on the ground when he jumps
      if (!ps.textures.exists('dog_shadow')) {
        const t = ps.textures.createCanvas('dog_shadow', 64, 64)!;
        const c = t.getContext();
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(30,26,48,0.9)');
        g.addColorStop(0.55, 'rgba(30,26,48,0.45)');
        g.addColorStop(1, 'rgba(30,26,48,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
        t.refresh();
      }
      this.shadow = ps.add.image(x, y, 'dog_shadow').setDepth(this.depth - 1);
    }
  }

  get pettable() {
    return !this.hasBall && (this.mode === 'wait' || this.mode === 'follow' || (this.mode === 'gag' && this.belly));
  }
  get withKids() {
    return this.mode !== 'wait';
  }
  /** soft shadow that stays on the ground while he is in the air */
  private shadow?: Phaser.GameObjects.Image;
  private floorY = 0;
  private lastFacing = 1;
  private turn = 0;
  private stride = 0;

  /** change his costume on the spot ('' = just his collar) */
  dress(costume: string) {
    ensureDogCostume(this.scene, costume);
    const tex = costume && this.scene.textures.exists(`dog_${costume}`) ? `dog_${costume}` : 'dog';
    if (tex === this.tex) return;
    const anim = this.anims.currentAnim?.key.slice(this.tex.length + 1) || 'idle';
    this.tex = tex;
    this.play(`${tex}_${anim}`, true);
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    this.feel(time, delta);
  }
  /** the life on top of the drawings: weight, bounce, lean, and legs that keep time with the ground */
  private feel(time: number, delta: number) {
    const b = this.body as Phaser.Physics.Arcade.Body;
    if (!b) return;
    const S = 0.84;
    const floor = this.onFloor;
    if (floor || !this.floorY) this.floorY = this.y;
    const key = this.anims.currentAnim?.key || '';
    const kind = key.slice(this.tex.length + 1);
    const moving = kind === 'run' || kind === 'walk' || kind === 'zoom';
    const speed = Math.abs(b.velocity.x);
    let ang = 0;
    let sy = 1;
    if (!floor && moving) {
      // in the air: stretched out on the way up, gathered on the way down, nose following the arc
      this.anims.timeScale = 0.25;
      ang = Phaser.Math.Clamp(b.velocity.y * 0.022, -15, 13) * this.facing;
      sy = 1 + Phaser.Math.Clamp(-b.velocity.y / 9000, -0.04, 0.06);
    } else if (moving) {
      // legs keep time with the ground speed so the feet do not slide
      const ref = kind === 'walk' ? 250 : kind === 'zoom' ? 780 : 480;
      this.anims.timeScale = Phaser.Math.Clamp(speed / ref, 0.55, 1.45);
      this.stride += (delta / 1000) * this.anims.timeScale * (kind === 'walk' ? 2.2 : 2.6) * Math.PI * 2;
      const amp = kind === 'walk' ? 1.2 : kind === 'zoom' ? 4.2 : 3.2;
      ang = Math.sin(this.stride) * amp * this.facing;
      sy = 1 + Math.sin(this.stride * 2 + 0.6) * (kind === 'walk' ? 0.012 : 0.03);
      // lean into speeding up and sit back when braking
      ang += Phaser.Math.Clamp((b.velocity.x - this.lastVx) * 0.05, -4, 4);
    } else {
      this.anims.timeScale = 1;
      if (kind === 'idle' || kind === 'sit') sy = 1 + Math.sin(time / 420) * 0.012;
    }
    this.lastVx = b.velocity.x;
    if (kind === 'roll' || kind === 'shake' || kind === 'dig') ang = 0;
    this.angle += (ang - this.angle) * Math.min(1, delta / 70);
    // a quick squash through each turn instead of an instant mirror flip
    if (this.facing !== this.lastFacing) {
      this.lastFacing = this.facing;
      this.turn = 1;
    }
    this.turn = Math.max(0, this.turn - delta / 150);
    this.setScale(S * (1 - 0.3 * this.turn) * (2 - sy), S * sy * (1 + 0.06 * this.turn));
    if (this.shadow) {
      const h = Math.max(0, this.floorY - this.y);
      const k = 1 - Math.min(0.55, h / 420);
      this.shadow.setPosition(this.x + this.facing * 2, this.floorY + 1).setScale(S * k * 1.75, S * k * 0.3).setAlpha(0.62 * k).setVisible(this.visible);
    }
  }
  private lastVx = 0;
  private get onFloor() {
    const b = this.body as Phaser.Physics.Arcade.Body;
    return b.blocked.down || b.touching.down;
  }
  private anim(name: string) {
    this.play(`${this.tex}_${name}`, true);
  }
  private face(dir: number) {
    if (!dir) return;
    this.facing = dir > 0 ? 1 : -1;
    this.setFlipX(this.facing < 0);
  }

  // ---------------------------------------------------------- invitations
  call() {
    if (this.mode === 'wait') this.join();
    else if (this.mode === 'gag' && !this.belly) this.endGag();
  }
  private join() {
    this.mode = 'follow';
    this.ps.game.registry.set('dogWith', true);
    Audio.sfx('bark');
    this.anim('bark');
    this.ps.fx.heart.emitParticleAt(this.x, this.y - 80, 2);
    this.nextGag = this.ps.time.now + 9000;
  }
  pet(_kid: Kid) {
    const s = this.ps;
    s.fx.heart.emitParticleAt(this.x, this.y - 70, 3);
    s.awardSticker('dog');
    if (this.mode === 'wait') {
      this.join();
      return;
    }
    if (this.belly) {
      Audio.sfx('giggle');
      this.until = Math.max(this.until, s.time.now + 1800);
    } else if (this.mode === 'follow') {
      this.anim('sit');
      this.mode = 'gag';
      this.until = s.time.now + 1200;
    }
  }

  /** a biscuit is on offer: run over, then do a trick for it */
  treat(kid: Kid) {
    const s = this.ps;
    if (this.mode === 'wait') return;
    this.chase(kid.x + kid.facing * 70);
    s.time.delayedCall(Math.min(1400, Math.abs(kid.x - this.x) * 2.2 + 250), () => {
      if (!this.active || this.mode === 'wait') return;
      this.startGag(Phaser.Utils.Array.GetRandom(['roll', 'sit', 'bark']), s.time.now);
      s.fx.heart.emitParticleAt(this.x, this.y - 80, 4);
      Audio.sfx('bark');
    });
  }

  /** dash to a spot (after bubbles, a paper plane, a biscuit), then go back to following */
  chase(x: number) {
    if (this.mode === 'wait' || !this.active) return;
    this.chaseX = x;
    this.chaseUntil = this.ps.time.now + 1600;
  }
  private chaseX = 0;
  private chaseUntil = 0;

  // ---------------------------------------------------------- helpers for scenes
  canBoost(kid: Kid) {
    return this.mode === 'follow' && Math.abs(this.x - kid.x) < 420 && Math.abs(this.y - kid.y) < 120;
  }
  boost(kid: Kid) {
    this.mode = 'boost';
    this.boostKid = kid;
    this.until = this.ps.time.now + 3000;
  }
  fetch(ball: Phaser.GameObjects.Image, thrower?: Kid) {
    if (this.mode !== 'follow' && this.mode !== 'gag' && this.mode !== 'excite') return false;
    if (this.mode === 'gag') this.endGag();
    if (this.hasBall && this.ball !== ball) this.dropToy();
    this.ball = ball;
    this.hasBall = false;
    this.thrower = thrower;
    this.mode = 'fetch';
    return true;
  }
  chasing(toy: Phaser.GameObjects.Image) {
    return this.ball === toy && (this.mode === 'fetch' || this.mode === 'return');
  }
  private thrower?: Kid;
  private exciteKid?: Kid;
  private exciteSide = 1;
  /** the toy in his mouth, if he is carrying one about */
  get holding(): Phaser.GameObjects.Image | undefined {
    return this.hasBall && this.mode !== 'return' && this.mode !== 'fetch' ? this.ball : undefined;
  }
  /** a kid takes the toy out of his mouth */
  takeToy() {
    const t = this.holding;
    if (!t) return undefined;
    this.hasBall = false;
    this.ball = undefined;
    this.ps.fx.heart.emitParticleAt(this.x, this.y - 70, 2);
    return t;
  }
  /** put down whatever he is carrying */
  dropToy() {
    if (!this.hasBall || !this.ball) return;
    const t = this.ball;
    this.hasBall = false;
    this.ball = undefined;
    t.setPosition(this.x + this.facing * 44, this.ps.groundY - t.displayHeight / 2 - 2).setAngle(0);
    t.setData('landed', false).setData('free', true);
  }
  /** somebody is holding a toy: he cannot keep still */
  excite(kid: Kid) {
    if (this.mode !== 'follow' || this.hasBall) return;
    this.mode = 'excite';
    this.exciteKid = kid;
    this.exciteSide = kid.facing;
    Audio.sfx('bark');
  }
  get excited() {
    return this.mode === 'excite';
  }
  /** called by the scene while he is standing in a puddle or sprinkler */
  splash() {
    this.inPuddle = true;
    this.wet = true;
  }

  // ---------------------------------------------------------- brain
  tick(time: number, _delta: number) {
    const s = this.ps;
    const b = this.body as Phaser.Physics.Arcade.Body;
    if (this.snack) this.snack.setPosition(this.x + this.facing * 58, this.y - 52);
    if (this.hasBall && this.ball) {
      // held in the front of his mouth; a Frisbee is gripped by its rim so it sticks out ahead of his nose
      const reach = this.ball.getData('kind') === 'frisbee' ? 66 : 59;
      const a = this.rotation;
      const lx = this.facing * reach;
      const ly = -62;
      this.ball.setPosition(this.x + lx * Math.cos(a) - ly * Math.sin(a), this.y + lx * Math.sin(a) + ly * Math.cos(a)).setRotation(a).setFlipX(this.facing < 0).setDepth(this.depth + 0.5);
    }

    if (this.mode === 'wait') {
      b.velocity.x = 0;
      this.anim('sit');
      return;
    }
    if (s.busy && this.mode !== 'zoom') {
      b.velocity.x *= 0.8;
      if (this.mode === 'follow') this.anim('idle');
      return;
    }

    switch (this.mode) {
      case 'follow':
        if (time < this.chaseUntil) {
          if (this.moveTo(this.chaseX, 520, 30)) this.chaseUntil = 0;
        } else this.follow(time);
        break;
      case 'gag':
        b.velocity.x *= 0.8;
        if (time > this.until) this.endGag();
        break;
      case 'zoom':
        this.zoom(time);
        break;
      case 'dig':
        this.dig(time);
        break;
      case 'fetch': {
        const toy = this.ball;
        if (!toy) {
          this.mode = 'follow';
          break;
        }
        if (toy.getData('landed')) {
          if (this.moveTo(toy.x, 640, 26)) {
            this.hasBall = true;
            this.mode = 'return';
          }
          break;
        }
        // still in the air: run along under it at its own pace, then leap and snatch it
        const want = Phaser.Math.Clamp((toy.x - this.facing * 57 - this.x) * 5, -780, 780);
        b.velocity.x += (want - b.velocity.x) * 0.16;
        if (Math.abs(b.velocity.x) > 40) this.face(b.velocity.x);
        this.anim(Math.abs(b.velocity.x) > 170 ? 'run' : 'walk');
        const mx = this.x + this.facing * 57;
        const my = this.y - 58;
        const up = my - toy.y;
        const flying = time - (toy.getData('thrownAt') || 0);
        if (this.onFloor && flying > 380 && Math.abs(toy.x - mx) < 75 && up > 18 && up < 230) {
          b.velocity.y = -Math.sqrt(2 * s.physics.world.gravity.y * (up + 16));
        }
        if (flying > 380 && Phaser.Math.Distance.Between(mx, my, toy.x, toy.y) < 42) {
          s.tweens.killTweensOf(toy);
          this.hasBall = true;
          this.mode = 'return';
          s.fx.spark.emitParticleAt(toy.x, toy.y, 6);
          Audio.sfx('pickup');
        }
        break;
      }
      case 'return':
        if (this.moveTo((this.thrower || s.kid1).x, 560, 80)) {
          // he brings it back and keeps hold of it until somebody takes it
          this.fetchCount++;
          this.mode = 'follow';
          this.face((this.thrower || s.kid1).x - this.x);
          s.fx.heart.emitParticleAt(this.x, this.y - 80, 2);
          s.events.emit('fetched', this.fetchCount);
        }
        break;
      case 'excite': {
        const k = this.exciteKid!;
        if (!k || !k.carrying) {
          this.mode = 'follow';
          break;
        }
        // dash past the kid, wheel round, dash back, with a bounce and a bark now and then
        if (this.moveTo(k.x + this.exciteSide * 170, 600, 34)) {
          this.exciteSide *= -1;
          if (this.onFloor && Math.random() < 0.6) b.velocity.y = -430;
          if (Math.random() < 0.35) Audio.sfx('bark');
        }
        break;
      }
      case 'boost': {
        const kid = this.boostKid!;
        if (time > this.until) {
          this.mode = 'follow';
        } else if (this.moveTo(kid.x, 520, 34)) {
          // a leg up from a sturdy friend
          this.anim('bark');
          Audio.sfx('bark');
          if (kid.onFloor) (kid.body as Phaser.Physics.Arcade.Body).velocity.y = kid.jumpV * 1.75;
          s.fx.dust.emitParticleAt(kid.x, kid.y, 5);
          this.mode = 'gag';
          this.until = time + 700;
        }
        break;
      }
    }

    // shake off after a puddle
    if (this.wet && !this.inPuddle && this.mode === 'follow' && this.onFloor) {
      this.wet = false;
      this.startGag('shake', time);
    }
    this.inPuddle = false;
  }

  /** run toward x; returns true on arrival */
  private moveTo(tx: number, speed: number, arrive: number) {
    const b = this.body as Phaser.Physics.Arcade.Body;
    const d = tx - this.x;
    if (Math.abs(d) <= arrive) {
      b.velocity.x *= 0.6;
      this.anim('idle');
      return true;
    }
    this.face(d);
    b.velocity.x += (Math.sign(d) * speed - b.velocity.x) * 0.2;
    if (this.onFloor && (b.blocked.left || b.blocked.right)) b.velocity.y = -660;
    this.anim(speed > 330 ? 'run' : 'walk');
    return false;
  }

  private follow(time: number) {
    const s = this.ps;
    const b = this.body as Phaser.Physics.Arcade.Body;
    // stay with the toddler when the toddler wanders or lags behind
    const apart = Math.abs(s.kid1.x - s.kid2.x) > 280;
    const t = (s.brain.wandering || apart) && !s.kid2.riding ? s.kid2 : s.kid1;
    const side = t === s.kid2 ? -t.facing : -t.facing;
    const tx = t.x + side * 110;
    const d = tx - this.x;
    const far = Math.abs(t.x - this.x);

    if (far > 1150 || this.y > s.worldH + 200 || Math.abs(t.y - this.y) > 800) {
      // catch up with a bound from off-screen
      this.setPosition(Phaser.Math.Clamp(t.x - t.facing * 500, 80, s.worldW - 80), t.y - 30);
      b.reset(this.x, this.y);
      s.fx.dust.emitParticleAt(this.x, this.y, 4);
      return;
    }
    if (Math.abs(d) > 46) {
      this.moveTo(tx, far > 320 ? 620 : far > 170 ? 430 : 260, 30);
    } else {
      b.velocity.x *= 0.7;
      if (Math.abs(b.velocity.x) < 12) {
        this.face(t.x - this.x);
        this.anim('idle');
      }
    }
    // hop up toward a kid standing on something
    if (this.onFloor && t.onFloor && t.y < this.y - 70 && Math.abs(t.x - this.x) < 160 && Math.random() < 0.03) {
      b.velocity.y = -Math.min(1000, Math.sqrt(2 * s.physics.world.gravity.y * (this.y - t.y + 50)));
    }

    const calm = Math.abs(b.velocity.x) < 12 && this.onFloor && Math.abs(d) <= 60;
    if (calm && time > this.nextZoom && s.flatCam !== undefined) {
      this.startZoom(time);
      return;
    }
    if (calm && time > this.nextGag) {
      this.startGag(Phaser.Utils.Array.GetRandom(['roll', 'sneeze', 'bark', 'belly', 'snack', 'sit']), time);
      return;
    }
    if (time > this.nextDigCheck && this.onFloor) {
      this.nextDigCheck = time + 2500;
      const spot = s.digSpots.find((p) => !p.dug && Math.abs(p.x - this.x) < 520 && Math.abs(p.x - s.kid1.x) < 620);
      if (spot && Math.random() < 0.7) {
        this.spot = spot;
        this.digging = false;
        this.mode = 'dig';
      }
    }
  }

  private startGag(kind: string, time: number) {
    const s = this.ps;
    this.mode = 'gag';
    this.belly = false;
    (this.body as Phaser.Physics.Arcade.Body).velocity.x = 0;
    switch (kind) {
      case 'roll':
        this.anim('roll');
        this.until = time + 2400;
        break;
      case 'belly':
        this.anim('roll');
        this.belly = true;
        this.until = time + 6000;
        bubble(s, this.x, this.y - 70, 'Belly rubs?', 2200, this, -70, true);
        break;
      case 'sneeze':
        this.anim('sneeze');
        Audio.sfx('sneeze');
        s.fx.dust.emitParticleAt(this.x + this.facing * 60, this.y - 30, 3);
        this.until = time + 700;
        break;
      case 'bark':
        this.anim('bark');
        Audio.sfx('bark');
        bubble(s, this.x, this.y - 80, 'Woof!', 900, this, -80, true);
        s.time.delayedCall(950, () => {
          if (!this.active) return;
          bubble(s, this.x + this.facing * 240, this.y - 150, '...woof', 1100, undefined, 0, true).setAlpha(0.6);
          s.time.delayedCall(700, () => this.active && bubble(s, this.x, this.y - 80, '?', 900, this, -80, true));
        });
        this.until = time + 2800;
        break;
      case 'snack':
        this.snack = s.add.image(this.x, this.y, 'cookie').setDepth(this.depth + 1);
        this.anim('sit');
        bubble(s, this.x, this.y - 80, 'Munch munch', 1500, this, -80, true);
        this.until = time + 2000;
        break;
      case 'shake':
        this.anim('shake');
        Audio.sfx('splash');
        s.fx.drop.emitParticleAt(this.x, this.y - 50, 16);
        s.time.delayedCall(350, () => this.active && s.fx.drop.emitParticleAt(this.x, this.y - 50, 12));
        this.until = time + 900;
        break;
      default:
        this.anim('sit');
        this.until = time + 2200;
    }
  }
  private endGag() {
    if (this.mode !== 'gag') return;
    this.mode = 'follow';
    this.belly = false;
    this.snack?.destroy();
    this.snack = undefined;
    this.nextGag = this.ps.time.now + Phaser.Math.Between(9000, 17000);
  }

  private startZoom(time: number) {
    const s = this.ps;
    const cam = s.cameras.main;
    const view = cam.worldView;
    this.zoomL = Math.max(90, view.x + 70);
    this.zoomR = Math.min(s.worldW - 90, view.right - 70);
    this.zoomLegs = 5;
    this.zoomDir = this.facing;
    this.mode = 'zoom';
    this.until = time + 9000;
    bubble(s, this.x, this.y - 90, 'ZOOMIES!', 1300, this, -90);
    Audio.sfx('bark');
    s.events.emit('zoomies', this);
  }
  private zoom(time: number) {
    const s = this.ps;
    const b = this.body as Phaser.Physics.Arcade.Body;
    const tx = this.zoomDir > 0 ? this.zoomR : this.zoomL;
    this.face(this.zoomDir);
    b.velocity.x += (this.zoomDir * 880 - b.velocity.x) * 0.15;
    this.anim('zoom');
    if (this.onFloor && (b.blocked.left || b.blocked.right)) b.velocity.y = -540;
    if (time - this.lastLeaf > 70) {
      this.lastLeaf = time;
      s.fx.leaf.emitParticleAt(this.x - this.facing * 40, this.y - 8, 1);
      s.fx.dust.emitParticleAt(this.x - this.facing * 50, this.y - 6, 1);
    }
    for (const sh of s.shakeables) {
      if (!sh.done && Math.abs(sh.x - this.x) < 60) {
        sh.done = true;
        sh.shake();
      }
    }
    if ((this.zoomDir > 0 && this.x >= tx) || (this.zoomDir < 0 && this.x <= tx)) {
      this.zoomDir *= -1;
      this.zoomLegs--;
    }
    if (this.zoomLegs <= 0 || time > this.until) {
      this.mode = 'follow';
      this.nextZoom = time + Phaser.Math.Between(55000, 100000);
      this.nextGag = time + 6000;
    }
  }

  private dig(time: number) {
    const s = this.ps;
    const spot = this.spot!;
    if (spot.dug) {
      this.mode = 'follow';
      return;
    }
    if (!this.digging) {
      if (this.moveTo(spot.x - 30, 420, 14)) {
        this.digging = true;
        this.face(1);
        this.until = time + 2600;
        this.anim('dig');
      }
      return;
    }
    (this.body as Phaser.Physics.Arcade.Body).velocity.x = 0;
    this.anim('dig');
    if (Math.random() < 0.3) s.fx.dirt.emitParticleAt(spot.x - 10, s.groundY - 6, 2);
    if (Math.random() < 0.06) Audio.sfx('dig');
    if (time > this.until) {
      spot.dug = true;
      spot.mound?.destroy();
      s.addPickup(spot.id, spot.x + 20, s.groundY - 30, 'still', true);
      Audio.sfx('bark');
      this.anim('bark');
      this.mode = 'gag';
      this.until = time + 900;
    }
  }

  destroy(fromScene?: boolean) {
    this.snack?.destroy();
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
