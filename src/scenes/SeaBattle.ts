// Pirate world, part two: a turn-based pillow fight between the sandbox ship and the patchwork
// ship of the stuffed-animal pirates. Each turn pick Cannon (timing bar), Splash (soaks them so
// their next shot flops and they are easier to hit) or Board (a wooden-sword duel).
// A swamped ship is towed back to port and the pirates keep a few coins; beaten pirates burst
// into stuffing, pop back up and join the crew.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { ensureOutfit, ensureDogCostume, dogOrigin, DOG_FRAMES } from '../art/characters';
import { MenuNav, pillButton, KID_FONT, ensureCrayon, paper, bubble } from '../ui/widgets';

const SEA_Y = 652;
const US = 330;
const THEM = 950;
const SC = 0.8;
const MAX_CHEER = 5;

type Phase = 'intro' | 'menu' | 'aim' | 'busy' | 'block' | 'scuffle' | 'done';

export class SeaBattle extends Phaser.Scene {
  private nav!: MenuNav;
  private ui: Phaser.GameObjects.GameObject[] = [];
  private phase: Phase = 'intro';
  private us!: Phaser.GameObjects.Container;
  private them!: Phaser.GameObjects.Container;
  private kid!: Phaser.GameObjects.Sprite;
  private tod!: Phaser.GameObjects.Sprite;
  private dog!: Phaser.GameObjects.Sprite;
  private teddy!: Phaser.GameObjects.Image;
  private monkey!: Phaser.GameObjects.Image;
  private pillow!: Phaser.GameObjects.Image;
  private tpillow!: Phaser.GameObjects.Image;
  private fluff!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private cheer = MAX_CHEER;
  private hp = 5;
  private maxHp = 5;
  private level = 0;
  private soggy = false;
  private umbrella = false;
  private hearts: Phaser.GameObjects.Image[] = [];
  private puffs: Phaser.GameObjects.Image[] = [];
  private tap = false;
  private armAt = 0;
  // cannon timing bar
  private mark!: Phaser.GameObjects.Rectangle;
  private zoneX = 0;
  private zoneW = 0;
  private markDir = 1;
  private sweeps = 0;
  // block and scuffle windows
  private winFrom = 0;
  private winTo = 0;
  private resolved = false;
  private onPress?: (good: boolean) => void;
  private kidHome = { x: 0, y: 0 };

  constructor() {
    super('SeaBattle');
  }

  create(data: { first?: boolean }) {
    const S = Save.sea;
    const T = this.textures;
    this.ui = [];
    this.hearts = [];
    this.puffs = [];
    this.phase = 'intro';
    this.soggy = false;
    this.umbrella = false;
    this.cheer = MAX_CHEER;
    this.level = Math.min(4, S.wins);
    this.maxHp = 6 + this.level;
    this.hp = this.maxHp - (data?.first ? 1 : 0);
    this.game.registry.set('modal', true);
    Audio.setMood('battle');
    ensureCrayon(this);
    ensureOutfit(this, 'pirate');
    this.makeTextures();
    this.cameras.main.fadeIn(450, 30, 90, 130);

    if (T.exists('battle_bg')) this.add.image(640, 360, 'battle_bg').setDisplaySize(1280, 720).setDepth(-10);
    else this.add.rectangle(640, 360, 1280, 720, 0x7fc6d8).setDepth(-10);

    // ---- our ship: the boys and the dog stand in the sandbox behind its wall
    const kk = T.exists('kid_pirate') ? 'kid_pirate' : 'kid';
    const tk = T.exists('toddler_pirate') ? 'toddler_pirate' : 'toddler';
    ensureDogCostume(this, 'pirate');
    const dk = T.exists('dog_pirate') ? 'dog_pirate' : 'dog';
    this.kid = this.add.sprite(-108, -92, kk, 0).setOrigin(0.5, 1).setScale(0.78);
    this.tod = this.add.sprite(-168, -92, tk, 0).setOrigin(0.5, 1).setScale(0.78);
    this.dog = this.add.sprite(64, -96, dk, DOG_FRAMES.sit).setScale(0.74);
    const [ox, oy] = dogOrigin(this, dk);
    this.dog.setOrigin(ox, oy);
    const ship = this.add.image(0, 0, T.exists('ship_side') ? 'ship_side' : 'ui_btn').setOrigin(0.5, 1).setScale(SC);
    this.pillow = this.add.image(-80, -150, 'wood_sword').setOrigin(0.1, 0.5).setAngle(-50).setVisible(false);
    this.us = this.add.container(US, SEA_Y, [this.tod, this.kid, this.dog, ship, this.pillow]).setDepth(5);
    this.kidHome = { x: this.kid.x, y: this.kid.y };

    // ---- their ship: Captain Teddy on the stern, the sock monkey up front
    const pship = this.add.image(0, 0, T.exists('pirate_side') ? 'pirate_side' : 'ui_btn').setOrigin(0.5, 1).setScale(SC);
    const captainIsMonkey = S.wins % 2 === 1;
    this.teddy = this.add.image(126, -112, T.exists('teddy_captain') ? 'teddy_captain' : 'ui_star').setOrigin(0.5, 1).setScale(0.43);
    this.monkey = this.add.image(-96, -96, T.exists('sock_monkey') ? 'sock_monkey' : 'ui_star').setOrigin(0.5, 1).setScale(0.45);
    if (captainIsMonkey) {
      const tx = this.teddy.x;
      this.teddy.x = this.monkey.x + 20;
      this.monkey.x = tx;
    }
    this.tpillow = this.add.image(0, 0, 'wood_sword').setOrigin(0.9, 0.5).setVisible(false);
    this.them = this.add.container(THEM, SEA_Y, [pship, this.monkey, this.teddy, this.tpillow]).setDepth(5);

    for (const [c, ms, a] of [[this.us, 1900, 1.4], [this.them, 2300, -1.2]] as [Phaser.GameObjects.Container, number, number][]) {
      this.tweens.add({ targets: c, y: SEA_Y + 9, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: c, angle: { from: -a, to: a }, duration: ms * 1.3, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    // ---- water in front, so the hulls sit in the sea
    for (let n = 0; n < 2; n++) {
      const g = this.add.graphics().setDepth(8 + n);
      g.fillStyle(n ? 0x1d6f96 : 0x2b86ad, n ? 0.92 : 0.8);
      g.beginPath();
      g.moveTo(-200, 760);
      for (let x = -200; x <= 1500; x += 20) g.lineTo(x, 640 + n * 22 + Math.sin(x / 70 + n * 2) * 7);
      g.lineTo(1500, 760);
      g.closePath();
      g.fillPath();
      this.tweens.add({ targets: g, x: n ? -120 : 110, duration: 3800 + n * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.fluff = this.add.particles(0, 0, 'fluff', { lifespan: { min: 700, max: 1400 }, speed: { min: 60, max: 260 }, angle: { min: 200, max: 340 }, gravityY: 240, scale: { start: 0.9, end: 0.3 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 }, emitting: false }).setDepth(20);
    this.drops = this.add.particles(0, 0, 'p_drop', { lifespan: 600, speed: { min: 80, max: 240 }, angle: { min: 200, max: 340 }, gravityY: 620, scale: { start: 1.6, end: 0.5 }, emitting: false }).setDepth(20);

    // ---- hearts and stuffing
    this.add.text(60, 150, 'Our ship', { fontFamily: KID_FONT, fontSize: '30px', color: '#fffaf0', stroke: '#1c4a66', strokeThickness: 6 }).setOrigin(0, 0.5).setDepth(30);
    for (let i = 0; i < MAX_CHEER; i++) this.hearts.push(this.add.image(206 + i * 48, 150, 'ui_btn_heart').setDisplaySize(44, 44).setDepth(30));
    this.add.text(1220, 150, captainIsMonkey ? 'Sock monkeys' : 'Captain Teddy', { fontFamily: KID_FONT, fontSize: '30px', color: '#fffaf0', stroke: '#5a2a6a', strokeThickness: 6 }).setOrigin(1, 0.5).setDepth(30);
    for (let i = 0; i < this.maxHp; i++) this.puffs.push(this.add.image(1198 - i * 44, 196, 'fluff').setDisplaySize(40, 40).setDepth(30));
    this.bars();

    this.nav = new MenuNav(this, 70);
    this.input.on('pointerdown', () => (this.tap = true));
    this.events.once('shutdown', () => this.input.removeAllListeners());

    const who = captainIsMonkey ? this.monkey : this.teddy;
    this.time.delayedCall(600, () => this.talk(who, data?.first ? 'Who fired that? All hands on deck!' : 'Arrr! Hand over your gold, landlubbers!', 2200));
    this.time.delayedCall(1700, () => this.talk(this.kid, 'Never! Man the cannon!', 1500, this.us));
    this.time.delayedCall(3300, () => this.menu());
  }

  private makeTextures() {
    const T = this.textures;
    const mk = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
      if (T.exists(key)) return;
      const t = T.createCanvas(key, w, h)!;
      draw(t.getContext());
      t.refresh();
    };
    mk('wood_sword', 92, 46, (c) => {
      // a wooden practice sword
      c.lineJoin = 'round';
      c.strokeStyle = '#5a3a1e';
      c.lineWidth = 3;
      c.fillStyle = '#d9b27a';
      c.beginPath();
      c.moveTo(24, 17);
      c.lineTo(80, 19);
      c.lineTo(90, 23);
      c.lineTo(80, 27);
      c.lineTo(24, 29);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,240,200,0.8)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(28, 21);
      c.lineTo(78, 22);
      c.stroke();
      c.strokeStyle = '#5a3a1e';
      c.lineWidth = 3;
      c.fillStyle = '#8a5a2e';
      c.fillRect(19, 8, 7, 30);
      c.strokeRect(19, 8, 7, 30);
      c.fillStyle = '#6a4424';
      c.fillRect(3, 19, 16, 8);
      c.strokeRect(3, 19, 16, 8);
    });
    mk('fluff', 48, 48, (c) => {
      c.fillStyle = '#fffdf8';
      for (const [x, y, r] of [[24, 26, 13], [14, 22, 9], [33, 20, 10], [22, 14, 9], [32, 31, 8], [15, 32, 7]]) {
        c.beginPath();
        c.arc(x, y, r, 0, 6.3);
        c.fill();
      }
      c.strokeStyle = 'rgba(150,160,190,0.55)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(24, 26, 8, 0.4, 2.4);
      c.stroke();
    });
    mk('sock_ball', 34, 34, (c) => {
      c.fillStyle = '#3a3e4a';
      c.beginPath();
      c.arc(17, 17, 14, 0, 6.3);
      c.fill();
      c.strokeStyle = '#1a1c24';
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(17, 17, 9, 2, 4);
      c.stroke();
    });
    mk('rubber_ball', 28, 28, (c) => {
      c.fillStyle = '#d8382e';
      c.beginPath();
      c.arc(14, 14, 12, 0, 6.3);
      c.fill();
      c.strokeStyle = '#7a1c18';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath();
      c.arc(10, 9, 3.4, 0, 6.3);
      c.fill();
    });
  }

  // ------------------------------------------------------------ helpers
  private keep<T extends Phaser.GameObjects.GameObject>(o: T, depth = 40) {
    this.ui.push(o);
    (o as any).setDepth?.(depth);
    return o;
  }
  private clearUi() {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.nav.clear();
  }
  private pill(x: number, y: number, text: string, cb: () => void, tint = 0xffffff, scale = 0.72) {
    const o = pillButton(this, this.nav, x, y, text, cb, tint, scale);
    o.forEach((q) => this.keep(q as Phaser.GameObjects.GameObject, 42));
    return o;
  }
  private talk(who: { x: number; y: number }, text: string, ms = 1800, box: Phaser.GameObjects.Container = this.them) {
    const img = who as Phaser.GameObjects.Image;
    const x = Phaser.Math.Clamp(box.x + who.x, 190, 1090);
    const y = box.y + who.y - (img.displayHeight || 100) - 6;
    bubble(this, x, y, text, ms).setDepth(50);
  }
  private banner(text: string, color = '#fffaf0', ms = 900) {
    const t = this.add.text(640, 300, text, { fontFamily: KID_FONT, fontSize: '70px', color, stroke: '#1c4a66', strokeThickness: 10 }).setOrigin(0.5).setDepth(60).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: 270, delay: ms, duration: 260, onComplete: () => t.destroy() });
  }
  private bars() {
    this.hearts.forEach((h, i) => h.setAlpha(i < this.cheer ? 1 : 0.22));
    this.puffs.forEach((p, i) => p.setAlpha(i < this.hp ? 1 : 0.2).setTint(i < this.hp ? 0xffffff : 0x556688));
  }
  private hint(text: string) {
    this.keep(paper(this, Math.max(300, text.length * 15 + 60), 62).setPosition(640, 250), 40);
    this.keep(this.add.text(640, 250, text, { fontFamily: KID_FONT, fontSize: '30px', color: '#4a3a6a' }).setOrigin(0.5), 41);
  }
  /** an arc through the air */
  private lob(key: string, x0: number, y0: number, x1: number, y1: number, ms: number, up: number, done: (o: Phaser.GameObjects.Image) => void, scale = 1) {
    const o = this.add.image(x0, y0, key).setDepth(18).setScale(scale);
    const t = { k: 0 };
    this.tweens.add({
      targets: t,
      k: 1,
      duration: ms,
      onUpdate: () => {
        o.setPosition(x0 + (x1 - x0) * t.k, y0 + (y1 - y0) * t.k - Math.sin(t.k * Math.PI) * up);
        o.angle += 9;
      },
      onComplete: () => done(o),
    });
    return o;
  }
  private hurtThem(n: number) {
    this.hp = Math.max(0, this.hp - n);
    this.bars();
    this.fluff.emitParticleAt(THEM, SEA_Y - 170, 10 + n * 8);
    Audio.sfx('poof');
    this.tweens.add({ targets: this.them, x: THEM + 14, duration: 60, yoyo: true, repeat: 3 });
  }
  private hurtUs() {
    this.cheer = Math.max(0, this.cheer - 1);
    this.bars();
    Audio.sfx('bonk');
    this.tweens.add({ targets: this.us, x: US - 12, duration: 60, yoyo: true, repeat: 3 });
    this.tweens.add({ targets: [this.kid, this.tod], scaleY: 0.66, duration: 110, yoyo: true });
  }

  // ------------------------------------------------------------ the turn menu
  private menu() {
    if (this.hp <= 0) return this.win();
    this.clearUi();
    this.phase = 'menu';
    const S = Save.sea;
    this.keep(paper(this, 860, 124).setPosition(640, 648), 40);
    const wobbly = this.soggy || this.hp <= Math.ceil(this.maxHp / 2);
    this.pill(350, 632, 'Cannon', () => this.aim(), 0xf6c0b0);
    this.pill(640, 632, 'Splash', () => this.splash(), 0xbfe0f6);
    this.pill(930, 632, wobbly ? 'Board!' : 'Board', () => this.board(), wobbly ? 0xf6e08a : 0xffffff);
    const tip = this.soggy ? 'They are soggy and wobbly. Board now!' : wobbly ? 'They are wobbly. Board them!' : 'Pick a move, captain.';
    this.keep(this.add.text(640, 682, tip, { fontFamily: KID_FONT, fontSize: '26px', color: '#a07a52' }).setOrigin(0.5), 41);
    if (S.cookie > 0 && this.cheer < MAX_CHEER) {
      this.keep(this.add.image(1150, 520, 'g_cookie').setDisplaySize(50, 50), 42);
      this.pill(1150, 574, `Cookie x${S.cookie}`, () => this.cookie(), 0xf6e0b0, 0.5);
    }
    this.pill(112, 84, 'Sail away', () => this.leave(false), 0xffffff, 0.5);
    this.nav.onBack = () => this.leave(false);
  }

  private cookie() {
    const S = Save.sea;
    S.cookie--;
    Save.saveSea();
    this.cheer = Math.min(MAX_CHEER, this.cheer + 2);
    this.bars();
    Audio.sfx('cheer');
    this.talk(this.kid, 'Patched up. Back in the fight!', 1200, this.us);
    this.clearUi();
    this.phase = 'busy';
    this.time.delayedCall(1300, () => this.enemyTurn());
  }

  // ------------------------------------------------------------ cannon
  private aim() {
    this.clearUi();
    this.phase = 'aim';
    this.armAt = this.time.now + 280;
    this.sweeps = 0;
    this.markDir = 1;
    const W = 560;
    this.zoneW = Save.sea.cannon ? 150 : 110;
    this.zoneX = 640 + Phaser.Math.Between(-150, 190);
    this.keep(paper(this, W + 60, 86).setPosition(640, 664), 40);
    this.keep(this.add.rectangle(640, 664, W, 34, 0xd8c8a8).setStrokeStyle(3, 0x6a4a36), 41);
    this.keep(this.add.rectangle(this.zoneX, 664, this.zoneW, 34, 0x8fd07a), 42);
    this.keep(this.add.rectangle(this.zoneX, 664, this.zoneW * 0.36, 34, 0xf6d84a), 43);
    this.mark = this.keep(this.add.rectangle(640 - W / 2, 664, 12, 58, 0xc8443a).setStrokeStyle(3, 0x4a1a16), 44);
    this.hint(controls.touchSeen ? 'Tap when the red line is on the gold!' : 'Press when the red line is on the gold!');
  }
  private shoot() {
    const d = Math.abs(this.mark.x - this.zoneX);
    const S = Save.sea;
    const bull = d < this.zoneW * 0.18;
    const hit = d < this.zoneW / 2;
    this.clearUi();
    this.phase = 'busy';
    Audio.sfx('bounce');
    this.tweens.add({ targets: this.us, x: US - 16, duration: 90, yoyo: true });
    const balls = S.cannon ? 3 : 1;
    const dmg = hit ? (bull ? 2 : 1) + (S.cannon ? 1 : 0) : 0;
    for (let b = 0; b < balls; b++) {
      const x1 = hit ? THEM - 40 + b * 46 : d > 0 && this.mark.x < this.zoneX ? 640 + b * 30 : 1240 + b * 20;
      const y1 = hit ? SEA_Y - 150 - b * 26 : SEA_Y + 10;
      this.time.delayedCall(b * 110, () =>
        this.lob('rubber_ball', US + 180, SEA_Y - 120, x1, y1, 620, 200, (o) => {
          if (hit) {
            // rubber balls bounce off
            this.tweens.add({ targets: o, x: o.x + Phaser.Math.Between(-140, 140), y: SEA_Y + 20, duration: 520, ease: 'Quad.in', onComplete: () => o.destroy() });
          } else {
            this.drops.emitParticleAt(o.x, o.y, 14);
            Audio.sfx('splash');
            o.destroy();
          }
        }, 1.2),
      );
    }
    this.time.delayedCall(640, () => {
      if (hit) {
        this.banner(bull ? 'Bullseye!' : 'Boing!', bull ? '#f6d84a' : '#fffaf0');
        this.hurtThem(dmg);
        this.dogHelps();
      } else this.banner('Splash...', '#bfe0f6');
    });
    this.time.delayedCall(1900, () => this.enemyTurn());
  }
  /** the first mate barks so loudly that some stuffing falls out */
  private dogHelps() {
    if (Math.random() > 0.3 || this.hp <= 1) return;
    this.time.delayedCall(520, () => {
      this.dog.setFrame(DOG_FRAMES.bark);
      Audio.sfx('bark');
      this.talk(this.dog, 'WOOF!', 900, this.us);
      this.hurtThem(1);
      this.time.delayedCall(600, () => this.dog.setFrame(DOG_FRAMES.sit));
    });
  }

  // ------------------------------------------------------------ splash
  private splash() {
    this.clearUi();
    this.phase = 'busy';
    Audio.sfx('splash');
    if (this.umbrella) {
      // twice in a row does not work: the monkey is ready this time
      for (let i = 0; i < 12; i++) this.time.delayedCall(i * 40, () => this.lob('p_drop', US + 120, SEA_Y - 170, THEM - 140 + i * 16, SEA_Y - 250, 520, 150, (o) => o.destroy(), 2));
      this.time.delayedCall(560, () => {
        this.banner('Umbrella!', '#bfe0f6');
        this.talk(this.monkey, 'Ha! Not this time!', 1300);
        this.drops.emitParticleAt(THEM - 60, SEA_Y - 250, 16);
      });
      this.umbrella = false;
      this.time.delayedCall(1900, () => this.enemyTurn());
      return;
    }
    for (let i = 0; i < 14; i++) this.time.delayedCall(i * 40, () => this.lob('p_drop', US + 120, SEA_Y - 170, THEM - 150 + i * 22, SEA_Y - 190, 560, 190, (o) => o.destroy(), 2.2));
    this.time.delayedCall(620, () => {
      this.drops.emitParticleAt(THEM, SEA_Y - 200, 30);
      this.banner('Soaked!', '#bfe0f6');
      this.soggy = true;
      this.umbrella = true;
      [this.teddy, this.monkey].forEach((p) => p.setTint(0xa8c8f0));
      this.hurtThem(1);
      this.talk(this.teddy, 'Blast! The powder is wet!', 1300);
    });
    this.time.delayedCall(2000, () => this.enemyTurn());
  }

  // ------------------------------------------------------------ their turn
  private enemyTurn() {
    if (this.hp <= 0) return this.win();
    this.clearUi();
    this.phase = 'busy';
    const thrower = Math.random() < 0.5 ? this.monkey : this.teddy;
    this.tweens.add({ targets: thrower, angle: { from: 0, to: 16 }, duration: 240, yoyo: true });
    if (this.soggy) {
      // a wet sock ball does not go far
      this.lob('sock_ball', THEM + thrower.x, SEA_Y - 190, 640, SEA_Y + 6, 700, 120, (o) => {
        this.drops.emitParticleAt(o.x, o.y, 12);
        Audio.sfx('splash');
        o.destroy();
        this.banner('Plop!', '#bfe0f6', 700);
      });
      this.soggy = false;
      [this.teddy, this.monkey].forEach((p) => p.clearTint());
      this.time.delayedCall(1700, () => this.menu());
      return;
    }
    this.umbrella = false;
    const ms = Math.max(900, 1500 - this.level * 110);
    const win = Math.max(380, 620 - this.level * 40);
    this.phase = 'block';
    this.resolved = false;
    this.armAt = this.time.now + 200;
    this.winFrom = this.time.now + ms - win;
    this.winTo = this.time.now + ms + 90;
    this.hint(controls.touchSeen ? 'Incoming! Tap to knock it away!' : 'Incoming! Press to knock it away!');
    const ring = this.keep(this.add.circle(US - 90, SEA_Y - 190, 86).setStrokeStyle(8, 0xf6d84a), 30);
    this.tweens.add({ targets: ring, scale: 0.42, duration: ms - 60, ease: 'Linear' });
    const ball = this.lob('sock_ball', THEM + thrower.x, SEA_Y - 190, US - 90, SEA_Y - 190, ms, 210, (o) => {
      if (this.resolved) return o.destroy();
      this.resolved = true;
      o.destroy();
      this.clearUi();
      this.phase = 'busy';
      this.hurtUs();
      this.banner('Hit!', '#f6c0d0', 700);
      this.afterBlock();
    }, 1.25);
    this.onPress = (good) => {
      if (this.resolved) return;
      this.swing(this.kid, this.pillow);
      if (!good) return; // swung too early: he can try again
      this.resolved = true;
      this.clearUi();
      this.phase = 'busy';
      Audio.sfx('bounce');
      this.banner('Whack!', '#f6d84a', 700);
      const bx = ball.x;
      const by = ball.y;
      this.tweens.killTweensOf(ball);
      ball.setVisible(false);
      this.lob('sock_ball', bx, by, 1320, 80, 600, 60, (o) => o.destroy(), 1.25);
      this.afterBlock();
    };
  }
  private afterBlock() {
    this.onPress = undefined;
    if (this.cheer <= 0) {
      this.time.delayedCall(700, () => this.lose());
    } else this.time.delayedCall(1200, () => this.menu());
  }
  private swing(who: Phaser.GameObjects.Sprite, pillow: Phaser.GameObjects.Image) {
    pillow.setVisible(true).setPosition(who.x + 26, who.y - who.displayHeight * 0.55);
    this.tweens.killTweensOf(pillow);
    this.tweens.add({ targets: pillow, angle: { from: -110, to: 30 }, duration: 190, ease: 'Quad.out', onComplete: () => this.time.delayedCall(160, () => pillow.setVisible(false)) });
  }

  // ------------------------------------------------------------ boarding scuffle
  private board() {
    this.clearUi();
    this.phase = 'busy';
    const wobbly = this.soggy || this.hp <= Math.ceil(this.maxHp / 2);
    const rounds = 4;
    const foe = this.teddy;
    // a plank across, and the big brother hops over
    const plank = this.add.rectangle(640, SEA_Y - 96, 250, 12, 0xb8854a).setStrokeStyle(3, 0x6a4a26).setDepth(4).setScale(0, 1);
    this.tweens.add({ targets: plank, scaleX: 1, duration: 300 });
    Audio.sfx('flip');
    this.talk(this.kid, 'Charge!', 900, this.us);
    // lift him out of the ship's container so he can cross
    const wx = this.us.x + this.kid.x;
    const wy = this.us.y + this.kid.y;
    this.us.remove(this.kid);
    this.kid.setPosition(wx, wy).setDepth(12);
    this.pillow.setVisible(false);
    this.us.remove(this.pillow);
    this.pillow.setDepth(13);
    const spotX = THEM + foe.x - 104;
    const spotY = SEA_Y + foe.y + 4;
    this.tweens.add({ targets: this.kid, x: spotX, duration: 700, delay: 350, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.kid, y: spotY - 90, duration: 350, delay: 350, yoyo: true, ease: 'Sine.out', onComplete: () => this.kid.setY(spotY) });
    let round = 0;
    const next = () => {
      if (this.hp <= 0 || round >= rounds) return this.unboard(plank);
      round++;
      this.clearUi();
      this.phase = 'scuffle';
      this.resolved = false;
      const wait = Phaser.Math.Between(650, 1300);
      const open = (wobbly ? 760 : 470) - this.level * 30;
      this.armAt = this.time.now + 150;
      this.winFrom = this.time.now + wait;
      this.winTo = this.winFrom + open;
      this.hint(`Sword fight ${round} of ${rounds}: wait for the opening, then strike!`);
      // the bear winds up, then leaves himself open
      this.tweens.add({ targets: foe, angle: 14, duration: wait * 0.8, ease: 'Sine.inOut' });
      this.tpillow.setVisible(true).setPosition(foe.x - 36, foe.y - 86).setAngle(60);
      this.tweens.add({ targets: this.tpillow, angle: 110, duration: wait * 0.8 });
      const star = this.keep(this.add.image(THEM + foe.x - 40, SEA_Y + foe.y - 190, 'ui_star').setDisplaySize(96, 96).setVisible(false), 30);
      this.time.delayedCall(wait, () => {
        if (!star.active || this.resolved) return;
        star.setVisible(true);
        Audio.sfx('select');
        this.tweens.add({ targets: star, angle: 360, scale: star.scale * 1.25, duration: open });
      });
      const end = (good: boolean, early = false) => {
        if (this.resolved) return;
        this.resolved = true;
        this.onPress = undefined;
        this.phase = 'busy';
        this.tweens.killTweensOf(foe);
        this.tweens.killTweensOf(this.tpillow);
        if (good) {
          this.swing(this.kid, this.pillow);
          this.banner('Hit!', '#f6d84a', 600);
          this.tweens.add({ targets: foe, angle: 360, duration: 420, onComplete: () => foe.setAngle(0) });
          this.tpillow.setVisible(false);
          this.hurtThem(1);
        } else {
          this.tweens.add({ targets: this.tpillow, angle: -30, duration: 160, onComplete: () => this.time.delayedCall(200, () => this.tpillow.setVisible(false)) });
          this.tweens.add({ targets: foe, angle: 0, duration: 200 });
          this.banner(early ? 'Too soon!' : 'Ouch!', '#f6c0d0', 600);
          this.cheer = Math.max(0, this.cheer - 1);
          this.bars();
          Audio.sfx('giggle');
          this.tweens.add({ targets: this.kid, scaleY: 0.6, duration: 120, yoyo: true });
        }
        this.time.delayedCall(950, this.cheer <= 0 ? () => this.lose() : next);
      };
      this.onPress = (good) => end(good, !good);
      this.time.delayedCall(wait + open + 30, () => end(false));
    };
    this.time.delayedCall(1250, next);
  }
  private unboard(plank: Phaser.GameObjects.Rectangle) {
    this.clearUi();
    this.phase = 'busy';
    this.onPress = undefined;
    this.tpillow.setVisible(false);
    this.teddy.setAngle(0);
    const hx = this.us.x + this.kidHome.x;
    const hy = SEA_Y + this.kidHome.y;
    this.kid.setFlipX(true);
    this.tweens.add({ targets: this.kid, x: hx, duration: 650, ease: 'Sine.inOut' });
    this.tweens.add({
      targets: this.kid,
      y: this.kid.y - 90,
      duration: 325,
      yoyo: true,
      ease: 'Sine.out',
      onComplete: () => {
        this.kid.setFlipX(false).setPosition(this.kidHome.x, this.kidHome.y);
        this.us.addAt(this.kid, 1);
        this.pillow.setVisible(false);
        this.us.add(this.pillow);
        void hy;
        this.tweens.add({ targets: plank, scaleX: 0, duration: 220, onComplete: () => plank.destroy() });
        if (this.hp <= 0) this.win();
        else {
          this.soggy = false;
          [this.teddy, this.monkey].forEach((p) => p.clearTint());
          this.time.delayedCall(500, () => this.enemyTurn());
        }
      },
    });
  }

  // ------------------------------------------------------------ the end
  private win() {
    if (this.phase === 'done') return;
    this.phase = 'done';
    this.clearUi();
    const S = Save.sea;
    Audio.sfx('poof');
    this.fluff.emitParticleAt(THEM, SEA_Y - 200, 70);
    this.fluff.emitParticleAt(THEM - 90, SEA_Y - 150, 40);
    [this.teddy, this.monkey].forEach((p) => {
      p.clearTint();
      this.tweens.add({ targets: p, scale: 0, angle: 200, duration: 320 });
    });
    this.banner('Victory!', '#f6d84a', 900);
    this.time.delayedCall(1300, () => {
      [this.teddy, this.monkey].forEach((p, i) => this.tweens.add({ targets: p, scale: 0.44, angle: 0, duration: 380, delay: i * 160, ease: 'Back.out' }));
      Audio.sfx('giggle');
    });
    this.time.delayedCall(2100, () => this.talk(this.teddy, S.crew ? 'Well fought. Until next time!' : 'You fight well, captains. We sail with you now!', 60000));
    this.time.delayedCall(2500, () => {
      const prize = 10 + this.level * 2;
      this.keep(paper(this, 640, 250).setPosition(640, 330), 40);
      this.keep(this.add.text(640, 256, 'Victory! The sea is yours!', { fontFamily: KID_FONT, fontSize: '46px', color: '#4a3a6a' }).setOrigin(0.5), 41);
      this.keep(this.add.image(560, 322, 'g_coin').setDisplaySize(56, 56), 41);
      this.keep(this.add.text(600, 322, `+${prize} gold`, { fontFamily: KID_FONT, fontSize: '38px', color: '#a07a52' }).setOrigin(0, 0.5), 41);
      this.pill(640, 400, S.crew ? 'Hooray!' : 'Welcome aboard!', () => {
        S.gold += prize;
        S.crew++;
        S.wins++;
        Save.saveSea();
        if (Save.sticker('pirate')) this.game.events.emit('toast', { icon: 'stk_pirate', text: 'Sea Captain', sub: 'New sticker!' });
        this.leave(true);
      }, 0xf6e08a);
      Audio.sfx('cheer');
    });
  }
  /** beaten: the pirates take a few coins and the ship limps back to port */
  private lose() {
    if (this.phase === 'done') return;
    this.phase = 'done';
    this.clearUi();
    this.onPress = undefined;
    const S = Save.sea;
    const toll = Math.min(S.gold, 5 + this.level);
    S.gold -= toll;
    S.x = 0;
    Save.saveSea();
    Audio.sfx('splash');
    this.drops.emitParticleAt(US, SEA_Y - 60, 40);
    this.tweens.killTweensOf(this.us);
    this.tweens.add({ targets: this.us, angle: -9, y: SEA_Y + 34, duration: 900, ease: 'Sine.inOut' });
    this.banner('Swamped!', '#bfe0f6', 1200);
    this.time.delayedCall(900, () => this.talk(this.teddy, toll ? 'Ha har! Your gold is ours!' : 'Ha har! Come back when you are tougher!', 60000));
    this.time.delayedCall(1900, () => {
      this.keep(paper(this, 660, 250).setPosition(640, 330), 40);
      this.keep(this.add.text(640, 256, 'The pirates won this time', { fontFamily: KID_FONT, fontSize: '44px', color: '#4a3a6a' }).setOrigin(0.5), 41);
      this.keep(this.add.text(640, 320, toll ? `They took ${toll} gold. Patch up at the port and get them back!` : 'Patch up at the port and get them back!', { fontFamily: KID_FONT, fontSize: '28px', color: '#a07a52', align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5), 41);
      this.pill(640, 404, 'Back to port', () => this.leave(false, true), 0xf6e08a);
    });
  }
  private leave(won: boolean, lost = false) {
    if (this.phase === 'intro') return;
    this.clearUi();
    this.cameras.main.fadeOut(350, 30, 90, 130);
    this.time.delayedCall(380, () => this.scene.start('Sea', { from: 'battle', won, lost }));
  }

  update() {
    const now = this.time.now;
    const press = (this.tap || controls.action()) && now > this.armAt;
    this.tap = false;
    if (this.phase === 'menu' || this.phase === 'done') this.nav.update();
    else if (this.phase === 'aim') {
      const W = 560;
      const speed = (520 + this.level * 60) * (this.game.loop.delta / 1000);
      this.mark.x += this.markDir * speed;
      if (this.mark.x > 640 + W / 2 || this.mark.x < 640 - W / 2) {
        this.mark.x = Phaser.Math.Clamp(this.mark.x, 640 - W / 2, 640 + W / 2);
        this.markDir *= -1;
        this.sweeps++;
      }
      // after a few passes it fires by itself, so nobody gets stuck
      if (press || this.sweeps >= 6) this.shoot();
    } else if ((this.phase === 'block' || this.phase === 'scuffle') && press && this.onPress) this.onPress(now >= this.winFrom && now <= this.winTo);
  }
}
