// Living room mini game: the blanket fort. Drag chairs, cushions, pillows, a box and a broom
// into place (things stack, slide off and fall over like the real ones), throw a blanket over
// the top and see whether it stands up with room to crawl in. Then pin up treasures, turn off
// the lights and put on a flashlight shadow show.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { COLLECTIBLES } from '../config/collectibles';
import { label, MenuNav, pillButton, tileStrip, KID_FONT, ensureCrayon, paper } from '../ui/widgets';

const FLOOR = 610;
const NSTRIP = 160;

type Kind = 'chair' | 'broom' | 'cushion' | 'cushion2' | 'pillow' | 'box';
const DEF: Record<Kind, { tex: string; w: number; h: number; soft: boolean; base: boolean; n: number; name: string }> = {
  chair: { tex: 'ft_chair', w: 110, h: 220, soft: false, base: false, n: 2, name: 'Chair' },
  broom: { tex: 'ft_broom', w: 70, h: 260, soft: false, base: false, n: 1, name: 'Broom' },
  box: { tex: 'box_closed', w: 118, h: 160, soft: false, base: true, n: 1, name: 'Rocket box' },
  cushion: { tex: 'ft_cushion', w: 130, h: 72, soft: true, base: true, n: 2, name: 'Cushion' },
  cushion2: { tex: 'ft_cushion2', w: 160, h: 61, soft: true, base: true, n: 2, name: 'Big cushion' },
  pillow: { tex: 'ft_pillow', w: 140, h: 45, soft: true, base: true, n: 2, name: 'Pillow' },
};
const ORDER: Kind[] = ['chair', 'broom', 'box', 'cushion', 'cushion2', 'pillow'];
const SPOTS = [520, 880, 700, 600, 800, 700, 520, 880, 700, 640];

interface Piece {
  kind: Kind;
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  w: number;
  h: number;
  fallen: boolean;
}
const PUPPETS: { tex: string; frame?: number; sfx: string; need?: string; size: number; fly?: boolean }[] = [
  { tex: 'dog', frame: 3, sfx: 'bark', size: 190 },
  { tex: 'bunny', sfx: 'giggle', size: 100 },
  { tex: 'bird_fly', sfx: 'whistle', size: 90, fly: true },
  { tex: 'squirrel', sfx: 'giggle', size: 130 },
  { tex: 'butterfly', sfx: 'star', size: 70, fly: true },
  { tex: 'hawk', sfx: 'whistle', need: 'been_Cowboy', size: 170, fly: true },
  { tex: 'longhorn', sfx: 'neigh', need: 'been_Cowboy', size: 190 },
  { tex: 'coyote', sfx: 'whistle', need: 'been_Cowboy', size: 120 },
  { tex: 'jackrabbit', sfx: 'giggle', need: 'been_Cowboy', size: 110 },
  { tex: 'ufo', sfx: 'imagine', need: 'been_Space', size: 150, fly: true },
  { tex: 'space_whale', sfx: 'imagine', need: 'been_Space', size: 260, fly: true },
  { tex: 'rover', sfx: 'star', need: 'been_Space', size: 130 },
];

export class BlanketFort extends Phaser.Scene {
  private nav!: MenuNav;
  private pieces: Piece[] = [];
  private held?: Piece;
  private heldFrom = { x: 0, y: 0, tray: false };
  private ui: Phaser.GameObjects.GameObject[] = [];
  private phase: 'build' | 'blanket' | 'decorate' | 'show' = 'build';
  private strips: Phaser.GameObjects.Image[] = [];
  private drape: number[] = [];
  private bx0 = 0;
  private bx1 = 0;
  private dark!: Phaser.GameObjects.Graphics;
  private decor: Phaser.GameObjects.GameObject[] = [];
  private night?: Phaser.GameObjects.Rectangle;
  private shown = 0;
  private blanketTex = 'ft_blanket_a';

  constructor() {
    super('BlanketFort');
  }

  create() {
    this.pieces = [];
    this.ui = [];
    this.strips = [];
    this.decor = [];
    this.held = undefined;
    this.night = undefined;
    this.phase = 'build';
    this.game.registry.set('modal', true);
    Audio.setMood('fort');
    ensureCrayon(this);
    this.cameras.main.fadeIn(400, 246, 236, 217);
    const T = this.textures;
    // ---- the living room
    if (T.exists('house_wall')) tileStrip(this, 'house_wall', -100, 1400, FLOOR - 620, -50);
    else this.add.rectangle(640, 300, 1280, 620, 0xe9dcc0).setDepth(-50);
    if (T.exists('house_wall_low')) tileStrip(this, 'house_wall_low', -100, 1400, FLOOR - (T.get('house_wall_low').getSourceImage() as HTMLImageElement).height, -49);
    tileStrip(this, 'house_floor', -200, 1500, FLOOR - 8, -40);
    if (T.exists('window')) this.add.image(1050, 300, 'window').setDepth(-45);
    if (T.exists('rug')) this.add.image(700, FLOOR + 50, 'rug').setDepth(-39).setScale(2, 1.2);
    if (T.exists('ft_couch')) this.add.image(196, FLOOR + 6, 'ft_couch').setOrigin(0.5, 1).setDepth(-30).setScale(0.92);
    if (T.exists('lamp')) this.add.image(1216, FLOOR, 'lamp').setOrigin(0.5, 1).setDepth(-30);
    this.dark = this.add.graphics().setDepth(4);
    // blanket strips: slices of the cloth that each hang from the line of the drape
    for (const key of ['ft_blanket_a', 'ft_blanket_b']) {
      if (!T.exists(key)) continue;
      const tex = T.get(key);
      const src = tex.getSourceImage() as HTMLImageElement;
      if (!tex.has('s0')) for (let i = 0; i < NSTRIP; i++) tex.add(`s${i}`, 0, (i * src.width) / NSTRIP, 0, src.width / NSTRIP, src.height);
    }
    this.nav = new MenuNav(this, 70);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.held) return;
      this.held.x = Phaser.Math.Clamp(p.x, 380, 1160);
      this.held.y = Math.min(FLOOR, p.y + this.held.h / 2);
      this.held.img.setPosition(this.held.x, this.held.y);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p));
    this.showBuild();
  }

  // ------------------------------------------------------------ pieces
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
  private word(x: number, y: number, text: string, color = '#c8443a') {
    const z = this.add.text(x, y, text, { fontFamily: KID_FONT, fontSize: '32px', color, stroke: '#fffaf0', strokeThickness: 7, align: 'center' }).setOrigin(0.5).setDepth(70);
    this.tweens.add({ targets: z, y: y - 50, alpha: 0, duration: 1100, delay: 900, onComplete: () => z.destroy() });
  }
  private left(kind: Kind) {
    return DEF[kind].n - this.pieces.filter((p) => p.kind === kind).length;
  }

  private piece(kind: Kind, x: number, y: number) {
    const d = DEF[kind];
    const img = this.add.image(x, y, this.textures.exists(d.tex) ? d.tex : 'ui_bubble').setOrigin(0.5, 1).setDepth(6).setDisplaySize(d.w, d.h);
    const p: Piece = { kind, img, x, y, w: d.w, h: d.h, fallen: false };
    img.setInteractive({ useHandCursor: true }).on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.phase !== 'build' || this.held) return;
      this.grab(p, ptr, false);
    });
    this.pieces.push(p);
    return p;
  }
  private grab(p: Piece, ptr: Phaser.Input.Pointer, tray: boolean) {
    this.held = p;
    this.heldFrom = { x: ptr.x, y: ptr.y, tray };
    if (p.fallen) {
      p.fallen = false;
      p.w = DEF[p.kind].w;
      p.h = DEF[p.kind].h;
      p.img.setAngle(0);
    }
    p.img.setDepth(30);
    this.tweens.killTweensOf(p.img);
    Audio.sfx('select');
    // whatever was resting on it comes down
    this.resettle(p);
  }
  private top(p: Piece) {
    return p.y - p.h;
  }
  private resettle(skip?: Piece) {
    [...this.pieces].filter((q) => q !== skip).sort((a, b) => b.y - a.y).forEach((q) => this.settle(q, skip));
  }

  /** let a piece come to rest: on the floor, on a stack, or sliding off one */
  private settle(p: Piece, skip?: Piece, depth = 0) {
    const d = DEF[p.kind];
    if (p.fallen) {
      this.tweens.add({ targets: p.img, x: p.x, y: FLOOR, duration: 200 });
      p.y = FLOOR;
      return;
    }
    // supports are pieces below this one that overlap it sideways
    const sup = this.pieces
      .filter((q) => q !== p && q !== skip && !q.fallen && DEF[q.kind].base && this.settled.has(q))
      .filter((q) => Math.min(p.x + p.w / 2, q.x + q.w / 2) - Math.max(p.x - p.w / 2, q.x - q.w / 2) > Math.min(p.w, q.w) * 0.3)
      .sort((a, b) => this.top(a) - this.top(b))[0];
    let rest = FLOOR;
    if (sup && depth < 3) {
      const off = p.x - sup.x;
      let stack = 1;
      for (let q: Piece | undefined = sup; q; q = this.below.get(q)) stack++;
      const slides = !d.base || Math.abs(off) > sup.w / 2 - 6 || (d.soft && stack > 4);
      if (slides) {
        // off the side it goes
        const dir = off >= 0 ? 1 : -1;
        p.x = Phaser.Math.Clamp(sup.x + dir * (sup.w / 2 + p.w / 2 + 6), 380, 1160);
        this.tweens.add({ targets: p.img, angle: { from: dir * 14, to: 0 }, duration: 380, ease: 'Back.out' });
        Audio.sfx('bonk');
        return this.settle(p, skip, depth + 1);
      }
      rest = this.top(sup);
      this.below.set(p, sup);
    } else this.below.delete(p);
    p.y = rest;
    this.settled.add(p);
    p.img.setDepth(6 + (FLOOR - rest) / 100);
    this.tweens.add({ targets: p.img, x: p.x, y: rest, duration: 240, ease: 'Bounce.out' });
    if (d.soft) this.tweens.add({ targets: p.img, displayHeight: { from: p.h * 0.8, to: p.h }, duration: 300, ease: 'Back.out' });
    // a broom on its own falls over; it needs something tall right beside it
    if (p.kind === 'broom') {
      const prop = this.pieces.some((q) => q !== p && q !== skip && !q.fallen && Math.abs(q.x - p.x) < q.w / 2 + 60 && FLOOR - this.top(q) >= 120);
      if (!prop) {
        p.fallen = true;
        p.w = DEF.broom.h;
        p.h = 40;
        this.tweens.add({ targets: p.img, angle: 90, x: p.x - 100, duration: 500, ease: 'Bounce.out', delay: 200 });
        this.time.delayedCall(300, () => {
          Audio.sfx('bonk');
          this.word(p.x, FLOOR - 200, 'The broom fell over!\nLean it on something tall');
        });
      }
    }
  }
  private settled = new Set<Piece>();
  private below = new Map<Piece, Piece>();

  private drop(ptr: Phaser.Input.Pointer) {
    const p = this.held;
    if (!p) return;
    this.held = undefined;
    const moved = Math.hypot(ptr.x - this.heldFrom.x, ptr.y - this.heldFrom.y);
    if (this.heldFrom.tray && moved < 14) {
      // a plain tap on the tray: put it somewhere sensible
      p.x = SPOTS[(this.pieces.length - 1) % SPOTS.length];
      p.y = FLOOR - 300;
      p.img.setPosition(p.x, p.y);
    } else if (ptr.y < 150 && !this.heldFrom.tray) {
      // dragged back up to the tray: put away
      this.pieces = this.pieces.filter((q) => q !== p);
      p.img.destroy();
      this.settleAll();
      return this.showBuild();
    }
    this.settleAll(p);
    Audio.sfx('bounce');
    this.showBuild();
  }
  private settleAll(last?: Piece) {
    this.settled.clear();
    this.below.clear();
    const order = [...this.pieces].sort((a, b) => b.y - a.y);
    if (last) {
      order.splice(order.indexOf(last), 1);
      order.push(last);
    }
    order.forEach((q) => this.settle(q));
  }

  // ------------------------------------------------------------ build phase
  private showBuild() {
    this.phase = 'build';
    this.clearUi();
    this.keep(paper(this, 900, 124, 0.6).setPosition(470, 76).setDepth(50));
    ORDER.forEach((kind, k) => {
      const d = DEF[kind];
      const x = 96 + k * 150;
      const n = this.left(kind);
      const im = this.keep(this.add.image(x, 70, this.textures.exists(d.tex) ? d.tex : 'ui_bubble').setDepth(52).setAlpha(n ? 1 : 0.25));
      im.setScale(Math.min(100 / im.width, 78 / im.height));
      this.keep(label(this, x, 113, n > 1 ? `${d.name}  x${n}` : d.name, 23, '#6b5544', { fontFamily: KID_FONT }).setDepth(52).setAlpha(n ? 1 : 0.4));
      if (!n) return;
      im.setInteractive({ useHandCursor: true }).on('pointerdown', (ptr: Phaser.Input.Pointer) => {
        if (this.held || this.phase !== 'build') return;
        const p = this.piece(kind, ptr.x, ptr.y + d.h / 2);
        this.grab(p, ptr, true);
      });
    });
    const ready = this.pieces.filter((p) => !p.fallen).length >= 2;
    this.keep(this.add.text(640, 172, this.pieces.length ? (ready ? 'Drag things around, then throw a blanket over the top' : 'Add something else to hold the blanket up') : 'Build a fort! Drag things onto the rug', { fontFamily: KID_FONT, fontSize: '28px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(60));
    (['ft_blanket_a', 'ft_blanket_b'] as const).forEach((key, i) => {
      if (!this.textures.exists(key)) return;
      // left of the Done and Clear buttons, so the second blanket is not hidden under them
      const x = 972 + i * 90;
      const sw = this.keep(this.add.image(x, 52, key).setDepth(64).setDisplaySize(84, 56).setAlpha(ready ? 1 : 0.55));
      void sw;
      this.nav.add(x, 52, 88, 60, () => (ready ? this.throwBlanket(key) : Audio.sfx('nope')));
    });
    this.keep(label(this, 1017, 96, 'Blanket!', 24, '#6b5544', { fontFamily: KID_FONT, stroke: '#fffaf0', strokeThickness: 5 }).setDepth(64).setAlpha(ready ? 1 : 0.75));
    this.pill(1200, 50, 'Done', () => this.leave(), 0xffffff, 0.5);
    this.pill(1200, 100, 'Clear', () => {
      this.pieces.forEach((p) => p.img.destroy());
      this.pieces = [];
      this.showBuild();
    }, 0xffffff, 0.55);
    this.nav.onBack = () => this.leave();
  }

  // ------------------------------------------------------------ the blanket
  private peaks() {
    const out: [number, number][] = [];
    for (const p of this.pieces) {
      if (p.fallen) continue;
      const t = this.top(p);
      if (p.kind === 'chair') out.push([p.x - 34, t], [p.x + 30, t + 96]);
      else if (p.kind === 'broom') out.push([p.x, t]);
      else out.push([p.x - p.w * 0.42, t + 4], [p.x + p.w * 0.42, t + 4]);
    }
    return out;
  }

  private throwBlanket(key: string) {
    this.phase = 'blanket';
    this.blanketTex = key;
    this.clearUi();
    const pk = this.peaks();
    const xs = pk.map((p) => p[0]);
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    this.bx0 = lo - 120;
    this.bx1 = hi + 120;
    const sw = (this.bx1 - this.bx0) / NSTRIP;
    // the cloth hangs from every high point and sags between them
    let line: number[] = [];
    for (let i = 0; i <= NSTRIP; i++) {
      const x = this.bx0 + i * sw;
      let y = FLOOR - 4;
      for (const [px, py] of pk) y = Math.min(y, py + Math.abs(x - px) * (x < lo || x > hi ? 1.35 : 0.5));
      line.push(y);
    }
    for (let pass = 0; pass < 8; pass++) line = line.map((_, i) => (line[Math.max(0, i - 1)] + line[i] * 2 + line[Math.min(NSTRIP, i + 1)]) / 4);
    this.drape = line;
    // is there room to crawl in?
    let room = 0;
    let best = 0;
    for (let i = 0; i <= NSTRIP; i++) {
      const x = this.bx0 + i * sw;
      if (x >= lo && x <= hi && FLOOR - line[i] >= 118) {
        room += sw;
        best = Math.max(best, room);
      } else room = 0;
    }
    const tall = FLOOR - Math.min(...line);
    const ok = best >= 210 && tall >= 150;
    Audio.sfx('flip');
    this.strips.forEach((s) => s.destroy());
    this.strips = [];
    for (let i = 0; i < NSTRIP; i++) {
      const y = (line[i] + line[i + 1]) / 2 - 8;
      const hang = Math.min(190, FLOOR - y);
      const s = this.add.image(this.bx0 + i * sw, y - 420, key, `s${i}`).setOrigin(0, 0).setDepth(12).setDisplaySize(sw + 1, hang);
      this.tweens.add({ targets: s, y, duration: 420 + Math.abs(i - NSTRIP / 2) * 3, ease: 'Bounce.out', delay: 60 });
      this.strips.push(s);
    }
    this.time.delayedCall(950, () => {
      if (ok) return this.stands();
      // it slumps: say why
      Audio.sfx('nope');
      this.word(640, 240, tall < 150 ? 'Too low to crawl under!\nBuild something taller' : 'It sags in the middle!\nSpread the tall things apart,\nor prop up the middle', '#c8443a');
      this.strips.forEach((s, i) => this.tweens.add({ targets: s, y: FLOOR - 14, displayHeight: 16, duration: 500, delay: 500 + i * 4, ease: 'Quad.in' }));
      this.time.delayedCall(2300, () => {
        this.strips.forEach((s) => s.destroy());
        this.strips = [];
        this.showBuild();
      });
    });
  }

  private stands() {
    Audio.sfx('cheer');
    this.phase = 'decorate';
    // the shadowy inside, and the boys crawl in
    const sw = (this.bx1 - this.bx0) / NSTRIP;
    this.dark.clear().fillStyle(0x1c1226, 0.6).beginPath().moveTo(this.bx0 + 30, FLOOR);
    this.drape.forEach((y, i) => this.dark.lineTo(this.bx0 + i * sw, Math.min(FLOOR, y + 10)));
    this.dark.lineTo(this.bx1 - 30, FLOOR).closePath().fillPath();
    let mid = 0;
    let hi = 0;
    this.drape.forEach((y, i) => {
      const c = FLOOR - y;
      const x = this.bx0 + i * sw;
      if (c > hi && x > this.bx0 + 120 && x < this.bx1 - 120) {
        hi = c;
        mid = x;
      }
    });
    const T = this.textures;
    const kids: Phaser.GameObjects.Sprite[] = [];
    if (T.exists('kid')) kids.push(this.add.sprite(-80, FLOOR + 2, 'kid', 33).setOrigin(0.5, 1).setDepth(5.2));
    if (T.exists('toddler')) kids.push(this.add.sprite(-140, FLOOR + 2, 'toddler', 33).setOrigin(0.5, 1).setDepth(5.3));
    kids.forEach((k, i) => this.tweens.add({ targets: k, x: mid + (i ? -56 : 30), duration: 1300, ease: 'Sine.out', delay: i * 200 }));
    this.decor.push(...kids);
    for (let i = 0; i < 12; i++) {
      const s = this.add.image(mid + Phaser.Math.Between(-200, 200), FLOOR - hi - 20, 'p_star').setDepth(40);
      this.tweens.add({ targets: s, y: s.y - Phaser.Math.Between(40, 160), alpha: 0, angle: 360, duration: Phaser.Math.Between(600, 1200), onComplete: () => s.destroy() });
    }
    this.showDecorate();
  }

  private showDecorate() {
    this.clearUi();
    this.keep(paper(this, 900, 124, 0.6).setPosition(470, 76).setDepth(50));
    this.keep(this.add.text(640, 172, 'It stands! Pin up your treasures, then turn out the lights', { fontFamily: KID_FONT, fontSize: '28px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(60));
    const finds = COLLECTIBLES.filter((c) => Save.has(c.id) && this.textures.exists(`col_${c.id}`)).slice(0, 5).map((c) => `col_${c.id}`);
    const items = [...(this.textures.exists('ft_lights') ? ['ft_lights'] : []), ...(this.textures.exists('teddy') ? ['teddy'] : []), ...finds];
    const sw = (this.bx1 - this.bx0) / NSTRIP;
    items.forEach((key, k) => {
      const x = 96 + k * 126;
      const im = this.keep(this.add.image(x, 76, key).setDepth(52));
      im.setScale(Math.min(100 / im.width, 74 / im.height));
      const idx = this.nav.add(x, 76, 116, 100, () => {
        this.nav.remove(idx);
        im.setAlpha(0.25);
        Audio.sfx('pickup');
        if (key === 'ft_lights') {
          // fairy lights follow the top of the fort
          for (let i = 6; i < NSTRIP - 6; i += 5) {
            const col = [0xffd060, 0xff7a6a, 0x7ad0ff, 0x9af07a][(i / 5) % 4 | 0];
            const b = this.add.image(this.bx0 + i * sw, this.drape[i] + 16 + Math.sin(i) * 5, 'glow_soft').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(14).setDisplaySize(40, 40);
            const dot = this.add.circle(b.x, b.y, 4, col).setDepth(14.1);
            this.tweens.add({ targets: b, alpha: 0.5, duration: 500 + (i % 7) * 90, yoyo: true, repeat: -1 });
            this.decor.push(b, dot);
          }
          return;
        }
        const i = Phaser.Math.Clamp(Math.round(NSTRIP * (0.16 + 0.68 * ((this.decor.length * 0.37) % 1))), 4, NSTRIP - 4);
        const px = this.bx0 + i * sw;
        const py = this.drape[i] + 70;
        const line = this.add.rectangle(px, this.drape[i] + 30, 2, 60, 0x5a4636, 0.8).setDepth(13);
        const o = this.add.image(px, py, key).setDepth(13.5);
        o.setScale(54 / Math.max(o.width, o.height));
        this.tweens.add({ targets: o, angle: { from: -10, to: 10 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.decor.push(line, o);
      });
    });
    this.pill(1090, 56, 'Lights out!', () => this.showtime(), 0xfff0a8, 0.72);
    this.pill(1008, 114, 'Rebuild', () => this.reset(), 0xffffff, 0.55);
    this.pill(1188, 114, 'Done', () => this.leave(), 0xffffff, 0.55);
    this.nav.onBack = () => this.leave();
  }
  private reset() {
    this.strips.forEach((s) => s.destroy());
    this.strips = [];
    this.decor.forEach((o) => o.destroy());
    this.decor = [];
    this.dark.clear();
    this.night?.destroy();
    this.night = undefined;
    this.showBuild();
  }

  // ------------------------------------------------------------ the shadow show
  private showtime() {
    this.phase = 'show';
    this.shown = 0;
    this.clearUi();
    Audio.sfx('select');
    this.night = this.add.rectangle(640, 360, 1280, 720, 0x0a0820, 0).setDepth(11);
    this.tweens.add({ targets: this.night, fillAlpha: 0.8, duration: 900 });
    // the flashlight inside turns the blanket into a glowing screen
    this.time.delayedCall(900, () => {
      Audio.sfx('star');
      this.strips.forEach((s) => s.setTint(0xfff0c8));
      const cx = (this.bx0 + this.bx1) / 2;
      const top = Math.min(...this.drape);
      const g = this.add.image(cx, top + 90, 'glow_soft').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe2a0).setDepth(12.5).setDisplaySize(this.bx1 - this.bx0 + 60, 380).setAlpha(0);
      this.tweens.add({ targets: g, alpha: 0.75, duration: 500 });
      this.tweens.add({ targets: g, scaleX: g.scaleX * 1.04, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 500 });
      this.decor.push(g);
      this.puppetButtons();
    });
  }

  private puppetButtons() {
    this.clearUi();
    const pool = Phaser.Utils.Array.Shuffle(PUPPETS.filter((p) => this.textures.exists(p.tex) && (!p.need || Save.flag(p.need)))).slice(0, 4);
    this.keep(this.add.text(640, 40, this.shown ? 'Who is next?' : 'Shadow show! Pick a puppet', { fontFamily: KID_FONT, fontSize: '34px', color: '#fff0c8' }).setOrigin(0.5).setDepth(60));
    pool.forEach((p, k) => {
      const x = 640 - ((pool.length - 1) * 150) / 2 + k * 150;
      this.keep(this.add.image(x, 640, 'ui_btn').setDepth(62).setDisplaySize(124, 124));
      const im = this.keep(this.add.image(x, 640, p.tex, p.frame).setDepth(63).setTintFill(0x2a1830));
      im.setScale(84 / Math.max(im.width, im.height));
      this.nav.add(x, 640, 130, 130, () => this.puppet(p));
    });
    this.pill(1188, 42, 'Done', () => this.leave(), 0xffffff, 0.55);
    if (this.shown >= 3) this.pill(1008, 42, 'Rebuild', () => this.reset(), 0xffffff, 0.55);
    this.nav.onBack = () => this.leave();
  }

  private puppet(p: (typeof PUPPETS)[number]) {
    Audio.sfx(p.sfx);
    const sw = (this.bx1 - this.bx0) / NSTRIP;
    const yAt = (x: number) => this.drape[Phaser.Math.Clamp(Math.round((x - this.bx0) / sw), 0, NSTRIP)];
    const x0 = this.bx0 + (this.bx1 - this.bx0) * 0.27;
    const x1 = this.bx1 - (this.bx1 - this.bx0) * 0.27;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const from = dir > 0 ? x0 : x1;
    const to = dir > 0 ? x1 : x0;
    const s = this.add.image(from, 0, p.tex, p.frame).setTintFill(0x241428).setAlpha(0).setDepth(13.8).setFlipX(dir < 0);
    s.setScale(Math.min(p.size * 0.8, (x1 - x0) * 0.5) / s.width);
    const base = (x: number) => yAt(x) + (p.fly ? 70 : 178 - 12) - (p.fly ? 0 : s.displayHeight / 2);
    s.y = base(from);
    this.tweens.add({ targets: s, alpha: 0.9, duration: 250 });
    const ms = 3200;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ms,
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        const x = from + (to - from) * t;
        const hop = p.fly ? Math.sin(t * Math.PI * 4) * 16 : -Math.abs(Math.sin(t * Math.PI * 5)) * 22;
        s.setPosition(x, base(x) + hop).setAngle(Math.sin(t * Math.PI * 6) * (p.fly ? 5 : 3));
      },
      onComplete: () => this.tweens.add({ targets: s, alpha: 0, duration: 300, onComplete: () => s.destroy() }),
    });
    this.shown++;
    if (this.shown === 3) {
      this.time.delayedCall(ms, () => {
        Audio.sfx('cheer');
        if (Save.sticker('fort')) this.game.events.emit('toast', { icon: 'stk_fort', text: 'Fort Builder', sub: 'New sticker!' });
      });
    }
    this.time.delayedCall(700, () => this.phase === 'show' && this.puppetButtons());
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('House', { from: 'fort', x: 1010 });
  }

  update() {
    this.nav.update();
  }
}
