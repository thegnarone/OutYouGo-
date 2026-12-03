// Bedroom mini game: the track builder. Snap six pieces of orange track together (drops, hills,
// loops, jumps, boosters), then race two of the collected cars down it. A loop or a jump needs
// enough speed going in, so where the drops and boosters go really matters. Nothing can fail
// for good: a car that falls off just tumbles, gets set back on the track and carries on.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { CARS, CAR_STATS, COLLECTIBLE_BY_ID } from '../config/collectibles';
import { label, MenuNav, pillButton, tileStrip, KID_FONT, ensureCrayon, paper } from '../ui/widgets';

const FLOOR = 640;
const X0 = 150;
const PW = 164;
const NSLOT = 6;
const START_Y = 236;
const D = 4;
const G = 1250;
const LOOP_R = 50;
const LOOP_NEED = 400;
const JUMP_NEED = 300;

type Kind = 'slope' | 'drop' | 'flat' | 'hill' | 'loop' | 'jump' | 'boost';
const DY: Record<Kind, number> = { slope: 62, drop: 128, flat: 0, hill: -58, loop: 0, jump: 14, boost: 0 };
const NAMES: Record<Kind, string> = { slope: 'Slope', drop: 'Big drop', flat: 'Flat', hill: 'Hill', loop: 'Loop', jump: 'Jump', boost: 'Booster' };
const ORDER: Kind[] = ['slope', 'drop', 'flat', 'hill', 'loop', 'jump', 'boost'];

interface Pt {
  x: number;
  y: number;
  a: number;
  air: boolean;
  kind: Kind | 'start' | 'end';
  slot: number;
  /** 0..1 through its piece */
  f: number;
}
interface Racer {
  id: string;
  lane: number;
  img: Phaser.GameObjects.Image;
  s: number;
  v: number;
  state: 'gate' | 'track' | 'tumble' | 'done';
  until: number;
  resume: number;
  pushAt: number;
  loops: number;
  jumps: number;
  top: number;
  judged: number;
  ok: boolean;
  time: number;
}

/** the shape of one piece: points from its entry (0,0), y down */
function shape(kind: Kind): { x: number; y: number; air?: boolean }[] {
  const out: { x: number; y: number; air?: boolean }[] = [];
  const ease = (t: number) => (1 - Math.cos(t * Math.PI)) / 2;
  if (kind === 'loop') {
    const cx = PW / 2;
    for (let x = 0; x < cx; x += 4) out.push({ x, y: 0 });
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      out.push({ x: cx + Math.sin(th) * LOOP_R, y: -LOOP_R + Math.cos(th) * LOOP_R });
    }
    for (let x = cx + 4; x <= PW; x += 4) out.push({ x, y: 0 });
  } else if (kind === 'jump') {
    for (let x = 0; x <= 66; x += 3) out.push({ x, y: -30 * ease(x / 66) * (x / 66) });
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      out.push({ x: 66 + t * 62, y: -30 + t * 32 - Math.sin(t * Math.PI) * 26, air: true });
    }
    for (let x = 128; x <= PW; x += 3) out.push({ x, y: 2 + ((x - 128) / (PW - 128)) * 12 });
  } else {
    for (let x = 0; x <= PW; x += 4) out.push({ x, y: DY[kind] * ease(x / PW) });
  }
  return out;
}

export class TrackBuilder extends Phaser.Scene {
  private nav!: MenuNav;
  private pieces: Kind[] = [];
  private path: Pt[] = [];
  private gfx!: Phaser.GameObjects.Graphics;
  private gfxBack!: Phaser.GameObjects.Graphics;
  private ui: Phaser.GameObjects.GameObject[] = [];
  private racers: Racer[] = [];
  private picks: string[] = [];
  private phase: 'build' | 'pick' | 'count' | 'race' | 'after' = 'build';
  private btn: Phaser.GameObjects.Container[] = [];
  private humanP2Until = 0;
  private aiAt = 0;
  private raceAt = 0;
  private winner = '';
  private blocks: Phaser.GameObjects.Image[] = [];
  private flag?: Phaser.GameObjects.Image;

  constructor() {
    super('TrackBuilder');
  }

  create() {
    this.pieces = [];
    this.ui = [];
    this.racers = [];
    this.btn = [];
    this.blocks = [];
    this.phase = 'build';
    this.game.registry.set('modal', true);
    Audio.setMood('home');
    ensureCrayon(this);
    this.cameras.main.fadeIn(400, 246, 236, 217);
    const T = this.textures;
    if (T.exists('race_bg')) this.add.image(0, 720, 'race_bg').setOrigin(0, 1).setScale(1.38).setDepth(-20).setTint(0xe6dccd);
    else this.add.rectangle(640, 360, 1280, 720, 0xead9bd).setDepth(-20);
    tileStrip(this, 'house_floor', -200, 1500, FLOOR - 22, -10);
    this.add.rectangle(640, FLOOR - 22, 1700, 5, 0x5a3a1e, 0.35).setDepth(-9);
    this.blockArt();
    // the start tower of blocks
    for (let y = FLOOR - 40, r = 0; y > START_Y + 6; y -= 36, r++) {
      for (let c = 0; c < 3; c++) this.add.image(42 + c * 36 + (r % 2) * 5, y, `tblock_${(r + c * 2) % 6}`).setDepth(2);
    }
    this.gfxBack = this.add.graphics().setDepth(3);
    this.gfx = this.add.graphics().setDepth(6);
    this.nav = new MenuNav(this, 70);
    this.rebuild();
    this.showBuild();
  }

  private blockArt() {
    [0xd9463a, 0x3a6fd0, 0xf2c230, 0x4fae4a, 0xe8843a, 0x8a5ac8].forEach((col, i) => {
      const key = `tblock_${i}`;
      if (this.textures.exists(key)) return;
      const t = this.textures.createCanvas(key, 36, 36)!;
      const c = t.getContext();
      c.fillStyle = '#' + col.toString(16).padStart(6, '0');
      c.beginPath();
      c.roundRect(1, 1, 34, 34, 5);
      c.fill();
      const sh = c.createLinearGradient(0, 0, 36, 36);
      sh.addColorStop(0, 'rgba(255,255,255,0.38)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0)');
      sh.addColorStop(1, 'rgba(40,20,10,0.3)');
      c.fillStyle = sh;
      c.fill();
      t.refresh();
    });
  }

  // ------------------------------------------------------------ the track itself
  private endY() {
    return this.pieces.reduce((y, k) => y + DY[k], START_Y);
  }
  private fits(kind: Kind) {
    const y = this.endY() + DY[kind];
    if (this.pieces.length >= NSLOT) return false;
    if (kind === 'loop' && this.endY() - LOOP_R * 2 < 120) return false;
    return y <= FLOOR - 44 && y >= 170;
  }

  /** stitch the pieces into one measured line the cars ride by distance */
  private rebuild() {
    const raw: { x: number; y: number; air: boolean; kind: Pt['kind']; slot: number; f: number }[] = [];
    for (let x = 30; x < X0; x += 4) raw.push({ x, y: START_Y, air: false, kind: 'start', slot: -1, f: 0 });
    let ox = X0;
    let oy = START_Y;
    this.pieces.forEach((k, i) => {
      const sh = shape(k);
      sh.forEach((p, j) => raw.push({ x: ox + p.x, y: oy + p.y, air: !!p.air, kind: k, slot: i, f: j / (sh.length - 1) }));
      ox += PW;
      oy += DY[k];
    });
    if (this.pieces.length === NSLOT) {
      // run-out: down to the floor and along to the blocks
      const drop = FLOOR - 26 - oy;
      for (let x = 4; x <= 70; x += 4) raw.push({ x: ox + x, y: oy + drop * ((1 - Math.cos((x / 70) * Math.PI)) / 2), air: false, kind: 'end', slot: NSLOT, f: 0 });
    }
    // resample to even steps so distance maps straight to an index
    const pts: Pt[] = [];
    let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1];
      const b = raw[i];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (seg < 0.001) continue;
      let t = carry;
      while (t < seg) {
        const k = t / seg;
        pts.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: Math.atan2(b.y - a.y, b.x - a.x), air: b.air, kind: b.kind, slot: b.slot, f: a.f + (b.f - a.f) * k });
        t += D;
      }
      carry = t - seg;
    }
    this.path = pts;
    this.draw();
  }

  private draw() {
    const g = this.gfx;
    const b = this.gfxBack;
    g.clear();
    b.clear();
    const P = this.path;
    // legs
    for (let i = 10; i < P.length; i += 26) {
      const p = P[i];
      if (p.air || p.kind === 'start' || FLOOR - p.y < 50) continue;
      if (p.kind === 'loop' && p.f > 0.26 && p.f < 0.74) continue;
      b.fillStyle(0x8a6a48, 1).fillRect(p.x - 3, p.y, 6, FLOOR - 22 - p.y);
      b.fillStyle(0x6b4f34, 1).fillRect(p.x - 13, FLOOR - 29, 26, 7);
    }
    const lane = (t: Phaser.GameObjects.Graphics, dx: number, dy: number, dark: number, mid: number, light: number) => {
      const line = (w: number, col: number, oy: number) => {
        t.lineStyle(w, col, 1);
        let open = false;
        P.forEach((p, i) => {
          if (p.air) {
            if (open) t.strokePath();
            open = false;
            return;
          }
          if (!open) {
            t.beginPath();
            t.moveTo(p.x + dx, p.y + dy + oy);
            open = true;
          } else t.lineTo(p.x + dx, p.y + dy + oy);
          if (i === P.length - 1) t.strokePath();
        });
      };
      line(13, dark, 3);
      line(9, mid, 0);
      line(3, light, -3);
    };
    lane(b, 9, -13, 0x8f3f12, 0xc9661e, 0xe89a52);
    lane(g, 0, 0, 0xa8480f, 0xf08a2a, 0xffc078);
    // booster arrows
    P.forEach((p, i) => {
      if (p.kind !== 'boost' || i % 9 !== 0 || p.f < 0.12 || p.f > 0.9) return;
      g.fillStyle(0xfff0a0, 0.95);
      g.fillTriangle(p.x - 7, p.y - 6, p.x + 7, p.y, p.x - 7, p.y + 6);
    });
    // where the next piece goes
    if (this.pieces.length < NSLOT && this.phase === 'build') {
      const x = X0 + this.pieces.length * PW;
      const y = this.endY();
      g.lineStyle(3, 0x4a3a6a, 0.55);
      for (let k = 0; k < 9; k += 2) g.lineBetween(x + k * 18, y, x + k * 18 + 16, y);
    }
    // the finish
    this.flag?.destroy();
    this.blocks.forEach((o) => o.destroy());
    this.blocks = [];
    if (this.pieces.length === NSLOT) {
      if (this.textures.exists('ag_flag')) this.flag = this.add.image(1222, FLOOR - 20, 'ag_flag').setOrigin(0.8, 1).setDepth(4).setScale(0.8);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2 - (r > 1 ? 1 : 0); c++) this.blocks.push(this.add.image(1234 + c * 30 - (r > 1 ? -15 : 0), FLOOR - 40 - r * 36, `tblock_${(r * 2 + c) % 6}`).setDepth(8).setScale(0.86));
    }
  }

  // ------------------------------------------------------------ building
  private keep<T extends Phaser.GameObjects.GameObject>(o: T) {
    this.ui.push(o);
    return o;
  }
  private clearUi() {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.nav.clear();
  }
  private pill(x: number, y: number, text: string, cb: () => void, tint = 0xffffff, scale = 0.6) {
    const o = pillButton(this, this.nav, x, y, text, cb, tint, scale);
    o.forEach((q) => (this.keep(q as Phaser.GameObjects.GameObject) as any).setDepth(64));
    return o;
  }

  private showBuild() {
    this.phase = 'build';
    this.clearUi();
    this.racers.forEach((r) => r.img.destroy());
    this.racers = [];
    this.btn.forEach((b) => b.destroy());
    this.btn = [];
    this.draw();
    this.keep(paper(this, 1010, 112, 0.6).setPosition(520, 70).setDepth(50));
    const left = NSLOT - this.pieces.length;
    this.keep(this.add.text(520, 150, left ? `Build your track!  ${left} more ${left === 1 ? 'piece' : 'pieces'}` : 'Track finished. Ready to race!', { fontFamily: KID_FONT, fontSize: '30px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(60));
    ORDER.forEach((kind, k) => {
      const x = 92 + k * 143;
      const PWs = 88 / PW;
      const ok = this.fits(kind);
      // a little drawing of the piece
      const ic = this.keep(this.add.graphics().setDepth(52).setAlpha(ok ? 1 : 0.28));
      const sh = shape(kind);
      const sc = PWs;
      const oy = 66 - (DY[kind] * sc) / 2 + (kind === 'loop' ? 22 : 0);
      [[9, 0xa8480f], [5, 0xf08a2a]].forEach(([w, col]) => {
        ic.lineStyle(w, col, 1);
        let open = false;
        sh.forEach((p) => {
          if (p.air) {
            if (open) ic.strokePath();
            open = false;
            return;
          }
          if (!open) {
            ic.beginPath();
            ic.moveTo(x - 44 + p.x * sc, oy + p.y * sc);
            open = true;
          } else ic.lineTo(x - 44 + p.x * sc, oy + p.y * sc);
        });
        if (open) ic.strokePath();
      });
      if (kind === 'boost') {
        ic.fillStyle(0xfff0a0, 1);
        for (let q = -1; q <= 1; q++) ic.fillTriangle(x + q * 22 - 6, oy - 6, x + q * 22 + 6, oy, x + q * 22 - 6, oy + 6);
      }
      this.keep(label(this, x, 100, NAMES[kind], 24, '#6b5544', { fontFamily: KID_FONT }).setDepth(52).setAlpha(ok ? 1 : 0.4));
      this.nav.add(x, 70, 134, 100, () => {
        if (!this.fits(kind)) return Audio.sfx('nope');
        this.pieces.push(kind);
        Audio.sfx('flip');
        this.rebuild();
        this.showBuild();
      });
    });
    this.pill(1140, 44, this.pieces.length === NSLOT ? 'Race!' : 'Finish it', () => {
      if (this.pieces.length < NSLOT) {
        // fill the rest with whatever fits, slopes first
        while (this.pieces.length < NSLOT) this.pieces.push((['slope', 'flat', 'hill'] as Kind[]).find((k) => this.fits(k)) || 'flat');
        this.rebuild();
        return this.showBuild();
      }
      this.showPicker();
    }, 0xfff0a8, 0.72);
    this.pill(1192, 102, 'Undo', () => {
      if (!this.pieces.length) return;
      this.pieces.pop();
      Audio.sfx('select');
      this.rebuild();
      this.showBuild();
    }, 0xffffff, 0.55);
    this.pill(1192, 152, 'Done', () => this.leave(), 0xffffff, 0.55);
    this.nav.onBack = () => this.leave();
  }

  // ------------------------------------------------------------ choosing cars
  private showPicker() {
    this.phase = 'pick';
    this.picks = [];
    this.winner = '';
    this.clearUi();
    this.draw();
    this.racers.forEach((r) => r.img.destroy());
    this.racers = [];
    this.keep(paper(this, 1100, 150, 0.6).setPosition(640, 90).setDepth(50));
    const found = CARS.filter((c) => Save.has(c.id));
    const head = this.keep(label(this, 640, 36, 'Pick two cars to race', 26, '#6b5544', { fontFamily: KID_FONT }).setDepth(51));
    const n = found.length;
    const step = Math.min(110, 940 / Math.max(1, n));
    found.forEach((c, i) => {
      const x = 560 - ((n - 1) * step) / 2 + i * step;
      const img = this.keep(this.add.image(x, 92, `col_${c.id}`).setDepth(52));
      img.setScale(Math.min(90 / img.width, 62 / img.height));
      const st = CAR_STATS[c.id];
      this.keep(label(this, x, 136, st.zip > 1.08 ? 'zippy' : st.weight > 1.25 ? 'heavy' : st.weight < 0.9 ? 'light' : 'steady', 21, '#a07a52').setDepth(52));
      const idx = this.nav.add(x, 96, step - 8, 100, () => {
        if (this.picks.includes(c.id) || this.picks.length >= 2) return;
        this.picks.push(c.id);
        Audio.sfx('select');
        this.nav.remove(idx);
        this.tweens.add({ targets: img, alpha: 0.25, duration: 200 });
        this.atGate(c.id, this.picks.length - 1);
        head.setText(this.picks.length === 1 ? 'Now a car for the other lane' : `${COLLECTIBLE_BY_ID[this.picks[0]].name}  against  ${c.name}!`);
        if (this.picks.length === 2) this.time.delayedCall(800, () => this.countdown());
      });
    });
    this.pill(1150, 70, 'Change track', () => this.showBuild(), 0xffffff, 0.62);
    this.pill(1150, 126, 'Done', () => this.leave(), 0xffffff, 0.58);
    this.nav.onBack = () => this.showBuild();
  }

  private atGate(id: string, lane: number) {
    const img = this.add.image(0, 0, `col_${id}`).setOrigin(0.5, 0.94).setDepth(lane ? 5 : 7);
    img.setScale(76 / img.width);
    const r: Racer = { id, lane, img, s: 70 - lane * 4, v: 0, state: 'gate', until: 0, resume: 0, pushAt: 0, loops: 0, jumps: 0, top: 0, judged: -1, ok: true, time: 0 };
    this.racers.push(r);
    this.ride(r);
    this.tweens.add({ targets: img, scale: { from: img.scale * 1.5, to: img.scale }, duration: 320, ease: 'Back.out' });
  }

  private at(s: number) {
    return this.path[Phaser.Math.Clamp(Math.round(s / D), 0, this.path.length - 1)];
  }
  private ride(r: Racer) {
    const p = this.at(r.s);
    r.img.setPosition(p.x + (r.lane ? 9 : 0), p.y + (r.lane ? -13 : 0) - 4).setRotation(p.a);
    return p;
  }

  // ------------------------------------------------------------ racing
  private countdown() {
    this.phase = 'count';
    this.clearUi();
    this.btn = this.picks.map((id, lane) => {
      const x = lane ? 1180 : 100;
      const ring = this.add.image(0, 0, lane ? 'ui_btn_jump' : 'ui_btn_act').setDisplaySize(150, 150);
      const car = this.add.image(0, -10, `col_${id}`);
      car.setScale(86 / car.width);
      const t = this.add.text(0, 38, 'PUSH!', { fontFamily: KID_FONT, fontSize: '26px', color: '#4a3a6a' }).setOrigin(0.5);
      const c = this.add.container(x, 90, [ring, car, t]).setDepth(75).setSize(160, 160);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => {
        if (lane) this.humanP2Until = this.time.now + 4000;
        this.push(lane);
      });
      return c;
    });
    const big = this.add.text(640, 120, '', { fontFamily: KID_FONT, fontSize: '110px', color: '#e8782a', stroke: '#fffaf0', strokeThickness: 12 }).setOrigin(0.5).setDepth(80);
    ['Ready', 'Set', 'GO!'].forEach((w, i) => this.time.delayedCall(i * 600, () => {
      big.setText(w).setScale(0.6);
      this.tweens.add({ targets: big, scale: 1, duration: 240, ease: 'Back.out' });
      Audio.sfx(i < 2 ? 'select' : 'launch');
    }));
    this.time.delayedCall(1200, () => {
      this.phase = 'race';
      this.raceAt = this.time.now;
      this.aiAt = this.time.now + 400;
      this.racers.forEach((r) => {
        r.state = 'track';
        r.v = 170 * CAR_STATS[r.id].zip;
      });
      this.tweens.add({ targets: big, alpha: 0, duration: 400, delay: 400, onComplete: () => big.destroy() });
    });
  }

  private push(lane: number) {
    const r = this.racers.find((q) => q.lane === lane);
    const now = this.time.now;
    const b = this.btn[lane];
    if (b) this.tweens.add({ targets: b, scale: { from: 0.9, to: 1 }, duration: 140 });
    if (!r || this.phase !== 'race' || r.state !== 'track' || now - r.pushAt < 320) return;
    r.pushAt = now;
    const st = CAR_STATS[r.id];
    r.v += (120 * st.zip) / Math.sqrt(st.weight);
    Audio.sfx('jump');
    this.puff(r.img.x - 24, r.img.y - 6, 0xffffff, 3);
  }
  private puff(x: number, y: number, col: number, n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.add.image(x, y, 'p_spark').setTint(col).setDepth(30).setScale(0.8);
      this.tweens.add({ targets: d, x: x - Phaser.Math.Between(16, 70), y: y + Phaser.Math.Between(-34, 16), alpha: 0, scale: 0.2, duration: Phaser.Math.Between(260, 520), onComplete: () => d.destroy() });
    }
  }
  private word(x: number, y: number, text: string, color = '#e8782a') {
    const z = this.add.text(x, y, text, { fontFamily: KID_FONT, fontSize: '34px', color, stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(45).setAngle(Phaser.Math.Between(-8, 8));
    this.tweens.add({ targets: z, y: y - 56, alpha: 0, duration: 900, onComplete: () => z.destroy() });
  }
  /** off the track: a tumble, then a hand sets the car back on further along */
  private tumble(r: Racer, toSlotEnd: number, text: string) {
    r.state = 'tumble';
    r.until = this.time.now + 760;
    r.resume = toSlotEnd;
    Audio.sfx('bonk');
    this.word(r.img.x, r.img.y - 50, text, '#c8443a');
    const land = this.at(toSlotEnd);
    this.tweens.add({ targets: r.img, x: land.x - 30, y: Math.min(FLOOR - 30, r.img.y + 70), angle: r.img.angle + 540, duration: 420, ease: 'Quad.in' });
    this.tweens.add({ targets: r.img, x: land.x + (r.lane ? 9 : 0), y: land.y + (r.lane ? -13 : 0) - 4, angle: 0, duration: 300, delay: 440, ease: 'Sine.out' });
  }

  private finishRace() {
    this.phase = 'after';
    this.btn.forEach((b) => b.destroy());
    this.btn = [];
    Audio.sfx('cheer');
    const [a, b] = this.racers;
    const loops = this.pieces.filter((k) => k === 'loop').length;
    const jumps = this.pieces.filter((k) => k === 'jump').length;
    const best = [a, b].reduce((m, r) => (r.loops + r.jumps > m.loops + m.jumps ? r : m), a);
    this.time.delayedCall(900, () => {
      this.clearUi();
      this.keep(this.add.image(640, 300, 'panel').setScale(0.78, 0.6).setDepth(62));
      this.keep(this.add.text(640, 196, `${COLLECTIBLE_BY_ID[this.winner].name} wins!`, { fontFamily: KID_FONT, fontSize: '44px', color: '#4a3a6a' }).setOrigin(0.5).setDepth(63));
      const wi = this.keep(this.add.image(640, 262, `col_${this.winner}`).setDepth(63));
      wi.setScale(130 / wi.width);
      const bits = [`${(Math.min(a.time || 99, b.time || 99)).toFixed(1)} seconds`];
      if (loops) bits.push(`loops ${best.loops}/${loops}`);
      if (jumps) bits.push(`jumps ${best.jumps}/${jumps}`);
      bits.push(`top speed ${Math.round(Math.max(a.top, b.top) / 10)}`);
      this.keep(label(this, 640, 322, bits.join('   ·   '), 24, '#6b5544', { fontFamily: KID_FONT }).setDepth(63));
      const tip = loops + jumps > best.loops + best.jumps ? 'Tip: put a big drop or a booster before a loop or a jump' : loops + jumps === 0 ? 'Try adding a loop or a jump next time!' : 'Every trick landed!';
      this.keep(label(this, 640, 356, tip, 20, '#a07a52', { fontFamily: KID_FONT }).setDepth(63));
      if (loops && jumps && [a, b].some((r) => r.loops === loops && r.jumps === jumps) && Save.sticker('builder')) this.game.events.emit('toast', { icon: 'stk_builder', text: 'Track Star', sub: 'New sticker!' });
      this.pill(430, 420, 'Race again', () => this.showPicker(), 0xfff0a8, 0.7);
      this.pill(660, 420, 'Change track', () => this.showBuild(), 0xffffff, 0.7);
      this.pill(872, 420, 'Done', () => this.leave(), 0xffffff, 0.62);
      this.nav.onBack = () => this.leave();
    });
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('Bedroom', { from: 'race' });
  }

  update(_t: number, deltaMs: number) {
    this.nav.update();
    if (this.phase !== 'race') return;
    const dt = Math.min(0.033, deltaMs / 1000);
    const now = this.time.now;
    const len = (this.path.length - 1) * D;
    // the other lane pushes for itself unless a second player is on the button
    if (now > this.aiAt) {
      this.aiAt = now + Phaser.Math.Between(380, 900);
      if (now > this.humanP2Until) this.push(1);
    }
    for (const r of this.racers) {
      const st = CAR_STATS[r.id];
      if (r.state === 'tumble') {
        if (now > r.until) {
          r.state = 'track';
          r.s = r.resume;
          r.v = 150;
        }
        continue;
      }
      if (r.state !== 'track') continue;
      const p = this.ride(r);
      r.top = Math.max(r.top, r.v);
      // a loop or a jump is judged once, on the way in
      if ((p.kind === 'loop' || p.kind === 'jump') && r.judged !== p.slot) {
        r.judged = p.slot;
        r.ok = r.v >= (p.kind === 'loop' ? LOOP_NEED : JUMP_NEED) * (0.94 + 0.06 * st.weight);
      }
      const slotEnd = () => {
        let i = Math.round(r.s / D);
        while (i < this.path.length - 1 && this.path[i].slot === p.slot) i++;
        return i * D;
      };
      if (p.kind === 'loop' && r.judged === p.slot) {
        if (!r.ok && p.f > 0.5) {
          this.tumble(r, slotEnd(), 'Not enough zoom!');
          continue;
        }
        if (r.ok) r.v = Math.max(r.v, 300);
        if (r.ok && p.f > 0.86 && r.loops < this.pieces.slice(0, p.slot + 1).filter((k) => k === 'loop').length) {
          r.loops++;
          Audio.sfx('star');
          this.word(r.img.x, r.img.y - 60, 'Loop-de-loop!');
        }
      }
      if (p.kind === 'jump' && r.judged === p.slot) {
        if (p.air && !r.ok) {
          this.tumble(r, slotEnd(), 'Too slow!');
          continue;
        }
        if (r.ok && p.f > 0.8 && r.jumps < this.pieces.slice(0, p.slot + 1).filter((k) => k === 'jump').length) {
          r.jumps++;
          Audio.sfx('star');
          this.word(r.img.x, r.img.y - 60, 'Whee!');
          this.puff(r.img.x, r.img.y, 0xfff0a0, 6);
        }
      }
      let acc = G * Math.sin(p.a) * (0.82 + 0.18 * st.zip) - 46 - (0.00034 / st.weight) * r.v * r.v;
      if (p.air) acc = 0;
      if (p.kind === 'boost' && p.f > 0.1 && p.f < 0.9) acc += 900;
      r.v = Math.max(70, r.v + acc * dt);
      r.s += r.v * dt;
      if (Math.random() < 0.2 && r.v > 420) this.puff(r.img.x - 20, r.img.y - 4, 0xffe0a0, 1);
      if (r.s >= len) {
        r.state = 'done';
        r.time = (now - this.raceAt) / 1000;
        if (!this.winner) {
          this.winner = r.id;
          // into the blocks
          Audio.sfx('bonk');
          this.cameras.main.shake(160, 0.006);
          this.blocks.forEach((b) => this.tweens.add({ targets: b, x: b.x + Phaser.Math.Between(-10, 60), y: FLOOR - 36 - Math.random() * 6, angle: Phaser.Math.Between(-200, 200), duration: Phaser.Math.Between(300, 600), ease: 'Bounce.out' }));
        }
        this.tweens.add({ targets: r.img, x: 1180 - r.lane * 60, y: FLOOR - 26, angle: 0, duration: 260 });
      }
    }
    if (this.racers.length === 2 && this.racers.every((r) => r.state === 'done')) this.finishRace();
  }
}
