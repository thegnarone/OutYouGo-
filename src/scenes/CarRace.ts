// Bedroom mini game: Ramp Race. Pick two toy cars from the collection, send them down the big
// orange track from the top bunk, push at the right moments for speed, and fly off the ramp
// into the block tower. Every car stays where it lands, so the pile-up grows race by race.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { CARS, CAR_STATS, COLLECTIBLE_BY_ID } from '../config/collectibles';
import { label, title, MenuNav, pillButton, tileStrip, KID_FONT } from '../ui/widgets';

const WW = 3500;
const GROUND = 664;
const GRAV = 1500;
const TOWER_X = 3010;
const WALL_X = 3380;
const PTS = [130, 204, 340, 206, 520, 300, 720, 452, 900, 506, 1050, 474, 1210, 522, 1460, 606, 1800, 640, 2140, 642, 2330, 614, 2450, 556];
/** stretches of track where a push counts double (as fractions of its length) */
const PADS: [number, number][] = [[0.2, 0.27], [0.5, 0.57], [0.76, 0.83]];
const BLOCK_COLS = [0xd9463a, 0x3a6fd0, 0xf2c230, 0x4fae4a, 0xe8843a, 0x8a5ac8];

interface Racer {
  id: string;
  lane: number;
  img: Phaser.GameObjects.Image;
  s: number;
  v: number;
  state: 'gate' | 'track' | 'air' | 'slide' | 'rest';
  vx: number;
  vy: number;
  spin: number;
  pushAt: number;
  power: number;
  hit: boolean;
  doneAt: number;
}
interface Block {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  spin: number;
  loose: boolean;
  rest: boolean;
}

export class CarRace extends Phaser.Scene {
  private nav!: MenuNav;
  private path: { x: number; y: number; a: number }[] = [];
  private len = 0;
  private racers: Racer[] = [];
  private pile: Phaser.GameObjects.Image[] = [];
  private blocks: Block[] = [];
  private raced = new Set<string>();
  private picks: string[] = [];
  private phase: 'pick' | 'count' | 'race' | 'after' = 'pick';
  private ui: Phaser.GameObjects.GameObject[] = [];
  private camX = 0;
  private winner = '';
  private humanP2Until = 0;
  private aiAt = 0;
  private btn: Phaser.GameObjects.Container[] = [];
  private smashed = 0;
  private pads!: Phaser.GameObjects.Graphics;

  constructor() {
    super('CarRace');
  }

  create() {
    this.racers = [];
    this.pile = [];
    this.blocks = [];
    this.raced = new Set();
    this.picks = [];
    this.ui = [];
    this.btn = [];
    this.smashed = 0;
    this.camX = 0;
    this.game.registry.set('modal', true);
    Audio.setMood('race');
    this.cameras.main.fadeIn(400, 246, 236, 217);
    this.cameras.main.setBounds(0, 0, WW, 720);
    const T = this.textures;

    // ---- the room
    if (T.exists('race_bg')) {
      // one wide painting drifting slowly behind the track
      this.add.image(0, 720, 'race_bg').setOrigin(0, 1).setScale(1.38).setScrollFactor(0.2, 1).setDepth(-20).setTint(0xe6dccd);
    } else this.add.rectangle(640, 360, 1280, 720, 0xead9bd).setScrollFactor(0).setDepth(-20);
    tileStrip(this, 'house_floor', -200, WW + 200, GROUND - 22, -10);
    this.add.rectangle(WW / 2, GROUND - 22, WW + 400, 5, 0x5a3a1e, 0.35).setDepth(-9);
    if (T.exists('toybin')) this.add.image(WALL_X + 70, GROUND + 6, 'toybin').setOrigin(0.5, 1).setScale(1.5).setDepth(1);
    if (T.exists('playmat')) this.add.image(TOWER_X + 60, GROUND + 22, 'playmat').setScale(1.7, 1.2).setDepth(-8);
    this.makeBlockArt();

    // ---- the track: one smooth line through the points, measured so cars can ride it by distance
    const curve = new Phaser.Curves.Spline(PTS);
    const raw = curve.getSpacedPoints(700);
    this.path = raw.map((p, i) => {
      const q = raw[Math.min(raw.length - 1, i + 1)];
      const o = raw[Math.max(0, i - 1)];
      return { x: p.x, y: p.y, a: Math.atan2(q.y - o.y, q.x - o.x) };
    });
    this.len = curve.getLength();
    const g = this.add.graphics().setDepth(3);
    // legs holding the track up
    for (let i = 60; i < this.path.length - 20; i += 62) {
      const p = this.path[i];
      if (GROUND - p.y < 46) continue;
      g.fillStyle(0x8a6a48, 1).fillRect(p.x - 5, p.y, 10, GROUND - 22 - p.y);
      g.fillStyle(0x6b4f34, 1).fillRect(p.x - 16, GROUND - 30, 32, 8);
    }
    const lane = (dx: number, dy: number, dark: number, mid: number, light: number, depth: number) => {
      const t = this.add.graphics().setDepth(depth);
      const line = (w: number, col: number, oy: number) => {
        t.lineStyle(w, col, 1).beginPath();
        this.path.forEach((p, i) => (i ? t.lineTo(p.x + dx, p.y + dy + oy) : t.moveTo(p.x + dx, p.y + dy + oy)));
        t.strokePath();
      };
      line(15, dark, 3);
      line(11, mid, 0);
      line(3, light, -3);
    };
    lane(12, -18, 0x8f3f12, 0xc9661e, 0xe89a52, 4);
    lane(0, 0, 0xa8480f, 0xf08a2a, 0xffc078, 6);
    this.pads = this.add.graphics().setDepth(6.5);
    // start gate and the ramp's lip
    this.add.rectangle(336, 172, 8, 70, 0x5a4636).setDepth(7.5).setName('gate');
    const end = this.path[this.path.length - 1];
    g.fillStyle(0x8a6a48, 1).fillTriangle(end.x - 150, GROUND - 22, end.x + 14, GROUND - 22, end.x + 14, end.y + 8);

    this.buildTower();
    this.add.text(640, 50, 'Ramp Race', { fontFamily: KID_FONT, fontSize: '56px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 10 }).setOrigin(0.5).setScrollFactor(0).setDepth(60);
    this.nav = new MenuNav(this, 70);
    this.showPicker();
  }

  // ------------------------------------------------------------ art made here
  private makeBlockArt() {
    BLOCK_COLS.forEach((col, i) => {
      const key = `rblock_${i}`;
      if (this.textures.exists(key)) return;
      const t = this.textures.createCanvas(key, 36, 36)!;
      const c = t.getContext();
      const hex = '#' + col.toString(16).padStart(6, '0');
      c.fillStyle = hex;
      c.beginPath();
      c.roundRect(1, 1, 34, 34, 5);
      c.fill();
      const sh = c.createLinearGradient(0, 0, 36, 36);
      sh.addColorStop(0, 'rgba(255,255,255,0.38)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0)');
      sh.addColorStop(1, 'rgba(40,20,10,0.3)');
      c.fillStyle = sh;
      c.fill();
      c.strokeStyle = 'rgba(60,30,20,0.35)';
      c.lineWidth = 1.5;
      c.stroke();
      t.refresh();
    });
  }

  private buildTower() {
    // whatever is still standing from the last race is tidied into the pile first
    this.blocks.filter((b) => !b.loose).forEach((b) => b.img.destroy());
    this.blocks = this.blocks.filter((b) => b.loose);
    while (this.blocks.length > 26) this.blocks.shift()!.img.destroy();
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3 - (r > 3 ? 1 : 0); c++) {
        const x = TOWER_X + (c - 1) * 36 + (r > 3 ? 18 : 0) + (r % 2) * 4;
        const img = this.add.image(x, GROUND - 22 - 18 - r * 36, `rblock_${(r * 3 + c * 2) % 6}`).setDepth(8);
        this.blocks.push({ img, vx: 0, vy: 0, spin: 0, loose: false, rest: false });
      }
    }
  }

  // ------------------------------------------------------------ choosing cars
  private clearUi() {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.nav.clear();
  }

  private showPicker() {
    this.phase = 'pick';
    this.picks = [];
    this.winner = '';
    this.clearUi();
    const found = CARS.filter((c) => Save.has(c.id));
    if (found.filter((c) => !this.raced.has(c.id)).length < 2) this.raced.clear();
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.push(o), o);
    keep(this.add.image(640, 600, 'panel').setScale(1.3, 0.36).setDepth(50));
    const head = keep(label(this, 640, 520, 'Pick two cars to race', 32, '#4a3a6a', { fontFamily: KID_FONT }).setDepth(51));
    const n = found.length;
    const step = Math.min(118, 1040 / n);
    found.forEach((c, i) => {
      const x = 640 - ((n - 1) * step) / 2 + i * step;
      const used = this.raced.has(c.id);
      const img = keep(this.add.image(x, 600, `col_${c.id}`).setDepth(52));
      img.setScale(Math.min(96 / img.width, 70 / img.height)).setAlpha(used ? 0.35 : 1);
      const st = CAR_STATS[c.id];
      keep(label(this, x, 648, st.zip > 1.08 ? 'zippy' : st.weight > 1.25 ? 'heavy' : st.weight < 0.9 ? 'light' : 'steady', 21, '#a07a52').setDepth(52));
      if (used) return;
      const idx = this.nav.add(x, 604, step - 10, 104, () => {
        if (this.picks.includes(c.id) || this.picks.length >= 2) return;
        this.picks.push(c.id);
        Audio.sfx('select');
        this.nav.remove(idx);
        const lane = this.picks.length - 1;
        this.tweens.add({ targets: img, alpha: 0.25, duration: 200 });
        this.placeAtGate(c.id, lane);
        head.setText(lane === 0 ? 'Now pick a car for the other lane' : `${COLLECTIBLE_BY_ID[this.picks[0]].name}  against  ${c.name}!`);
        if (this.picks.length === 2) this.time.delayedCall(900, () => this.countdown());
      });
    });
    this.nav.onBack = () => this.leave();
    const b = pillButton(this, this.nav, 1150, 50, 'Done', () => this.leave(), 0xf6e7b8, 0.6);
    b.forEach((o) => keep(o as Phaser.GameObjects.GameObject) && (o as any).setDepth(61));
    this.nav.focus(0);
  }

  private placeAtGate(id: string, lane: number) {
    const img = this.add.image(0, 0, `col_${id}`).setOrigin(0.5, 0.94).setDepth(lane ? 5 : 7);
    img.setScale(90 / img.width);
    const r: Racer = { id, lane, img, s: 150 - lane * 6, v: 0, state: 'gate', vx: 0, vy: 0, spin: 0, pushAt: 0, power: 0, hit: false, doneAt: 0 };
    this.racers.push(r);
    this.ride(r);
    img.setAlpha(0);
    this.tweens.add({ targets: img, alpha: 1, duration: 250 });
    this.tweens.add({ targets: img, scale: { from: img.scale * 1.5, to: img.scale }, duration: 320, ease: 'Back.out' });
  }

  /** put a car on the track at its distance along it */
  private ride(r: Racer) {
    const f = Phaser.Math.Clamp(r.s / this.len, 0, 1) * (this.path.length - 1);
    const i = Math.floor(f);
    const p = this.path[i];
    const q = this.path[Math.min(this.path.length - 1, i + 1)];
    const k = f - i;
    const dx = r.lane ? 12 : 0;
    const dy = r.lane ? -18 : 0;
    r.img.setPosition(p.x + (q.x - p.x) * k + dx, p.y + (q.y - p.y) * k + dy - 5);
    r.img.setRotation(p.a + (q.a - p.a) * k);
    return p.a;
  }

  // ------------------------------------------------------------ the race
  private countdown() {
    this.phase = 'count';
    this.clearUi();
    this.makeButtons();
    const big = title(this, 640, 300, '', 120).setScrollFactor(0).setDepth(80);
    ['Ready', 'Set', 'GO!'].forEach((w, i) => this.time.delayedCall(i * 650, () => {
      big.setText(w).setScale(0.6).setAlpha(1);
      this.tweens.add({ targets: big, scale: 1, duration: 260, ease: 'Back.out' });
      Audio.sfx(i < 2 ? 'select' : 'launch');
    }));
    this.time.delayedCall(1300, () => {
      this.phase = 'race';
      this.aiAt = this.time.now + 300;
      const gate = this.children.getByName('gate') as Phaser.GameObjects.Rectangle;
      this.tweens.add({ targets: gate, y: 120, duration: 160, yoyo: true, hold: 5000 });
      this.racers.filter((r) => r.state === 'gate').forEach((r) => {
        r.state = 'track';
        r.v = 150;
      });
      this.tweens.add({ targets: big, alpha: 0, duration: 400, delay: 500, onComplete: () => big.destroy() });
    });
  }

  private makeButtons() {
    this.btn.forEach((b) => b.destroy());
    this.btn = this.picks.map((id, lane) => {
      const x = lane ? 1130 : 150;
      const ring = this.add.circle(0, 0, 86, lane ? 0x3a6fd0 : 0xd9463a, 0.92).setStrokeStyle(6, 0xfffaf0, 1);
      const car = this.add.image(0, -14, `col_${id}`);
      car.setScale(104 / car.width);
      const t = label(this, 0, 44, 'PUSH!', 30, '#fffaf0');
      const c = this.add.container(x, 596, [ring, car, t]).setScrollFactor(0).setDepth(75).setSize(190, 190);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => {
        if (lane) this.humanP2Until = this.time.now + 4000;
        this.push(lane);
      });
      return c;
    });
  }

  private onPad(r: Racer) {
    const f = r.s / this.len;
    return PADS.some(([a, b]) => f >= a && f <= b);
  }

  private push(lane: number) {
    const r = this.racers.find((q) => q.lane === lane && q.state === 'track');
    const now = this.time.now;
    const b = this.btn[lane];
    if (b) this.tweens.add({ targets: b, scale: { from: 0.9, to: 1 }, duration: 140 });
    if (!r || this.phase !== 'race' || now - r.pushAt < 260) return;
    r.pushAt = now;
    const st = CAR_STATS[r.id];
    const good = this.onPad(r);
    r.v += ((good ? 250 : 95) * st.zip) / Math.sqrt(st.weight);
    this.puff(r.img.x - 30, r.img.y - 8, good ? 0xfff0a0 : 0xffffff, good ? 9 : 3);
    if (good) {
      Audio.sfx('star');
      const z = label(this, r.img.x, r.img.y - 60, 'Zoom!', 30, '#e8782a').setDepth(40);
      this.tweens.add({ targets: z, y: z.y - 50, alpha: 0, duration: 600, onComplete: () => z.destroy() });
    } else Audio.sfx('jump');
  }

  private puff(x: number, y: number, col: number, n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.add.image(x, y, 'p_spark').setTint(col).setDepth(30).setScale(0.9);
      this.tweens.add({ targets: d, x: x - Phaser.Math.Between(20, 90), y: y + Phaser.Math.Between(-40, 20), alpha: 0, scale: 0.2, duration: Phaser.Math.Between(300, 600), onComplete: () => d.destroy() });
    }
  }

  private smash(r: Racer, speed: number) {
    const st = CAR_STATS[r.id];
    r.hit = true;
    r.power = speed * st.weight;
    const k = Phaser.Math.Clamp(r.power / 900, 0.25, 1.5);
    this.blocks.forEach((b) => {
      if (b.loose && b.rest && Math.abs(b.img.x - r.img.x) > 90) return;
      const hgt = (GROUND - b.img.y) / 220;
      b.loose = true;
      b.rest = false;
      b.vx = (140 + Math.random() * 420) * k * (0.6 + hgt * 0.5);
      b.vy = -(160 + Math.random() * 520) * k;
      b.spin = Phaser.Math.FloatBetween(-9, 9) * k;
    });
    this.cameras.main.shake(180 + k * 220, 0.004 + k * 0.007);
    Audio.sfx('bonk');
    this.time.delayedCall(70, () => Audio.sfx('bounce'));
    this.puff(r.img.x + 40, r.img.y, 0xffe0a0, 14);
    const word = k > 1.05 ? 'KABOOM!' : k > 0.7 ? 'SMASH!' : 'Crash!';
    const t = title(this, r.img.x + 30, r.img.y - 120, word, k > 1.05 ? 84 : 64, '#d9463a').setDepth(45).setAngle(Phaser.Math.Between(-10, 10));
    this.tweens.add({ targets: t, scale: { from: 0.4, to: 1.1 }, duration: 240, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, duration: 500, delay: 700, onComplete: () => t.destroy() });
    this.smashed++;
  }

  private finishHeat() {
    this.phase = 'after';
    this.btn.forEach((b) => b.destroy());
    this.btn = [];
    const [a, b] = this.racers.slice(-2);
    [a, b].forEach((r) => {
      this.raced.add(r.id);
      this.pile.push(r.img);
    });
    const big = a.power >= b.power ? a : b;
    Audio.sfx('cheer');
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.push(o), o);
    keep(this.add.image(640, 250, 'panel').setScale(0.8, 0.5).setScrollFactor(0).setDepth(60));
    keep(title(this, 640, 170, `${COLLECTIBLE_BY_ID[this.winner].name} wins!`, 46).setScrollFactor(0).setDepth(61));
    const wi = keep(this.add.image(640, 236, `col_${this.winner}`).setScrollFactor(0).setDepth(61));
    wi.setScale(130 / wi.width);
    keep(label(this, 640, 292, `Biggest smash: ${COLLECTIBLE_BY_ID[big.id].name}   ·   ${this.pile.length} cars in the pile-up`, 24, '#6b5544').setScrollFactor(0).setDepth(61));
    if (this.pile.length >= 6 && Save.sticker('cars')) this.game.events.emit('toast', { icon: 'stk_cars', text: 'Smash Champ', sub: 'New sticker!' });
    // the buttons live in screen space, so bring the camera home first
    this.time.delayedCall(1700, () => {
      this.cameras.main.pan(640, 360, 700, 'Sine.easeInOut');
      this.time.delayedCall(720, () => {
        this.camX = 0;
        this.clearUi();
        this.buildTower();
        this.showPicker();
      });
    });
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('Bedroom', { from: 'race' });
  }

  update(_t: number, deltaMs: number) {
    this.nav.update();
    const dt = Math.min(0.033, deltaMs / 1000);
    const now = this.time.now;

    // the glowing push zones
    const g = this.pads;
    g.clear();
    if (this.phase === 'race' || this.phase === 'count') {
      const pulse = 0.55 + 0.45 * Math.sin(now / 110);
      PADS.forEach(([a, b]) => {
        for (let f = a; f < b; f += 0.012) {
          const p = this.path[Math.floor(f * (this.path.length - 1))];
          for (const [dx, dy] of [[0, 0], [12, -18]]) {
            g.fillStyle(0xfff36a, 0.5 + 0.5 * pulse);
            g.fillTriangle(p.x + dx - 7, p.y + dy - 9, p.x + dx + 7, p.y + dy - 4, p.x + dx - 7, p.y + dy + 1);
          }
        }
      });
    }

    if (this.phase === 'race') {
      if (controls.p1.jumpPressed || controls.p1.interactPressed) this.push(0);
      if (controls.p2Active && (controls.p2.jumpPressed || controls.p2.interactPressed)) {
        this.humanP2Until = now + 4000;
        this.push(1);
      }
      // nobody on the second car: the little brother pushes when he feels like it
      if (now > this.humanP2Until && now > this.aiAt) {
        const r = this.racers.find((q) => q.lane === 1 && q.state === 'track');
        this.aiAt = now + (r && this.onPad(r) ? Phaser.Math.Between(240, 420) : Phaser.Math.Between(380, 760));
        this.push(1);
      }
    }
    if (controls.p1.back && this.phase === 'pick') return this.leave();

    const live = this.racers.slice(-2);
    for (const r of this.phase === 'race' ? live : []) {
      const st = CAR_STATS[r.id];
      if (r.state === 'track') {
        const a = this.ride(r);
        r.v += (GRAV * Math.sin(a) * (0.8 + 0.2 * st.zip) - 40 - (0.00042 / st.weight) * r.v * r.v) * dt;
        r.v = Math.max(110, r.v);
        r.s += r.v * dt;
        if (r.s >= this.len) {
          if (!this.winner) this.winner = r.id;
          r.state = 'air';
          r.vx = Math.cos(a) * r.v;
          r.vy = Math.sin(a) * r.v;
          Audio.sfx('launch');
        }
      } else if (r.state === 'air' || r.state === 'slide') {
        const im = r.img;
        const floor = GROUND - 26 - this.stackAt(im.x, im) * 20;
        if (r.state === 'air') {
          r.vy += GRAV * dt;
          im.x += r.vx * dt;
          im.y += r.vy * dt;
          im.rotation = r.hit ? im.rotation + r.spin * dt : Math.atan2(r.vy, r.vx) * 0.6;
          if (im.y >= floor) {
            im.y = floor;
            if (r.vy > 260) Audio.sfx('bounce');
            r.vy = r.vy > 260 ? -r.vy * 0.28 : 0;
            if (!r.vy) r.state = 'slide';
            r.vx *= 0.8;
          }
        } else {
          r.vx *= Math.pow(0.12, dt);
          im.x += r.vx * dt;
          im.y += (floor - im.y) * Math.min(1, dt * 14);
          if (r.hit) im.rotation += (r.spin * 0.35 - im.rotation * 2) * dt;
          else im.rotation *= 0.9;
        }
        // the tower if it still stands, otherwise whatever is lying in the way
        const top = this.blocks.some((b) => !b.loose) && im.x > TOWER_X - 80 && im.x < TOWER_X + 70 && im.y > GROUND - 250;
        const heap = Math.abs(r.vx) > 220 && this.blocks.some((b) => b.loose && b.rest && Math.abs(b.img.x - im.x) < 40 && im.y > b.img.y - 60);
        if (!r.hit && (top || heap)) {
          const sp = Math.hypot(r.vx, r.vy);
          this.smash(r, sp);
          r.vx *= 0.42;
          r.vy = -Math.min(420, sp * 0.35);
          r.spin = Phaser.Math.FloatBetween(3, 8) * (Math.random() < 0.5 ? -1 : 1);
          r.state = 'air';
        }
        if (im.x > WALL_X) {
          im.x = WALL_X;
          r.vx = -Math.abs(r.vx) * 0.25;
        }
        if (r.state === 'slide' && Math.abs(r.vx) < 26) {
          r.state = 'rest';
          r.doneAt = now;
          if (r.hit) im.setRotation(Phaser.Math.FloatBetween(-0.5, 0.5));
        }
      }
    }

    // loose blocks tumble and settle
    for (const b of this.blocks) {
      if (!b.loose || b.rest) continue;
      const im = b.img;
      b.vy += GRAV * dt;
      im.x += b.vx * dt;
      im.y += b.vy * dt;
      im.rotation += b.spin * dt;
      if (im.x > WALL_X + 30) {
        im.x = WALL_X + 30;
        b.vx = -Math.abs(b.vx) * 0.4;
      }
      // blocks come to rest on top of the ones already lying there
      const under = Math.min(4, this.blocks.filter((o) => o !== b && o.rest && Math.abs(o.img.x - im.x) < 24).length);
      const fl = GROUND - 40 - under * 30;
      if (im.y > fl) {
        im.y = fl;
        if (b.vy > 200) {
          b.vy = -b.vy * 0.36;
          b.vx *= 0.7;
          b.spin *= 0.6;
        } else {
          b.vy = 0;
          b.vx *= Math.pow(0.02, dt);
          b.spin *= Math.pow(0.02, dt);
          if (Math.abs(b.vx) < 12) {
            b.rest = true;
            im.setRotation(Math.round(im.rotation / (Math.PI / 2)) * (Math.PI / 2) + Phaser.Math.FloatBetween(-0.3, 0.3));
          }
        }
      }
    }

    if (this.phase === 'race') {
      if (live.length === 2 && live.every((r) => r.state === 'rest') && now - Math.max(live[0].doneAt, live[1].doneAt) > 500) this.finishHeat();
      // follow whoever is in front
      const lead = Math.max(...live.map((r) => r.img.x));
      const tx = Phaser.Math.Clamp(lead - 520, 0, WW - 1280);
      this.camX += (tx - this.camX) * Math.min(1, dt * 6);
      this.cameras.main.scrollX = this.camX;
    }
  }

  /** how many resting cars are already lying where this one is */
  private stackAt(x: number, self: Phaser.GameObjects.Image) {
    return this.pile.filter((p) => p !== self && Math.abs(p.x - x) < 52).length;
  }
}
