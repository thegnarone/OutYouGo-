// Pirate world, part one: the open sea, seen from above. The sandbox has become a ship.
// Steer with the stick (or hold a finger on the water), read the wind, bump islands to load
// coconuts and shells, sell them at the port for gold, and watch out for the patchwork ship:
// its stuffed-animal crew loves a pillow fight (SeaBattle.ts).
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, MenuNav, pillButton, KID_FONT, ensureCrayon, paper, bubble, boil } from '../ui/widgets';

const WW = 4200;
const WH = 3000;
const CELL = 300;
const COLS = WW / CELL;
const ROWS = WH / CELL;
const HOLD = 12;
const PRICE = { coconut: 2, shell: 3, cookie: 3, sail: 15, cannon: 25 };

type IsleKind = 'port' | 'palm' | 'shell' | 'rock';
interface Isle {
  kind: IsleKind;
  x: number;
  y: number;
  r: number;
  flip?: boolean;
  s?: number;
  ready: number;
  badge?: Phaser.GameObjects.Image;
  seen?: boolean;
}
const ISLES: Omit<Isle, 'ready'>[] = [
  { kind: 'port', x: 2100, y: 1500, r: 200 },
  { kind: 'palm', x: 1150, y: 880, r: 140 },
  { kind: 'palm', x: 3320, y: 2380, r: 140, flip: true },
  { kind: 'shell', x: 3180, y: 700, r: 120 },
  { kind: 'shell', x: 900, y: 2280, r: 120, flip: true },
  { kind: 'rock', x: 1650, y: 2420, r: 70 },
  { kind: 'rock', x: 2700, y: 1000, r: 70, flip: true },
  { kind: 'rock', x: 560, y: 1520, r: 70 },
  { kind: 'rock', x: 3740, y: 1480, r: 70, flip: true },
  { kind: 'rock', x: 2180, y: 420, r: 70 },
  { kind: 'rock', x: 2420, y: 2680, r: 70, flip: true },
];
const TEX: Record<IsleKind, string> = { port: 'isl_port', palm: 'isl_palm', shell: 'isl_shell', rock: 'isl_rock' };
const BOTTLES: { x: number; y: number; note: string; gold: number }[] = [
  { x: 1500, y: 1350, note: 'It says: "Coconuts grow where the palm trees are."', gold: 2 },
  { x: 2650, y: 1900, note: 'It says: "Beware the patchwork ship. It hunts in the east."', gold: 3 },
  { x: 700, y: 700, note: 'A drawing of a happy whale. And three gold coins!', gold: 3 },
  { x: 3700, y: 900, note: 'It says: "Sail with the wind at your back to go fast."', gold: 4 },
  { x: 1900, y: 2750, note: 'It says: "Soak a pirate crew, then board them."', gold: 4 },
  { x: 3850, y: 2700, note: 'A treasure! Somebody stuffed it full of gold.', gold: 8 },
];
/** where the patchwork ship patrols */
const PAT = { x: 2950, y: 1780, rx: 520, ry: 300 };

export class Sea extends Phaser.Scene {
  private ship!: Phaser.GameObjects.Image;
  private shade!: Phaser.GameObjects.Ellipse;
  private sea!: Phaser.GameObjects.TileSprite;
  private sea2!: Phaser.GameObjects.TileSprite;
  private h = -0.4;
  private v = 0;
  private wind = 0.6;
  private windTo = 0.6;
  private windAt = 0;
  private isles: Isle[] = [];
  private fog: (Phaser.GameObjects.Image | null)[] = [];
  private open: boolean[] = [];
  private bottles: (Phaser.GameObjects.Image | null)[] = [];
  private pirate!: Phaser.GameObjects.Image;
  private pirateT = 0;
  private pirateBack = 0;
  private grace = 0;
  private steer?: Phaser.Input.Pointer;
  private docked = false;
  private awayFromPort = true;
  private ui: Phaser.GameObjects.GameObject[] = [];
  private nav!: MenuNav;
  private counts!: Record<'gold' | 'coconut' | 'shell' | 'cookie', Phaser.GameObjects.Text>;
  private rose!: Phaser.GameObjects.Container;
  private needle!: Phaser.GameObjects.Graphics;
  private map!: Phaser.GameObjects.Graphics;
  private mapAt = 0;
  private wake!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fireAt = 0;
  private streakAt = 0;
  private leaving = false;
  private fullSaid = 0;
  private hunted = false;
  private windWord!: Phaser.GameObjects.Text;

  constructor() {
    super('Sea');
  }

  create(data: { from?: string; won?: boolean; lost?: boolean }) {
    const S = Save.sea;
    const T = this.textures;
    this.ui = [];
    this.docked = false;
    this.leaving = false;
    this.steer = undefined;
    this.v = 0;
    this.game.registry.set('modal', true);
    Save.setFlag('been_Sea');
    Audio.setMood('pirate');
    ensureCrayon(this);
    this.makeTextures();
    this.cameras.main.fadeIn(500, 30, 90, 130);
    this.cameras.main.setBounds(0, 0, WW, WH);

    // ---- water: the painting mirrored into a seamless sheet, two layers drifting apart
    this.sea = this.add.tileSprite(640, 360, 1280, 720, 'sea_m').setScrollFactor(0).setDepth(-10).setTileScale(1.5);
    this.sea2 = this.add.tileSprite(640, 360, 1280, 720, 'sea_m').setScrollFactor(0).setDepth(-9).setAlpha(0.3).setTileScale(2.3).setBlendMode(Phaser.BlendModes.SCREEN);

    // ---- islands
    this.isles = ISLES.map((d) => ({ ...d, ready: 0 }));
    for (const i of this.isles) {
      if (!T.exists(TEX[i.kind])) {
        this.add.circle(i.x, i.y, i.r, i.kind === 'rock' ? 0x8a8a8a : 0xe8d39a).setDepth(2);
      } else {
        const ring = this.add.image(i.x, i.y, 'sea_glow').setDepth(1).setAlpha(0.5).setDisplaySize(i.r * 3.4, i.r * 3.0);
        this.tweens.add({ targets: ring, alpha: 0.28, scale: ring.scale * 1.06, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.add.image(i.x, i.y, TEX[i.kind]).setDepth(2).setFlipX(!!i.flip);
      }
      if (i.kind === 'palm' || i.kind === 'shell') {
        i.badge = this.add.image(i.x, i.y - i.r - 6, i.kind === 'palm' ? 'g_coconut' : 'g_shell').setDepth(6).setDisplaySize(54, 54);
        this.tweens.add({ targets: i.badge, y: i.badge.y - 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      if (i.kind === 'port') label(this, i.x, i.y + 232, 'Peanut Port', 30, '#fffaf0', { fontFamily: KID_FONT, stroke: '#1c4a66', strokeThickness: 6 }).setDepth(6);
    }

    // ---- message bottles
    this.bottles = BOTTLES.map((b, n) => {
      if (S.bottles.includes(n)) return null;
      const img = this.add.image(b.x, b.y, T.exists('bottle') ? 'bottle' : 'ui_star').setDepth(3).setDisplaySize(64, 44);
      this.tweens.add({ targets: img, angle: { from: -14, to: 14 }, y: b.y + 8, duration: 1300 + n * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return img;
    });

    // ---- the patchwork ship
    this.pirateT = Math.random() * 6.28;
    this.pirate = this.add.image(PAT.x, PAT.y, T.exists('pirate_top') ? 'pirate_top' : 'ui_star').setDepth(8);
    this.pirateBack = data?.won ? this.time.now + 45000 : 0;
    this.pirate.setVisible(!data?.won);
    this.grace = this.time.now + (data?.from === 'battle' ? 7000 : 0);

    // ---- our ship
    const back = data?.from === 'battle' && S.x > 0 && !data?.lost;
    const sx = back ? S.x : 1760;
    const sy = back ? S.y : 1840;
    this.shade = this.add.ellipse(sx, sy + 10, 150, 70, 0x0a2a44, 0.3).setDepth(8);
    this.wake = this.add.particles(0, 0, 'p_dust', { lifespan: 1300, scale: { start: 0.5, end: 1.5 }, alpha: { start: 0.55, end: 0 }, speed: { min: 4, max: 22 }, emitting: false }).setDepth(7);
    this.drops = this.add.particles(0, 0, 'p_drop', { lifespan: 520, speed: { min: 70, max: 190 }, angle: { min: 200, max: 340 }, gravityY: 520, scale: { start: 1.3, end: 0.4 }, emitting: false }).setDepth(12);
    this.ship = this.add.image(sx, sy, T.exists('ship_top') ? 'ship_top' : 'ui_btn').setDepth(10);
    this.ship.setScale(S.sail ? 1.4 : 1.25);
    this.h = -0.5;
    this.cameras.main.startFollow(this.ship, false, 0.09, 0.09);
    this.cameras.main.centerOn(sx, sy);

    // ---- fog that the ship pushes back, kept between visits
    this.open = [];
    this.fog = [];
    for (let n = 0; n < COLS * ROWS; n++) {
      this.open[n] = S.fog[n] === '1';
      if (this.open[n]) {
        this.fog[n] = null;
        continue;
      }
      const cx = (n % COLS) * CELL + CELL / 2;
      const cy = Math.floor(n / COLS) * CELL + CELL / 2;
      const f = this.add.image(cx + Phaser.Math.Between(-30, 30), cy + Phaser.Math.Between(-30, 30), 'fog_puff').setDepth(40).setScale(2.5 + Math.random() * 0.5).setAngle(Math.random() * 360);
      this.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(-26, 26), y: f.y + Phaser.Math.Between(-18, 18), duration: 5000 + Math.random() * 4000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.fog[n] = f;
    }
    this.clearFog(true);

    // ---- wind
    this.wind = this.windTo = Math.random() * 6.28;
    this.windAt = this.time.now + 26000;

    this.nav = new MenuNav(this, 95);
    (this.nav as any).ring.setScrollFactor(0);
    this.hud();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!over.length && !this.docked) this.steer = p;
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.steer === p) this.steer = undefined;
    });

    if (data?.from === 'battle') {
      if (data.lost) this.time.delayedCall(700, () => this.say('Towed back to port. Load up, buy biscuits and try again!', 3600));
      if (data.won) this.time.delayedCall(700, () => this.say(S.crew > 1 ? 'The crew is getting big!' : 'Captain Teddy joined the crew!'));
    } else {
      const t = this.add.text(640, 250, 'The Open Sea', { fontFamily: KID_FONT, fontSize: '72px', color: '#fffaf0', stroke: '#1c4a66', strokeThickness: 10 }).setOrigin(0.5).setDepth(90).setScrollFactor(0).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, y: 230, duration: 600, hold: 1900, yoyo: true, onComplete: () => t.destroy() });
      this.time.delayedCall(3300, () => this.say(controls.touchSeen ? 'Hold a finger on the water to sail there.' : 'Steer with the arrows or the stick.', 4200));
      if (!Save.flag('sea_tip')) {
        this.time.delayedCall(8200, () => this.say('Bump into an island to load up!', 3800));
        Save.setFlag('sea_tip');
      }
    }
    this.events.once('shutdown', () => this.input.removeAllListeners());
  }

  private makeTextures() {
    const T = this.textures;
    if (!T.exists('sea_m')) {
      const t = T.createCanvas('sea_m', 1024, 1024)!;
      const c = t.getContext();
      if (T.exists('sea_tile')) {
        const img = T.get('sea_tile').getSourceImage() as HTMLImageElement;
        for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.drawImage(img, fx * 512, fy * 512, 512, 512);
      } else {
        c.fillStyle = '#2a7fa6';
        c.fillRect(0, 0, 1024, 1024);
      }
      t.refresh();
    }
    const glow = (key: string, size: number, stops: [number, string][]) => {
      if (T.exists(key)) return;
      const t = T.createCanvas(key, size, size)!;
      const c = t.getContext();
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([p, col]) => g.addColorStop(p, col));
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
      t.refresh();
    };
    glow('fog_puff', 256, [[0, 'rgba(244,248,250,1)'], [0.45, 'rgba(236,243,247,0.96)'], [0.75, 'rgba(226,236,243,0.55)'], [1, 'rgba(220,232,240,0)']]);
    glow('sea_glow', 256, [[0, 'rgba(120,230,225,0.9)'], [0.6, 'rgba(110,220,225,0.55)'], [1, 'rgba(110,220,225,0)']]);
    if (!T.exists('rubber_ball')) {
      const t = T.createCanvas('rubber_ball', 28, 28)!;
      const c = t.getContext();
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
      t.refresh();
    }
    if (!T.exists('wind_streak')) {
      const t = T.createCanvas('wind_streak', 90, 6)!;
      const c = t.getContext();
      const g = c.createLinearGradient(0, 0, 90, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 1, 90, 4);
      t.refresh();
    }
  }

  // ------------------------------------------------------------ HUD
  private fixed<T extends Phaser.GameObjects.GameObject>(o: T, depth = 60) {
    (o as any).setScrollFactor(0).setDepth(depth);
    return o;
  }
  private hud() {
    const S = Save.sea;
    // the hold: gold and cargo on a strip of paper
    this.fixed(paper(this, 470, 76).setPosition(262, 168));
    const slot = (x: number, key: string, size: number) => {
      const i = this.fixed(this.add.image(x, 168, this.textures.exists(key) ? key : 'ui_star'), 61).setDisplaySize(size, size);
      const t = this.fixed(this.add.text(x + 30, 168, '0', { fontFamily: KID_FONT, fontSize: '36px', color: '#4a3a6a' }).setOrigin(0, 0.5), 61);
      void i;
      return t;
    };
    this.counts = { gold: slot(78, 'g_coin', 52), coconut: slot(196, 'g_coconut', 52), shell: slot(308, 'g_shell', 52), cookie: slot(416, 'g_cookie', 48) };
    this.refresh();

    // wind rose
    const disc = paper(this, 150, 150);
    this.needle = this.add.graphics();
    this.needle.fillStyle(0xc8443a, 1);
    this.needle.fillTriangle(46, 0, -14, -19, -14, 19);
    this.needle.fillStyle(0x4a3a6a, 1);
    this.needle.fillRect(-44, -5, 34, 10);
    this.windWord = this.add.text(0, 96, 'Wind', { fontFamily: KID_FONT, fontSize: '26px', color: '#fffaf0', stroke: '#1c4a66', strokeThickness: 5 }).setOrigin(0.5);
    this.rose = this.fixed(this.add.container(1180, 250, [disc, this.needle, this.windWord]));

    // the crayon map that fills in
    this.fixed(paper(this, 252, 196).setPosition(146, 596));
    this.fixed(this.add.text(146, 478, 'Our map', { fontFamily: KID_FONT, fontSize: '26px', color: '#fffaf0', stroke: '#1c4a66', strokeThickness: 5 }).setOrigin(0.5), 61);
    this.map = this.fixed(this.add.graphics(), 61);

    // buttons
    const btn = (x: number, y: number, key: string, size: number, text: string, cb: () => void) => {
      const b = this.fixed(this.add.image(x, y, key), 62).setDisplaySize(size, size).setInteractive({ useHandCursor: true });
      const t = this.fixed(this.add.text(x, y, text, { fontFamily: KID_FONT, fontSize: size > 120 ? '34px' : '24px', color: '#4a3a6a' }).setOrigin(0.5), 63);
      b.on('pointerdown', () => {
        this.tweens.add({ targets: [b, t], scale: `*=0.9`, duration: 70, yoyo: true });
        cb();
      });
      return b;
    };
    const fire = btn(1160, 600, 'ui_btn_act', 150, 'Fire!', () => this.fire());
    const home = btn(84, 84, 'ui_btn', 96, 'Home', () => this.goHome());
    boil(this, () => [fire, home], 0.5);
    void S;
  }
  private refresh() {
    const S = Save.sea;
    this.counts.gold.setText(`${S.gold}`);
    this.counts.coconut.setText(`${S.coconut}`);
    this.counts.shell.setText(`${S.shell}`);
    this.counts.cookie.setText(`${S.cookie}`);
  }
  private say(text: string, ms = 2800) {
    const b = bubble(this, 640, 470, text, ms);
    (b as any).setScrollFactor?.(0);
    (b as any).setDepth?.(88);
    return b;
  }
  private drawMap() {
    const g = this.map;
    const k = 220 / WW;
    const ox = 146 - 110;
    const oy = 602 - (WH * k) / 2;
    g.clear();
    for (let n = 0; n < COLS * ROWS; n++) {
      if (!this.open[n]) continue;
      g.fillStyle(0x8fd0e6, 1);
      g.fillRect(ox + (n % COLS) * CELL * k, oy + Math.floor(n / COLS) * CELL * k, CELL * k + 0.6, CELL * k + 0.6);
    }
    const cellOpen = (x: number, y: number) => this.open[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)];
    for (const i of this.isles) {
      if (!cellOpen(i.x, i.y)) continue;
      g.fillStyle(i.kind === 'port' ? 0x4aa84a : i.kind === 'rock' ? 0x7a7a86 : 0xf2d27a, 1);
      g.fillCircle(ox + i.x * k, oy + i.y * k, i.kind === 'port' ? 8 : i.kind === 'rock' ? 3 : 5.5);
      if (i.kind === 'port') {
        g.fillStyle(0xc8443a, 1);
        g.fillTriangle(ox + i.x * k, oy + i.y * k - 14, ox + i.x * k + 9, oy + i.y * k - 10, ox + i.x * k, oy + i.y * k - 6);
      }
    }
    if (this.pirate.visible && cellOpen(this.pirate.x, this.pirate.y)) {
      const px = ox + this.pirate.x * k;
      const py = oy + this.pirate.y * k;
      g.lineStyle(3, 0x8a3aa8, 1);
      g.lineBetween(px - 5, py - 5, px + 5, py + 5);
      g.lineBetween(px - 5, py + 5, px + 5, py - 5);
    }
    g.fillStyle(0xc8443a, 1);
    g.fillCircle(ox + this.ship.x * k, oy + this.ship.y * k, 4.5);
    g.lineStyle(2, 0xfffaf0, 1);
    g.strokeCircle(ox + this.ship.x * k, oy + this.ship.y * k, 4.5);
  }

  // ------------------------------------------------------------ sailing
  private clearFog(instant = false) {
    const R = 760;
    let changed = false;
    const c0 = Math.max(0, Math.floor((this.ship.x - R) / CELL));
    const c1 = Math.min(COLS - 1, Math.floor((this.ship.x + R) / CELL));
    const r0 = Math.max(0, Math.floor((this.ship.y - R) / CELL));
    const r1 = Math.min(ROWS - 1, Math.floor((this.ship.y + R) / CELL));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const n = r * COLS + c;
        if (this.open[n]) continue;
        if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, c * CELL + CELL / 2, r * CELL + CELL / 2) > R) continue;
        this.open[n] = true;
        changed = true;
        const f = this.fog[n];
        this.fog[n] = null;
        if (f) {
          this.tweens.killTweensOf(f);
          if (instant) f.destroy();
          else this.tweens.add({ targets: f, alpha: 0, scale: f.scale * 1.25, duration: 900, onComplete: () => f.destroy() });
        }
      }
    if (changed) {
      Save.sea.fog = this.open.map((o) => (o ? '1' : '0')).join('');
      Save.saveSea();
    }
  }

  private fire() {
    const now = this.time.now;
    if (this.docked || this.leaving || now < this.fireAt) return;
    this.fireAt = now + 650;
    Audio.sfx('bounce');
    const big = Save.sea.cannon ? 1.35 : 1;
    const bx = this.ship.x + Math.cos(this.h) * 70;
    const by = this.ship.y + Math.sin(this.h) * 70;
    const range = 430 * big;
    const ball = this.add.image(bx, by, 'rubber_ball').setDepth(13).setScale(big);
    this.tweens.add({ targets: ball, scale: big * 1.7, duration: 330, yoyo: true, ease: 'Sine.out' });
    this.tweens.add({
      targets: ball,
      x: bx + Math.cos(this.h) * range,
      y: by + Math.sin(this.h) * range,
      duration: 660,
      onUpdate: () => {
        if (ball.active && this.pirate.visible && !this.leaving && Phaser.Math.Distance.Between(ball.x, ball.y, this.pirate.x, this.pirate.y) < 80) {
          ball.destroy();
          Audio.sfx('bonk');
          this.battle(true);
        }
      },
      onComplete: () => {
        if (!ball.active) return;
        this.drops.emitParticleAt(ball.x, ball.y, 12);
        Audio.sfx('splash');
        ball.destroy();
      },
    });
  }

  private battle(first: boolean) {
    if (this.leaving) return;
    this.leaving = true;
    const S = Save.sea;
    S.x = this.ship.x;
    S.y = this.ship.y;
    Save.saveSea();
    this.say(first ? 'Direct hit! They are turning to fight!' : 'Pirates! Battle stations!', 1500);
    Audio.sfx('whistle');
    this.cameras.main.shake(260, 0.006);
    this.time.delayedCall(1300, () => this.cameras.main.fadeOut(350, 30, 90, 130));
    this.time.delayedCall(1700, () => this.scene.start('SeaBattle', { first }));
  }

  private goHome() {
    if (this.leaving) return;
    this.leaving = true;
    this.say('Heading home!', 1200);
    this.cameras.main.fadeOut(500, 246, 236, 217);
    this.time.delayedCall(560, () => {
      this.game.registry.set('modal', false);
      this.scene.start('Yard', { from: 'sea' });
    });
  }

  private land(i: Isle) {
    const S = Save.sea;
    const now = this.time.now;
    if (i.kind === 'port') {
      if (this.awayFromPort) this.openPort();
      return;
    }
    if (i.kind === 'rock' || now < i.ready) return;
    const room = HOLD - S.coconut - S.shell;
    if (room <= 0) {
      if (now > this.fullSaid) {
        this.fullSaid = now + 6000;
        this.say('The hold is full! Sell it at Peanut Port.');
      }
      return;
    }
    const n = Math.min(3, room);
    const what = i.kind === 'palm' ? 'coconut' : 'shell';
    i.ready = now + 30000;
    i.badge?.setVisible(false);
    this.time.delayedCall(30000, () => i.badge?.setVisible(true));
    for (let j = 0; j < n; j++) {
      const g = this.add.image(i.x + Phaser.Math.Between(-50, 50), i.y + Phaser.Math.Between(-40, 40), `g_${what}`).setDepth(14).setDisplaySize(50, 50);
      this.tweens.add({
        targets: g,
        x: () => this.ship.x,
        y: () => this.ship.y,
        duration: 520,
        delay: j * 170,
        ease: 'Quad.in',
        onComplete: () => {
          g.destroy();
          Audio.sfx('pickup');
          S[what]++;
          Save.saveSea();
          this.refresh();
        },
      });
    }
    this.say(i.kind === 'palm' ? 'Coconuts ahoy!' : 'Look at all the shells!', 1600);
  }

  // ------------------------------------------------------------ the port
  private keep<T extends Phaser.GameObjects.GameObject>(o: T, depth = 91) {
    this.ui.push(o);
    (o as any).setScrollFactor?.(0);
    (o as any).setDepth?.(depth);
    return o;
  }
  private clearUi() {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.nav.clear();
  }
  private openPort(word = 'Welcome, captains! What have you got?') {
    const S = Save.sea;
    this.docked = true;
    this.awayFromPort = false;
    this.v = 0;
    this.steer = undefined;
    this.clearUi();
    Audio.sfx('select');
    Audio.setMood('port');
    if (this.textures.exists('port_bg')) this.keep(this.add.image(640, 360, 'port_bg').setDisplaySize(1280, 720), 90);
    else this.keep(this.add.rectangle(640, 360, 1280, 720, 0x7fc6d8), 90);
    this.keep(paper(this, 600, 560).setPosition(330, 372));
    this.keep(this.add.text(330, 128, 'Peanut Port', { fontFamily: KID_FONT, fontSize: '50px', color: '#4a3a6a' }).setOrigin(0.5), 92);
    this.keep(this.add.image(250, 186, 'g_coin').setDisplaySize(44, 44), 92);
    this.keep(this.add.text(280, 186, `${S.gold} gold`, { fontFamily: KID_FONT, fontSize: '34px', color: '#a07a52' }).setOrigin(0, 0.5), 92);
    const row = (y: number, icon: string, text: string, sub: string, on: boolean, cb: () => void) => {
      const ic = this.keep(this.add.image(96, y, this.textures.exists(icon) ? icon : 'ui_star'), 92);
      ic.setScale(Math.min(60 / ic.width, 60 / ic.height));
      const o = pillButton(this, this.nav, 300, y, text, () => (on ? cb() : Audio.sfx('nope')), on ? 0xffffff : 0xb8b0a8, 0.74);
      this.nav.items[this.nav.items.length - 1].zone.setScrollFactor(0).setDepth(94);
      o.forEach((q) => this.keep(q as Phaser.GameObjects.GameObject, 93));
      this.keep(this.add.text(450, y, sub, { fontFamily: KID_FONT, fontSize: '25px', color: on ? '#3a8a4a' : '#a09488' }).setOrigin(0, 0.5), 92);
    };
    const sell = (what: 'coconut' | 'shell') => {
      const n = S[what];
      S.gold += n * PRICE[what];
      S[what] = 0;
      Save.saveSea();
      Audio.sfx('star');
      this.refresh();
      this.openPort(n > 2 ? 'Lovely! Here is your gold.' : 'Thank you kindly!');
    };
    const buy = (what: 'cookie' | 'sail' | 'cannon', word2: string) => {
      S.gold -= PRICE[what];
      if (what === 'cookie') S.cookie++;
      else S[what] = 1;
      Save.saveSea();
      Audio.sfx('cheer');
      if (what === 'sail') this.ship.setScale(1.4);
      this.refresh();
      this.openPort(word2);
    };
    row(252, 'g_coconut', `Sell ${S.coconut} coconuts`, S.coconut ? `+${S.coconut * PRICE.coconut} gold` : 'none yet', S.coconut > 0, () => sell('coconut'));
    row(324, 'g_shell', `Sell ${S.shell} shells`, S.shell ? `+${S.shell * PRICE.shell} gold` : 'none yet', S.shell > 0, () => sell('shell'));
    row(396, 'g_cookie', 'Buy a cookie', `${PRICE.cookie} gold`, S.gold >= PRICE.cookie, () => buy('cookie', 'Ship biscuits. They patch you up in a fight.'));
    if (S.sail) row(468, 'upg_sail', 'Big sail', 'got it!', false, () => undefined);
    else row(468, 'upg_sail', 'Big sail', `${PRICE.sail} gold`, S.gold >= PRICE.sail, () => buy('sail', 'Now you will fly along!'));
    if (S.cannon) row(540, 'upg_cannon', 'Ball cannon', 'got it!', false, () => undefined);
    else row(540, 'upg_cannon', 'Ball cannon', `${PRICE.cannon} gold`, S.gold >= PRICE.cannon, () => buy('cannon', 'Three rubber balls at once. Boing!'));
    const out = pillButton(this, this.nav, 330, 618, 'Set sail!', () => this.closePort(), 0xf6e08a, 0.74);
    this.nav.items[this.nav.items.length - 1].zone.setScrollFactor(0).setDepth(94);
    out.forEach((q) => this.keep(q as Phaser.GameObjects.GameObject, 93));
    this.nav.onBack = () => this.closePort();
    this.nav.focus(this.nav.items.findIndex((it, n) => n === this.nav.items.length - 1 || it.w > 0));
    // the shopkeeper talks
    const b = bubble(this, 930, 150, word, 60000, undefined, 0, false);
    this.keep(b as unknown as Phaser.GameObjects.GameObject, 93);
  }
  private closePort() {
    this.clearUi();
    this.docked = false;
    Audio.setMood('pirate');
    Audio.sfx('flip');
  }

  // ------------------------------------------------------------ every frame
  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.033, deltaMs / 1000);
    const now = this.time.now;
    const cam = this.cameras.main;
    // water drifts with the wind a little
    this.sea.tilePositionX = cam.scrollX / 1.5 + now * 0.006;
    this.sea.tilePositionY = cam.scrollY / 1.5 + now * 0.004;
    this.sea2.tilePositionX = cam.scrollX / 2.3 - now * 0.011;
    this.sea2.tilePositionY = cam.scrollY / 2.3 + 300 + now * 0.007;
    if (this.docked) {
      this.nav.update();
      return;
    }
    if (this.leaving) return;
    const S = Save.sea;

    // ---- wind turns now and then
    if (now > this.windAt) {
      this.windAt = now + 24000 + Math.random() * 14000;
      this.windTo = this.wind + (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 1.2);
      this.say('The wind is turning!', 1600);
    }
    this.wind += (this.windTo - this.wind) * Math.min(1, dt * 0.5);
    this.needle.setRotation(this.wind);
    if (now > this.streakAt) {
      this.streakAt = now + 260;
      const s = this.add.image(cam.scrollX + Math.random() * 1280, cam.scrollY + Math.random() * 720, 'wind_streak').setDepth(30).setRotation(this.wind).setAlpha(0);
      this.tweens.add({ targets: s, x: s.x + Math.cos(this.wind) * 230, y: s.y + Math.sin(this.wind) * 230, alpha: { from: 0, to: 0.5 }, duration: 620, yoyo: false, onComplete: () => this.tweens.add({ targets: s, alpha: 0, x: s.x + Math.cos(this.wind) * 80, y: s.y + Math.sin(this.wind) * 80, duration: 260, onComplete: () => s.destroy() }) });
    }

    // ---- steering: stick or keys, or a finger held on the water
    const a = controls.p1;
    let ix = a.x;
    let iy = a.y;
    if (Math.abs(ix) < 0.2 && Math.abs(iy) < 0.2) {
      ix = (a.right ? 1 : 0) - (a.left ? 1 : 0);
      iy = (a.down ? 1 : 0) - (a.up ? 1 : 0);
    }
    if (!ix && !iy && this.steer?.isDown) {
      const wx = this.steer.x + cam.scrollX - this.ship.x;
      const wy = this.steer.y + cam.scrollY - this.ship.y;
      if (Math.hypot(wx, wy) > 46) {
        ix = wx;
        iy = wy;
      }
    }
    const sailing = Math.hypot(ix, iy) > 0.2;
    const push = 0.9 + 0.35 * Math.cos(this.h - this.wind);
    if (sailing) {
      const want = Math.atan2(iy, ix);
      this.h = Phaser.Math.Angle.RotateTo(this.h, want, dt * 2.6);
    }
    const top = sailing ? 190 * (S.sail ? 1.3 : 1) * push : 0;
    this.v += (top - this.v) * Math.min(1, dt * (sailing ? 1.6 : 1.1));
    let nx = this.ship.x + Math.cos(this.h) * this.v * dt;
    let ny = this.ship.y + Math.sin(this.h) * this.v * dt;
    nx = Phaser.Math.Clamp(nx, 90, WW - 90);
    ny = Phaser.Math.Clamp(ny, 90, WH - 90);

    // ---- islands: bump to land, and slide around them
    for (const i of this.isles) {
      const d = Phaser.Math.Distance.Between(nx, ny, i.x, i.y);
      const edge = i.r + 46;
      if (i.kind === 'port' && d > edge + 150) this.awayFromPort = true;
      if (d < edge) {
        const k = edge / Math.max(1, d);
        nx = i.x + (nx - i.x) * k;
        ny = i.y + (ny - i.y) * k;
        this.v *= 0.96;
        this.land(i);
      }
    }
    this.ship.setPosition(nx, ny).setRotation(this.h + Math.sin(now / 420) * 0.04);
    this.shade.setPosition(nx + 6, ny + 12).setRotation(this.h);
    if (this.v > 40 && Math.random() < 0.5) this.wake.emitParticleAt(nx - Math.cos(this.h) * 70 + Phaser.Math.Between(-8, 8), ny - Math.sin(this.h) * 70 + Phaser.Math.Between(-8, 8), 1);
    this.windWord.setText(!sailing ? 'Wind' : push > 1.1 ? 'Whoosh!' : push < 0.72 ? 'Slow...' : 'Wind');

    // ---- cannon: either captain can fire
    if (a.interactPressed || a.jumpPressed || controls.p2.interactPressed || controls.p2.jumpPressed) this.fire();
    if (a.back) this.goHome();

    // ---- bottles
    this.bottles.forEach((b, n) => {
      if (!b || Phaser.Math.Distance.Between(nx, ny, b.x, b.y) > 80) return;
      this.bottles[n] = null;
      this.tweens.killTweensOf(b);
      this.tweens.add({ targets: b, x: nx, y: ny, scale: 0, duration: 300, onComplete: () => b.destroy() });
      S.bottles.push(n);
      S.gold += BOTTLES[n].gold;
      Save.saveSea();
      Audio.sfx('star');
      this.refresh();
      this.say(`A message in a bottle! ${BOTTLES[n].note}`, 4200);
    });

    // ---- the patchwork ship sails its rounds
    if (!this.pirate.visible && this.pirateBack && now > this.pirateBack) {
      this.pirateBack = 0;
      this.pirate.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: this.pirate, alpha: 1, duration: 800 });
      this.say('Sails on the horizon. Pirates!', 2200);
    }
    if (this.pirate.visible) {
      // it patrols until it spots you, then gives chase; outrun it with the wind or turn and fight
      const seen = now > this.grace && Phaser.Math.Distance.Between(nx, ny, this.pirate.x, this.pirate.y) < 620 && Phaser.Math.Distance.Between(nx, ny, PAT.x, PAT.y) < 1500;
      if (seen && !this.hunted) {
        this.say('The patchwork ship has spotted us!', 2000);
        Audio.sfx('whistle');
      }
      this.hunted = seen;
      let px: number;
      let py: number;
      if (seen) {
        const a2 = Math.atan2(ny - this.pirate.y, nx - this.pirate.x);
        px = this.pirate.x + Math.cos(a2) * 150 * dt;
        py = this.pirate.y + Math.sin(a2) * 150 * dt;
      } else {
        this.pirateT += dt * 0.085;
        const tx = PAT.x + Math.cos(this.pirateT) * PAT.rx;
        const ty = PAT.y + Math.sin(this.pirateT) * PAT.ry;
        const a2 = Math.atan2(ty - this.pirate.y, tx - this.pirate.x);
        const d2 = Math.min(Phaser.Math.Distance.Between(tx, ty, this.pirate.x, this.pirate.y), 130 * dt);
        px = this.pirate.x + Math.cos(a2) * d2;
        py = this.pirate.y + Math.sin(a2) * d2;
      }
      for (const i of this.isles) {
        const d = Phaser.Math.Distance.Between(px, py, i.x, i.y);
        if (d < i.r + 60) {
          px = i.x + ((px - i.x) * (i.r + 60)) / Math.max(1, d);
          py = i.y + ((py - i.y) * (i.r + 60)) / Math.max(1, d);
        }
      }
      const ph = Math.hypot(py - this.pirate.y, px - this.pirate.x) > 0.01 ? Math.atan2(py - this.pirate.y, px - this.pirate.x) : this.pirate.rotation - Math.PI;
      this.pirate.setPosition(px, py).setRotation(Phaser.Math.Angle.RotateTo(this.pirate.rotation, ph + Math.PI, dt * 2.5));
      if (Math.random() < 0.3) this.wake.emitParticleAt(px - Math.cos(ph) * 70, py - Math.sin(ph) * 70, 1);
      if (now > this.grace && Phaser.Math.Distance.Between(nx, ny, px, py) < 150) this.battle(false);
    }

    this.clearFog();
    if (now > this.mapAt) {
      this.mapAt = now + 300;
      this.drawMap();
    }
  }
}
