// Base class for every walk-around scene (house, yard, worlds). It owns the two kids,
// the toddler AI, the dog, hand-holding, interactables, pickups and the shared camera.
import Phaser from 'phaser';
import { ART } from '../art/pixel';
import { LightMap } from '../fx/Lighting';
import { paintCamera, paintFocus } from '../fx/PaintFX';
import { controls, PInput } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLE_BY_ID, STICKERS } from '../config/collectibles';
import { Kid, type SceneLight } from '../entities/Kid';
import { ToddlerBrain } from '../entities/ToddlerBrain';
import { Dog } from '../entities/Dog';
import { bubble, FONT } from '../ui/widgets';

export interface Interactable {
  x: number;
  y: number;
  r?: number;
  /** follow a moving object instead of a fixed point */
  target?: { x: number; y: number };
  enabled?: () => boolean;
  action: (kid: Kid) => void;
  /** hide the hand prompt (still usable) */
  quiet?: boolean | (() => boolean);
  /** word on the touch action button */
  label?: string;
  /** only used when nothing else is in reach (petting the dog) */
  low?: boolean | (() => boolean);
}

export interface Pickup {
  id: string;
  sprite: Phaser.GameObjects.Image;
  behavior: 'still' | 'flutter' | 'hop';
  homeX: number;
  homeY: number;
  hops: number;
  t: number;
  /** not collectable until this time (lets it pop out first) */
  readyAt: number;
  vx: number;
  vy: number;
  ground: number;
  /** resting on a surface rather than floating */
  grounded?: boolean;
  shadow?: Phaser.GameObjects.Ellipse;
  glintAt?: number;
}

export interface DigSpot {
  x: number;
  id: string;
  dug: boolean;
  mound?: Phaser.GameObjects.Image;
}

export class PlayScene extends Phaser.Scene {
  kid1!: Kid;
  kid2!: Kid;
  brain!: ToddlerBrain;
  dog?: Dog;
  solids!: Phaser.Physics.Arcade.StaticGroup;
  platforms!: Phaser.Physics.Arcade.StaticGroup;
  interactables: Interactable[] = [];
  pickups: Pickup[] = [];
  pois: { x: number; onPoke?: () => void }[] = [];
  digSpots: DigSpot[] = [];
  /** things the dog's zoomies can shake: called once when he passes */
  shakeables: { x: number; done: boolean; shake: () => void }[] = [];
  worldW = 1280;
  worldH = 720;
  groundY = 600;
  flatCam = true;
  handsLinked = false;
  busy = false;
  minZoom = ART.pixel ? 0.75 : 0.72;
  protected camX = 0;
  protected camY = 0;
  private lookX = 0;
  private prompt!: Phaser.GameObjects.Image;
  private promptKey!: Phaser.GameObjects.Text;
  fx!: Record<string, Phaser.GameObjects.Particles.ParticleEmitter>;
  private leaving = false;
  // ---- tap / click to move: walk to where you touch, tap a thing to use it
  private tapX: number | null = null;
  private tapUse?: Interactable;
  private tapJumpAt = -1;
  private tapHeld?: Phaser.Input.Pointer;
  private tapDownAt = 0;
  private tapDownY = 0;
  private tapMarker!: Phaser.GameObjects.Image;

  // ------------------------------------------------------------ setup
  protected setupWorld(w: number, h: number, groundY: number, gravity: number, flatCam: boolean) {
    if (!ART.pixel) paintCamera(this);
    this.worldW = w;
    this.worldH = h;
    this.groundY = groundY;
    this.flatCam = flatCam;
    this.interactables = [];
    this.pickups = [];
    this.pois = [];
    this.digSpots = [];
    this.shakeables = [];
    this.beats = [];
    this.beatX = NaN;
    this.handsLinked = false;
    this.busy = false;
    this.leaving = false;
    this.dog = undefined;
    this.physics.world.gravity.y = gravity;
    this.physics.world.setBounds(0, -3000, w, h + 3400);
    this.solids = this.physics.add.staticGroup();
    this.platforms = this.physics.add.staticGroup();
    const ground = this.add.rectangle(w / 2, groundY + 60, w + 400, 120).setVisible(false);
    this.physics.add.existing(ground, true);
    this.solids.add(ground);

    const P = (key: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) => this.add.particles(0, 0, key, { emitting: false, ...cfg }).setDepth(45);
    this.fx = {
      spark: P('p_spark', { speed: { min: 40, max: 170 }, lifespan: 700, scale: { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' }),
      star: P('p_star', { speed: { min: 60, max: 200 }, lifespan: 900, scale: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, gravityY: 120 }),
      leaf: P('p_leaf', { speed: { min: 60, max: 220 }, angle: { min: 200, max: 340 }, lifespan: 1400, gravityY: 260, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 } }),
      drop: P('p_drop', { speed: { min: 80, max: 260 }, angle: { min: 210, max: 330 }, lifespan: 700, gravityY: 700, scale: { start: 1, end: 0.4 } }),
      dirt: P('p_dirt', { speed: { min: 80, max: 240 }, angle: { min: 200, max: 300 }, lifespan: 600, gravityY: 800, scale: { start: 1, end: 0.5 } }),
      heart: P('p_heart', { speedY: { min: -90, max: -50 }, speedX: { min: -30, max: 30 }, lifespan: 1300, scale: { start: 0.5, end: 1 }, alpha: { start: 1, end: 0 } }),
      note: P('p_note', { speedY: { min: -80, max: -50 }, speedX: { min: -40, max: 40 }, lifespan: 1200, alpha: { start: 1, end: 0 } }),
      dust: P('p_dust', { speed: { min: 20, max: 80 }, lifespan: 600, scale: { start: 0.5, end: 1.4 }, alpha: { start: 0.7, end: 0 } }),
    };
    this.tapX = null;
    this.tapUse = undefined;
    this.tapHeld = undefined;
    this.tapMarker = this.add.image(0, 0, 'tap_ring').setDepth(44).setVisible(false);
    this.input.off('pointerdown', this.onTapDown, this);
    this.input.off('pointerup', this.onTapUp, this);
    this.input.off('pointerdown', this.onTapThing, this);
    // Touch uses the floating joystick and buttons in the UI scene. Tapping a thing in the
    // world still uses it, but tapping empty ground does not walk there.
    this.input.on('pointerdown', this.onTapThing, this);
    this.prompt = this.add.image(0, 0, 'prompt').setDepth(70).setVisible(false).setOrigin(0.5, 1);
    this.promptKey = this.add.text(0, 0, 'E', { fontFamily: FONT, fontSize: '20px', color: '#fffaf0', backgroundColor: '#5a4636', padding: { x: 7, y: 1 } }).setOrigin(0.5).setDepth(71).setVisible(false);
    this.tweens.add({ targets: this.prompt, scale: 1.12, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.cameras.main.fadeIn(450, 246, 236, 217);
    this.game.events.on('useItem', this.onUseItem);
    this.events.once('shutdown', () => {
      this.game.events.off('useItem', this.onUseItem);
      this.kid1?.setCarry(null);
      this.kid2?.setCarry(null);
    });
  }

  /** what the boys wear in this world ('' = their own clothes) */
  protected outfit = '';

  /** the light this scene throws on the boys; scenes can set it before spawnKids */
  protected light?: SceneLight;
  protected spawnKids(x: number, y: number) {
    this.kid1 = new Kid(this, x, y, false, this.outfit);
    this.kid2 = new Kid(this, x - 70, y, true, this.outfit);
    this.brain = new ToddlerBrain(this);
    for (const k of [this.kid1, this.kid2]) {
      this.physics.add.collider(k, this.solids);
      this.physics.add.collider(k, this.platforms);
    }
    Save.setFlag(`been_${this.scene.key}`);
    const l = this.light ?? LIGHTS[this.scene.key];
    if (l) for (const k of [this.kid1, this.kid2]) k.setLight(l);
    this.camX = x;
    this.camY = this.flatCam ? this.groundY - 240 : y - 120;
    this.updateCamera(true);
  }

  /** the boys (and the dog, when he is along) pop into a world's costume right where they stand */
  protected dressUp(outfit: string) {
    const who: (Kid | Dog)[] = [this.kid1, this.kid2];
    if (this.dog?.withKids) who.push(this.dog);
    let changed = false;
    who.forEach((w, i) => this.time.delayedCall(i * 140, () => {
      if (!w.active) return;
      this.fx.star.emitParticleAt(w.x, w.y - 50, 9);
      this.fx.spark.emitParticleAt(w.x, w.y - 50, 12);
      w.dress(outfit);
      this.tweens.add({ targets: w, scaleY: { from: w.scaleY * 0.86, to: w.scaleY }, duration: 260, ease: 'Back.out' });
    }));
    changed = who.length > 0;
    if (changed) Audio.sfx('flip');
  }

  protected spawnDog(x: number, y: number, costume: string, waiting: boolean) {
    this.dog = new Dog(this, x, y, costume, waiting);
    const dl = this.light ?? LIGHTS[this.scene.key];
    if (dl) this.dog.setTint(dl.top ?? dl.tint, dl.top ?? dl.tint, dl.tint, dl.tint);
    this.physics.add.collider(this.dog, this.solids);
    this.physics.add.collider(this.dog, this.platforms);
    // petting
    this.addInteract({
      label: 'Pet',
      x: 0,
      y: 0,
      target: this.dog,
      r: 90,
      quiet: () => !(this.dog!.mode === 'wait' || this.dog!.belly),
      low: () => !(this.dog!.mode === 'wait' || this.dog!.belly),
      enabled: () => !!this.dog && this.dog.pettable,
      action: (kid) => this.dog!.pet(kid),
    });
    return this.dog;
  }

  /** one-way platform: you can jump up through it and land on top */
  protected addPlatform(x: number, topY: number, key: string, topInset = 16) {
    const img = this.add.image(x, topY - topInset, key).setOrigin(0.5, 0).setDepth(8);
    const zone = this.add.zone(x, topY + 12, img.width * 0.84, 24);
    this.physics.add.existing(zone, true);
    this.platforms.add(zone);
    const b = zone.body as Phaser.Physics.Arcade.StaticBody;
    b.checkCollision.down = false;
    b.checkCollision.left = false;
    b.checkCollision.right = false;
    return img;
  }

  addInteract(o: Interactable) {
    this.interactables.push(o);
    return o;
  }

  /** `pop` makes it hop out and fall to the ground; pass a number to set where it lands */
  addPickup(id: string, x: number, y: number, behavior: Pickup['behavior'] = 'still', pop: boolean | number = false): Pickup | undefined {
    if (Save.has(id) || this.pickups.some((p) => p.id === id)) return undefined;
    const sprite = this.add.image(x, y, `col_${id}`).setScale(0.6).setDepth(18);
    const p: Pickup = { id, sprite, behavior, homeX: x, homeY: y, hops: 0, t: Math.random() * 6, readyAt: 0, vx: 0, vy: 0, ground: y };
    if (pop) {
      p.readyAt = this.time.now + 700;
      p.vx = Phaser.Math.Between(-70, 70);
      p.vy = -420;
      p.ground = typeof pop === 'number' ? pop : NaN;
      this.fx.spark.emitParticleAt(x, y, 10);
    } else if (behavior === 'still') {
      // something lying about rests on the ground or the ledge right under it
      const surf = this.surfaceBelow(x, y);
      if (surf !== undefined && surf - y < 80) this.settle(p, surf);
    }
    this.pickups.push(p);
    return p;
  }

  /** the top of the nearest ground or ledge at or under this point */
  protected surfaceBelow(x: number, y: number): number | undefined {
    let best: number | undefined;
    const scan = (g: Phaser.GameObjects.Group | undefined) => {
      if (!g) return;
      for (const o of g.getChildren()) {
        const b = (o as any).body as Phaser.Physics.Arcade.StaticBody | undefined;
        if (!b || x < b.left + 4 || x > b.right - 4 || b.top < y - 24) continue;
        if (best === undefined || b.top < best) best = b.top;
      }
    };
    scan(this.solids);
    scan(this.platforms);
    return best;
  }

  /** put a pickup down on a surface, with a soft contact shadow under it */
  private settle(p: Pickup, surf: number) {
    const s = p.sprite;
    s.setOrigin(0.5, 0.9).setPosition(s.x, surf + 2);
    p.homeX = s.x;
    p.homeY = surf + 2;
    p.grounded = true;
    p.glintAt = this.time.now + Phaser.Math.Between(600, 2600);
    p.shadow?.destroy();
    p.shadow = this.add.ellipse(s.x + 2, surf + 1, s.displayWidth * 0.85, 8, 0x2a1e2a, 0.28).setDepth(17);
  }

  collect(p: Pickup) {
    const def = COLLECTIBLE_BY_ID[p.id];
    this.pickups = this.pickups.filter((q) => q !== p);
    p.shadow?.destroy();
    const isNew = Save.collect(p.id);
    this.fx.star.emitParticleAt(p.sprite.x, p.sprite.y, 10);
    this.fx.spark.emitParticleAt(p.sprite.x, p.sprite.y, 8);
    this.tweens.add({ targets: p.sprite, y: p.sprite.y - 70, scale: 1, alpha: 0, duration: 600, ease: 'Cubic.out', onComplete: () => p.sprite.destroy() });
    if (isNew) {
      Audio.sfx('pickup');
      this.game.events.emit('toast', { icon: `col_${p.id}`, text: def.name, sub: def.rare ? 'A rare find!' : 'New find!' });
    }
  }

  /** hand a collectible straight to the players (rewards) */
  give(id: string) {
    if (Save.collect(id)) {
      const def = COLLECTIBLE_BY_ID[id];
      Audio.sfx('pickup');
      this.game.events.emit('toast', { icon: `col_${id}`, text: def.name, sub: def.rare ? 'A rare find!' : 'New find!' });
    }
  }

  awardSticker(id: string) {
    if (Save.sticker(id)) {
      const def = STICKERS.find((s) => s.id === id);
      Audio.sfx('cheer');
      this.game.events.emit('toast', { icon: `stk_${id}`, text: def?.name || 'Sticker', sub: 'New sticker!' });
    }
  }

  say(target: { x: number; y: number }, text: string, ms = 2600, offY = -120, small = false) {
    return bubble(this, target.x, target.y + offY, text, ms, target as any, offY, small);
  }

  /** fade out and switch scene */
  go(key: string, data: object = {}, color: [number, number, number] = [246, 236, 217]) {
    if (this.leaving) return;
    this.leaving = true;
    this.busy = true;
    this.cameras.main.fadeOut(450, color[0], color[1], color[2]);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }

  /** pause this scene under an overlay scene */
  overlay(key: string, data: object = {}) {
    this.kid1.setVelocityX(0);
    this.kid2.setVelocityX(0);
    this.game.registry.set('modal', true);
    this.scene.launch(key, { ...data, parent: this.scene.key });
    this.scene.pause();
  }

  // ------------------------------------------------------------ tap to move
  /** screen areas that belong to the overlay buttons */
  private onOverlayButton(p: Phaser.Input.Pointer) {
    if (p.y < 90 && (p.x > 900 || p.x < 400)) return true;
    if (controls.touchSeen && p.x > 940 && p.y > 400) return true;
    return false;
  }
  private onTapDown(p: Phaser.Input.Pointer) {
    if (this.busy || this.game.registry.get('modal') || this.onOverlayButton(p)) return;
    const wx = p.worldX;
    const wy = p.worldY;
    const k1 = this.kid1;
    if (k1.riding) {
      this.tapPoke = true;
      return;
    }
    this.tapDownAt = this.time.now;
    this.tapDownY = p.y;
    // tap the little one: hold hands (or let go)
    if (!controls.p2Active && Phaser.Math.Distance.Between(wx, wy, this.kid2.x, this.kid2.y - 40) < 60 && Math.abs(this.kid2.x - k1.x) < 260) {
      this.tapHands = true;
      return;
    }
    // tap something you can use: walk over and use it
    let best: Interactable | undefined;
    let bd = 1e9;
    for (const o of this.interactables) {
      if (o.enabled && !o.enabled()) continue;
      const q = this.interactPos(o);
      const d = Phaser.Math.Distance.Between(wx, wy, q.x, q.y);
      const reach = Math.max(80, (o.r ?? 85) + 10);
      if (d < reach && d < bd) {
        bd = d;
        best = o;
      }
    }
    if (best) {
      this.tapUse = best;
      this.tapX = this.interactPos(best).x;
      this.showTap(this.tapX, this.interactPos(best).y, true);
      return;
    }
    // tap your own kid: whistle for the dog
    if (Phaser.Math.Distance.Between(wx, wy, k1.x, k1.y - 50) < 55) {
      this.whistle(k1);
      return;
    }
    this.tapUse = undefined;
    this.tapX = wx;
    this.tapHeld = p;
    // tapping well above the kid means "jump up there"
    if (wy < k1.y - 150) this.tapJumpAt = this.time.now;
    this.showTap(wx, Math.min(wy, k1.y), false);
  }
  /** tap directly on something (the dog, a door) to walk over and use it */
  private onTapThing(p: Phaser.Input.Pointer) {
    // on a touch screen the finger drives the joystick instead
    if (p.wasTouch || this.onOverlayButton(p)) return;
    if (this.busy || this.game.registry.get('modal') || this.kid1.riding) return;
    const wx = p.worldX;
    const wy = p.worldY;
    for (const o of this.interactables) {
      if (o.enabled && !o.enabled()) continue;
      const q = this.interactPos(o);
      if (Phaser.Math.Distance.Between(wx, wy, q.x, q.y) < 60) {
        this.tapUse = o;
        this.tapX = q.x;
        this.showTap(q.x, q.y, true);
        return;
      }
    }
  }
  private onTapUp(p: Phaser.Input.Pointer) {
    if (this.tapHeld === p) {
      // a quick upward flick is a jump too
      if (this.time.now - this.tapDownAt < 350 && this.tapDownY - p.y > 50) this.tapJumpAt = this.time.now;
      this.tapHeld = undefined;
    }
  }
  private showTap(x: number, y: number, use: boolean) {
    const m = this.tapMarker;
    this.tweens.killTweensOf(m);
    m.setPosition(x, use ? y : this.flatCam ? this.groundY - 2 : y).setVisible(true).setAlpha(0.9).setScale(use ? 0.5 : 0.35).setTint(use ? 0xffe6a0 : 0xffffff);
    this.tweens.add({ targets: m, scale: use ? 0.9 : 0.75, alpha: 0, duration: 500, ease: 'Cubic.out', onComplete: () => m.setVisible(false) });
  }
  private tapHands = false;
  private tapPoke = false;
  /** turn the current tap goal into stick input for player one */
  private tapInput(p1: PInput): PInput {
    const k1 = this.kid1;
    const keys = Math.abs(p1.x) > 0.1 || p1.jumpPressed;
    if (keys) {
      this.tapX = null;
      this.tapUse = undefined;
      this.tapHeld = undefined;
      return p1;
    }
    const out = { ...p1 };
    if (this.tapHands) {
      this.tapHands = false;
      out.handsPressed = true;
    }
    if (this.tapPoke) {
      this.tapPoke = false;
      out.interactPressed = true;
    }
    const now = this.time.now;
    if (this.tapHeld?.isDown) this.tapX = this.tapHeld.worldX;
    if (this.tapX !== null) {
      const dx = this.tapX - k1.x;
      const arrive = this.tapUse ? Math.max(30, (this.tapUse.r ?? 85) * 0.45) : 16;
      if (Math.abs(dx) > arrive) {
        out.x = Math.sign(dx);
        out.run = Math.abs(dx) > 240 || !!this.tapHeld;
        // hop over small things in the way
        const b = k1.body as Phaser.Physics.Arcade.Body;
        if (k1.onFloor && (b.blocked.left || b.blocked.right)) this.tapJumpAt = now;
      } else if (!this.tapHeld) {
        this.tapX = null;
        if (this.tapUse) {
          const o = this.tapUse;
          this.tapUse = undefined;
          if (!o.enabled || o.enabled()) {
            k1.pose('reach', 350);
            o.action(k1);
          }
        }
      }
    }
    if (now - this.tapJumpAt < 120) {
      out.jumpPressed = true;
      this.tapJumpAt = -1;
      this.tapJumpHold = now + 260;
    }
    out.jump = out.jump || now < this.tapJumpHold;
    return out;
  }
  private tapJumpHold = 0;

  // ------------------------------------------------------------ per-frame
  // ---- things that happen as the kids walk through: each fires once, when the older boy passes its spot
  private beats: { x: number; fn: () => void }[] = [];
  private beatX = NaN;
  protected beat(x: number, fn: () => void) {
    this.beats.push({ x, fn });
  }
  /** something crossing the scene: a bird over the sky, a train on the horizon, a critter on the ground */
  protected passBy(key: string, x0: number, x1: number, y: number, ms: number, o: { depth?: number; sf?: number; scale?: number; bob?: number; bobMs?: number; flap?: string; alpha?: number; y1?: number; ease?: string; keep?: boolean } = {}) {
    const img = this.add.image(x0, y, key).setDepth(o.depth ?? -30).setScrollFactor(o.sf ?? 1, 1).setScale(o.scale ?? 1).setFlipX(x1 < x0).setAlpha(o.alpha ?? 1);
    this.tweens.add({ targets: img, x: x1, duration: ms, ease: o.ease ?? 'Linear', onComplete: () => !o.keep && img.destroy() });
    if (o.y1 !== undefined) this.tweens.add({ targets: img, y: o.y1, duration: ms, ease: 'Sine.inOut' });
    else if (o.bob) this.tweens.add({ targets: img, y: y - o.bob, duration: o.bobMs ?? 300, yoyo: true, repeat: Math.ceil(ms / ((o.bobMs ?? 300) * 2)), ease: 'Sine.out' });
    if (o.flap) {
      const ev = this.time.addEvent({ delay: 130, loop: true, callback: () => (img.active ? img.setTexture(img.texture.key === key ? o.flap! : key) : ev.remove()) });
    }
    return img;
  }

  update(time: number, delta: number) {
    const k1 = this.kid1;
    const k2 = this.kid2;
    if (this.beats.length && k1) {
      const px = this.beatX;
      this.beatX = k1.x;
      if (!Number.isNaN(px) && Math.abs(k1.x - px) < 200) {
        const due = this.beats.filter((b) => (px - b.x) * (k1.x - b.x) <= 0 && px !== k1.x);
        if (due.length) {
          this.beats = this.beats.filter((b) => !due.includes(b));
          due.forEach((b) => b.fn());
        }
      }
    }
    const none: PInput = { x: 0, y: 0, run: false, jump: false, jumpPressed: false, interactPressed: false, handsPressed: false, left: false, right: false, up: false, down: false, back: false };
    const p1 = this.busy ? none : this.tapInput(controls.p1);
    const p2 = this.busy || !controls.p2Active ? none : controls.p2;

    const jumped = k1.drive(p1.x, p1.run, p1.jumpPressed, p1.jump);
    if (jumped) this.brain.leaderJumped(time);

    // hold hands
    const near = Math.abs(k1.x - k2.x) < 130 && Math.abs(k1.y - k2.y) < 120;
    if ((p1.handsPressed || p2.handsPressed) && !k2.riding && !k1.riding) {
      if (this.handsLinked) this.handsLinked = false;
      else if (near) {
        this.handsLinked = true;
        this.fx.heart.emitParticleAt((k1.x + k2.x) / 2, k1.y - 90, 1);
      } else if (!controls.p2Active) {
        // call the little one over
        this.brain.comeHere();
        this.fx.note.emitParticleAt(k1.x + k1.facing * 20, k1.y - 100, 1);
      }
    }
    if (this.handsLinked && (Math.abs(k1.x - k2.x) > 210 || Math.abs(k1.y - k2.y) > 260 || k2.riding || k1.riding)) this.handsLinked = false;

    if (this.handsLinked) {
      // the little one is pulled along and jumps as high as the big one
      const tx = k1.x - k1.facing * 44;
      const b2 = k2.body as Phaser.Physics.Arcade.Body;
      const b1 = k1.body as Phaser.Physics.Arcade.Body;
      b2.velocity.x = Phaser.Math.Clamp((tx - k2.x) * 12, -600, 600) + b1.velocity.x * 0.2;
      if (jumped && k2.onFloor) b2.velocity.y = k1.jumpV;
      k2.facing = k1.facing;
      k2.setFlipX(k1.facing < 0);
      k2.updateAnim();
    } else if (controls.p2Active && !this.busy) {
      this.brain.playerControlled();
      k2.drive(p2.x, p2.run, p2.jumpPressed, p2.jump);
      // keep player two inside the widest camera view
      const maxD = 1280 / this.minZoom - 220;
      if (k2.x - k1.x > maxD) k2.x = k1.x + maxD;
      if (k1.x - k2.x > maxD) k2.x = k1.x - maxD;
    } else if (!this.busy) {
      this.brain.update(time, delta);
    } else {
      this.brain.comeHere();
      k2.drive(0, false, false, false);
    }

    // interact
    if (p1.interactPressed) this.tryInteract(k1);
    if (p2.interactPressed) this.tryInteract(k2);

    this.dog?.tick(time, delta);
    this.updatePickups(time, delta);
    this.updatePrompt();
    this.updateCamera(false);
  }

  private interactPos(o: Interactable) {
    return o.target || o;
  }

  private nearest(kid: Kid): Interactable | undefined {
    let best: Interactable | undefined;
    let bd = Infinity;
    for (const o of this.interactables) {
      if (o.enabled && !o.enabled()) continue;
      const p = this.interactPos(o);
      let d = Phaser.Math.Distance.Between(kid.x, kid.y - 40, p.x, p.y);
      if (d >= (o.r ?? 85)) continue;
      if (typeof o.low === 'function' ? o.low() : o.low) d += 10000;
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }

  protected tryInteract(kid: Kid) {
    if (kid.riding && !this.onRidingInteract(kid)) return;
    const o = this.nearest(kid);
    if (o) {
      kid.pose('reach', 350);
      o.action(kid);
    } else if (kid.carrying) {
      this.useCarried(kid);
    } else {
      this.whistle(kid);
    }
  }

  private itemReadyAt = 0;
  private onUseItem = () => this.useItem(this.kid1);

  /** use whatever is ready in the pocket (see config/items.ts) */
  useItem(kid: Kid) {
    const now = this.time.now;
    if (this.busy || this.leaving || kid.riding || !this.scene.isActive() || now < this.itemReadyAt) return;
    this.itemReadyAt = now + 900;
    const id = Save.data.item || 'bubbles';
    if (id === 'ball' || id === 'frisbee') {
      this.useToy(kid, id);
      return;
    }
    const hx = kid.x + kid.facing * 30;
    const hy = kid.y - (kid.toddler ? 52 : 82);
    kid.pose('reach', 500);
    if (id === 'bubbles') {
      Audio.sfx('poof');
      for (let i = 0; i < 9; i++) {
        const b = this.add.image(hx, hy, 'bubble').setDepth(30).setScale(0.02).setAlpha(0.9);
        const size = Phaser.Math.FloatBetween(0.1, 0.24);
        const tx = hx + kid.facing * Phaser.Math.Between(40, 260);
        const ty = hy - Phaser.Math.Between(40, 210);
        const ms = Phaser.Math.Between(1700, 3000);
        this.tweens.add({ targets: b, scale: size, duration: 380, delay: i * 90, ease: 'Back.out' });
        this.tweens.add({ targets: b, x: tx, duration: ms, delay: i * 90, ease: 'Sine.out' });
        this.tweens.add({
          targets: b,
          y: ty,
          duration: ms,
          delay: i * 90,
          ease: 'Sine.inOut',
          onComplete: () => {
            this.fx.spark.emitParticleAt(b.x, b.y, 3);
            b.destroy();
          },
        });
      }
      // the dog cannot resist
      this.dog?.chase(hx + kid.facing * 150);
    } else if (id === 'treat') {
      const t = this.add.image(hx, hy - 10, 'itm_treat').setDepth(30).setScale(0.3);
      this.tweens.add({ targets: t, y: hy - 34, duration: 260, yoyo: true, hold: 500, onComplete: () => t.destroy() });
      if (this.dog && this.dog.mode !== 'wait') this.dog.treat(kid);
      else this.say(kid, this.dog ? 'Pet him first!' : 'Save it for the dog', 1500, -150, true);
    } else {
      Audio.sfx('jump');
      const pl = this.add.image(hx, hy, 'itm_plane').setDepth(30).setScale(0.34).setFlipX(kid.facing < 0);
      const dir = kid.facing;
      const land = this.groundY - 14;
      const dist = Phaser.Math.Between(430, 600);
      this.tweens.add({ targets: pl, x: hx + dir * dist, duration: 1900, ease: 'Sine.out' });
      this.tweens.chain({
        targets: pl,
        tweens: [
          { y: hy - 80, angle: -14 * dir, duration: 520, ease: 'Sine.out' },
          { y: hy - 40, angle: 6 * dir, duration: 520, ease: 'Sine.inOut' },
          { y: hy - 70, angle: -8 * dir, duration: 380, ease: 'Sine.inOut' },
          { y: land, angle: 24 * dir, duration: 480, ease: 'Sine.in' },
          { alpha: 0, duration: 500, delay: 900, onComplete: () => pl.destroy() },
        ],
      });
      this.dog?.chase(hx + dir * dist);
    }
  }

  /** scenes override: the ball and the Frisbee only make sense where there is room to throw */
  protected useToy(kid: Kid, _id: string) {
    this.say(kid, 'That is for the yard!', 1500, -150, true);
  }

  /** scenes override: return true to let a riding kid interact */
  protected onRidingInteract(_kid: Kid) {
    return false;
  }
  /** scenes override: interact pressed while carrying something, nothing else nearby */
  protected useCarried(_kid: Kid) {}

  protected whistle(kid: Kid) {
    Audio.sfx('whistle');
    this.fx.note.emitParticleAt(kid.x + kid.facing * 18, kid.y - (kid.toddler ? 60 : 96), 2);
    this.dog?.call();
  }

  private updatePickups(time: number, delta: number) {
    const dt = delta / 1000;
    for (const p of [...this.pickups]) {
      const s = p.sprite;
      p.t += dt;
      if (p.readyAt) {
        // popping out of the ground / a tree
        p.vy += 1500 * dt;
        s.x += p.vx * dt;
        s.y += p.vy * dt;
        if (p.vy > 0 && !p.grounded) {
          const surf = Number.isNaN(p.ground) ? this.surfaceBelow(s.x, s.y - 30) : p.ground;
          if (surf !== undefined && s.y + s.displayHeight * 0.4 >= surf) {
            this.settle(p, surf);
            p.vy = 0;
            p.vx = 0;
          }
        }
        if (p.grounded && time > p.readyAt) p.readyAt = 0;
        if (s.y > this.worldH) {
          p.readyAt = 0;
          s.y = p.homeY;
        }
        continue;
      }
      if (p.behavior === 'flutter') {
        s.x = p.homeX + Math.sin(p.t * 0.7) * 150 + Math.sin(p.t * 2.1) * 30;
        s.y = p.homeY + Math.sin(p.t * 1.3) * 34;
        s.scaleX = 0.6 * (0.55 + Math.abs(Math.sin(p.t * 9)) * 0.45);
      } else if (p.behavior === 'hop') {
        s.x += (p.homeX - s.x) * 0.08;
        s.y = p.homeY - Math.abs(Math.sin(Math.min(1, Math.abs(p.homeX - s.x) / 180) * Math.PI)) * 70;
      } else if (p.grounded) {
        // resting things stay put and catch the light now and then
        if (time > (p.glintAt || 0)) {
          p.glintAt = time + Phaser.Math.Between(2200, 4200);
          const tw = this.add.image(s.x + Phaser.Math.Between(-10, 10), s.y - s.displayHeight * Phaser.Math.FloatBetween(0.45, 0.8), 'twinkle').setDepth(19).setScale(0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.9);
          this.tweens.add({ targets: tw, scale: 0.45, angle: 45, duration: 260, yoyo: true, ease: 'Sine.out', onComplete: () => tw.destroy() });
        }
      } else {
        s.y = p.homeY + Math.sin(p.t * 2) * 4;
      }
      for (const k of [this.kid1, this.kid2]) {
        const d = Phaser.Math.Distance.Between(k.x, k.y - 40, s.x, s.y);
        if (p.behavior === 'hop' && p.hops < 2 && d < 130 && Math.abs(p.homeX - s.x) < 10) {
          p.hops++;
          const dir = k.x < s.x ? 1 : -1;
          p.homeX = Phaser.Math.Clamp(p.homeX + dir * 200, 80, this.worldW - 80);
          Audio.sfx('jump');
          break;
        }
        if (d < 62) {
          this.collect(p);
          break;
        }
      }
    }
  }

  private updatePrompt() {
    const mine = this.busy || this.kid1.riding ? undefined : this.nearest(this.kid1);
    this.game.registry.set('action', this.kid1.riding ? '' : mine ? mine.label || 'Use' : this.kid1.carrying ? 'Throw' : '');
    let o = this.busy ? undefined : this.nearest(this.kid1);
    if (!o && controls.p2Active && !this.busy) o = this.nearest(this.kid2);
    if (o && !(typeof o.quiet === 'function' ? o.quiet() : o.quiet)) {
      const p = this.interactPos(o);
      this.prompt.setVisible(true).setPosition(p.x, p.y - 96);
      const pad = controls.padSeen;
      this.promptKey.setVisible(!controls.touchSeen).setPosition(p.x + 30, p.y - 104).setText(pad ? 'X' : 'E');
    } else {
      this.prompt.setVisible(false);
      this.promptKey.setVisible(false);
    }
  }

  protected updateCamera(snap: boolean) {
    const cam = this.cameras.main;
    const k1 = this.kid1;
    const k2 = this.kid2;
    const dt = Math.min(0.05, this.game.loop.delta / 1000);
    const dx = Math.abs(k1.x - k2.x);
    const dy = Math.abs(k1.y - k2.y);
    let targetZoom = Phaser.Math.Clamp(Math.min(1280 / (dx + 620), 720 / (dy + 460)), this.minZoom, 1);
    // pixel art only stays crisp at whole-pixel zooms: 4 or 3 screen pixels per art pixel
    if (ART.pixel) targetZoom = targetZoom > (cam.zoom > 0.9 ? 0.82 : 0.9) ? 1 : 0.75;
    let z = snap ? targetZoom : cam.zoom + (targetZoom - cam.zoom) * (1 - Math.exp(-dt * (ART.pixel ? 7 : 3)));
    if (ART.pixel && Math.abs(z - targetZoom) < 0.012) z = targetZoom;
    cam.setZoom(z);
    const hw = 640 / z;
    const hh = 360 / z;
    // look ahead in the direction of travel so there is always room to see where you run
    const v1 = k1.body ? (k1.body as Phaser.Physics.Arcade.Body).velocity : { x: 0, y: 0 };
    const want = Phaser.Math.Clamp(v1.x * 0.42, -190, 190) + k1.facing * 40;
    this.lookX = snap ? k1.facing * 40 : this.lookX + (want - this.lookX) * (1 - Math.exp(-dt * 2.6));
    const together = this.handsLinked || dx < 260;
    const midX = (together ? k1.x : (k1.x * 2 + k2.x) / 3) + this.lookX;
    const midY = (k1.y * 2 + k2.y) / 3 + Phaser.Math.Clamp(v1.y * 0.12, -40, 90);
    const cx = this.worldW <= hw * 2 ? this.worldW / 2 : Phaser.Math.Clamp(midX, hw, this.worldW - hw);
    const cy = this.flatCam ? this.groundY - 240 / z : Phaser.Math.Clamp(midY - 110, hh - 400, this.worldH - hh);
    const kx = 1 - Math.exp(-dt * 7.5);
    this.camX = snap ? cx : this.camX + (cx - this.camX) * kx;
    this.camY = snap ? cy : this.camY + (cy - this.camY) * (1 - Math.exp(-dt * 5));
    cam.centerOn(this.camX, this.camY);
    paintFocus(this, k1, k2);
  }

  /** a soft light that travels with each kid so they stay readable in dim places */
  protected kidLights(lm: LightMap, r: number, color: number, a: number) {
    lm.add({ x: 0, y: 0, r, color, a, follow: this.kid1, offY: -70 });
    lm.add({ x: 0, y: 0, r: r * 0.8, color, a, follow: this.kid2, offY: -50 });
  }

  /** screen-fixed backdrop that still covers the view when the camera zooms out */
  protected backdrop(key: string, depth = -100) {
    return this.add.image(640, 360, key).setScrollFactor(0).setDepth(depth).setScale(1 / this.minZoom + 0.02);
  }

  /** soft glow on the whole scene; skipped where WebGL post effects are missing */
  protected softGlow(strength = 0.35) {
    const cam = this.cameras.main as any;
    try {
      // Off by default: the bloom pass washed out the watercolor palette in testing. The glow
      // is painted into the textures instead. Add ?glow to the URL to try the post effect.
      if (this.game.renderer.type === Phaser.WEBGL && cam.postFX && this.game.registry.get('glow') && !this.game.registry.get('lowfx')) {
        cam.postFX.clear();
        cam.postFX.addBloom(0xfff4dd, 1, 1, 1.1, strength, 4);
      }
    } catch {
      /* no post effects available */
    }
  }
}

/** how each place lights the boys, so they sit in the painting instead of on top of it */
export const LIGHTS: Record<string, SceneLight> = {
  Yard: { tint: 0xf4e8d4, top: 0xfffaf0, shade: 0xb8bcc8, rim: 0xfff2c4, dir: 1, glow: 0.1, cast: 0.6 },
  Cowboy: { tint: 0xf0bc98, top: 0xffe0b8, shade: 0x9c7088, rim: 0xffb060, dir: 1, glow: 0.2, cast: 0.7 },
  Space: { tint: 0xc4c8f4, top: 0xf0f2ff, shade: 0x8080c0, rim: 0xa8d8ff, dir: -1, glow: 0.22, cast: 0.5 },
  House: { tint: 0xf2dcc0, top: 0xfff2e0, shade: 0xc0a898, rim: 0xffdca8, dir: -1, glow: 0.08, cast: 0.55 },
  Bedroom: { tint: 0xf2dcc0, top: 0xfff2e0, shade: 0xc0a898, rim: 0xffdca8, dir: 1, glow: 0.08, cast: 0.55 },
};
export const YARD_DUSK: SceneLight = { tint: 0xc0acd4, top: 0xe6d0e0, shade: 0x7c70a8, rim: 0xffb478, dir: -1, glow: 0.2, cast: 0.45 };
