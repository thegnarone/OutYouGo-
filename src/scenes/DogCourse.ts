// Yard mini game: the dog obstacle course. First lay the course out from the gear pile, then
// lead the dog through it with a biscuit. Every obstacle wants something different from the
// hand holding the treat (fast, slow, low, a wiggle, a pause), and now and then he gets the
// zoomies and tears through the lot.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { dogOrigin } from '../art/characters';
import { mirrorStrip } from '../art/painted';
import { label, MenuNav, pillButton, KID_FONT, ensureCrayon, paper } from '../ui/widgets';

const GY = 610;
const S = 1.05;
const WW = 2460;
const SLOTS = [600, 950, 1300, 1650, 2000];
const START_X = 250;
const FLAG_X = 2330;

type Kind = 'hurdle' | 'hoop' | 'tunnel' | 'seesaw' | 'poles' | 'table';
const KINDS: Record<Kind, { tex: string; w: number; tip: string; name: string }> = {
  hurdle: { tex: 'ag_hurdle', w: 120, tip: 'fast!', name: 'Jump' },
  hoop: { tex: 'ag_hoop', w: 84, tip: 'fast!', name: 'Hoop' },
  tunnel: { tex: 'ag_tunnel', w: 250, tip: 'treat low', name: 'Tunnel' },
  seesaw: { tex: 'ag_plank', w: 250, tip: 'slowly...', name: 'Seesaw' },
  poles: { tex: 'ag_poles', w: 240, tip: 'wiggle!', name: 'Weave' },
  table: { tex: 'ag_table', w: 140, tip: 'stay...', name: 'Table' },
};
const ORDER: Kind[] = ['hurdle', 'hoop', 'tunnel', 'seesaw', 'poles', 'table'];

interface Piece {
  kind: Kind;
  x: number;
  img: Phaser.GameObjects.Image;
  extra: Phaser.GameObjects.GameObject[];
  tip?: Phaser.GameObjects.Text;
  state: 'wait' | 'in' | 'ok' | 'miss';
  good: boolean;
  wiggles: number;
  still: number;
}

export class DogCourse extends Phaser.Scene {
  private nav!: MenuNav;
  private phase: 'build' | 'run' | 'done' = 'build';
  private course: (Piece | null)[] = [];
  private ui: Phaser.GameObjects.GameObject[] = [];
  private dog!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private treat!: Phaser.GameObjects.Image;
  private tex = 'dog';
  private dx = START_X;
  private vx = 0;
  private hop = 0;
  private hopT = 0;
  private hopH = 0;
  private hopMs = 400;
  private lift = 0;
  private anim = '';
  private tx = 300;
  private ty = GY - 120;
  private lastTy = 0;
  private wigDir = 0;
  private wigFrom = 0;
  private zoomUntil = 0;
  private zoomAt = 0;
  private zoomDir = 1;
  private stunUntil = 0;
  private bored = 0;
  private startAt = 0;
  private stars = 0;
  private timeText!: Phaser.GameObjects.Text;
  private facing = 1;

  constructor() {
    super('DogCourse');
  }

  create() {
    this.course = SLOTS.map(() => null);
    this.ui = [];
    this.phase = 'build';
    this.game.registry.set('modal', true);
    Audio.setMood('dogs');
    ensureCrayon(this);
    this.cameras.main.fadeIn(400, 246, 236, 217);
    const T = this.textures;

    // ---- the lawn, the same painting as the yard
    this.add.image(640, 360, 'sky_day').setDepth(-100).setDisplaySize(1300, 740).setScrollFactor(0);
    this.cameras.main.setBounds(0, 0, WW, 720);
    this.camX = 0;
    if (T.exists('ai_far') && T.exists('ai_fence')) {
      const FS = 0.7;
      mirrorStrip(this, 'ai_far', -300, 1900, GY - 60 - 672, -90, 0.3, 1, false);
      mirrorStrip(this, 'ai_fence', -300, WW + 300, GY - 29 - 314 * FS, -70, 1, FS);
      mirrorStrip(this, 'ai_lawn', -300, WW + 300, GY - 29 - 314 * FS + 430 * FS - 72, -69);
    } else this.add.rectangle(WW / 2, GY + 80, WW, 260, 0x6fa35a).setDepth(-69);
    if (T.exists('ag_flag')) this.add.image(FLAG_X, GY + 4, 'ag_flag').setOrigin(0.8, 1).setDepth(4).setScale(1.3);
    // the boys watch from the start
    if (T.exists('kid')) this.add.sprite(120, GY + 2, 'kid', 0).setOrigin(0.5, 1).setDepth(6).setTint(0xfffaf0, 0xfffaf0, 0xf2e6d2, 0xf2e6d2);
    if (T.exists('toddler')) this.add.sprite(56, GY + 2, 'toddler', 0).setOrigin(0.5, 1).setDepth(6).setTint(0xfffaf0, 0xfffaf0, 0xf2e6d2, 0xf2e6d2);

    // ---- the dog
    this.tex = 'dog';
    this.shadow = this.add.ellipse(START_X, GY + 2, 150, 22, 0x1e1a30, 0.4).setDepth(8);
    this.dog = this.add.sprite(START_X, GY, this.tex, 0).setDepth(10).setScale(S);
    const [ox, oy] = dogOrigin(this, this.tex);
    this.dog.setOrigin(ox, oy);
    this.dog.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.calm());
    this.setAnim('sit');
    this.treat = this.add.image(0, 0, T.exists('itm_treat') ? 'itm_treat' : 'ui_star').setDepth(30).setVisible(false);
    this.treat.setScale(64 / this.treat.width);
    this.timeText = this.add.text(640, 40, '', { fontFamily: KID_FONT, fontSize: '34px', color: '#4a3a6a' }).setOrigin(0.5).setDepth(60).setScrollFactor(0);

    this.nav = new MenuNav(this, 70);
    (this.nav as any).ring.setScrollFactor(0);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.aim(p));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.aim(p));
    this.showBuild();
  }

  private aim(p: Phaser.Input.Pointer) {
    if (this.phase !== 'run' || p.y < 90) return;
    this.tx = Phaser.Math.Clamp(p.worldX, 30, WW - 30);
    this.ty = Phaser.Math.Clamp(p.y - 40, GY - 400, GY - 16);
  }

  private setAnim(a: string) {
    if (this.anim === a) return;
    this.anim = a;
    const key = `${this.tex}_${a}`;
    if (this.anims.exists(key)) this.dog.play(key, true);
  }

  // ------------------------------------------------------------ laying out the course
  private camX = 0;
  private keep<T extends Phaser.GameObjects.GameObject>(o: T, fixed = true) {
    this.ui.push(o);
    if (fixed) (o as any).setScrollFactor?.(0);
    return o;
  }
  /** a button that stays put while the lawn scrolls */
  private tap(x: number, y: number, w: number, h: number, cb: () => void) {
    const i = this.nav.add(x, y, w, h, cb);
    this.nav.items[i].zone.setScrollFactor(0);
    return i;
  }
  private pill(x: number, y: number, text: string, cb: () => void, tint = 0xffffff, scale = 0.6) {
    const o = pillButton(this, this.nav, x, y, text, cb, tint, scale);
    this.nav.items[this.nav.items.length - 1].zone.setScrollFactor(0);
    o.forEach((q) => (this.keep(q as Phaser.GameObjects.GameObject) as any).setDepth(64));
    return o;
  }
  private clearUi() {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.nav.clear();
  }

  private place(i: number, kind: Kind) {
    const K = KINDS[kind];
    const x = SLOTS[i];
    const extra: Phaser.GameObjects.GameObject[] = [];
    let img: Phaser.GameObjects.Image;
    if (kind === 'seesaw') {
      const g = this.add.graphics().setDepth(5);
      g.fillStyle(0x3a62b0, 1).fillTriangle(x - 30, GY + 2, x + 30, GY + 2, x, GY - 46);
      g.fillStyle(0x24407c, 1).fillTriangle(x - 2, GY + 2, x + 30, GY + 2, x, GY - 46);
      extra.push(g);
      img = this.add.image(x, GY - 52, K.tex).setDepth(9).setScale(0.88, 1).setAngle(-11);
    } else {
      img = this.add.image(x, GY + 6, K.tex).setOrigin(0.5, 1).setDepth(kind === 'tunnel' ? 12 : kind === 'poles' ? 11 : kind === 'table' ? 7 : 9).setScale(kind === 'hoop' ? 1.25 : kind === 'tunnel' ? 0.86 : kind === 'poles' ? 0.9 : kind === 'hurdle' ? 1.45 : 1);
      img.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.phase === 'build' && this.takeAway(i));
    }
    img.setAlpha(0);
    this.tweens.add({ targets: img, alpha: 1, duration: 180 });
    if (kind !== 'seesaw') this.tweens.add({ targets: img, y: { from: GY - 60, to: GY + 6 }, duration: 320, ease: 'Bounce.out' });
    Audio.sfx('bonk');
    this.course[i] = { kind, x, img, extra, state: 'wait', good: false, wiggles: 0, still: 0 };
  }
  private takeAway(i: number) {
    this.unplace(i);
    Audio.sfx('select');
    this.buildChanged?.();
  }
  private buildChanged?: () => void;
  private unplace(i: number) {
    const p = this.course[i];
    if (!p) return;
    p.img.destroy();
    p.extra.forEach((e) => e.destroy());
    p.tip?.destroy();
    this.course[i] = null;
  }

  private showBuild() {
    this.phase = 'build';
    this.clearUi();
    this.treat.setVisible(false);
    this.timeText.setText('');
    this.dx = START_X;
    this.vx = 0;
    this.hop = 0;
    this.lift = 0;
    this.dog.setAlpha(1).setFlipX(false).setAngle(0);
    this.setAnim('sit');
    this.course.forEach((p) => {
      if (!p) return;
      p.state = 'wait';
      p.tip?.destroy();
      p.tip = undefined;
      if (p.kind !== 'seesaw') p.img.setAngle(0);
      else p.img.setAngle(-11);
    });
    this.keep(this.add.text(640, 40, 'Build a course for the dog!', { fontFamily: KID_FONT, fontSize: '40px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 8 }).setOrigin(0.5).setDepth(60));
    // numbered spots on the grass
    const marks = this.keep(this.add.graphics().setDepth(3), false);
    let go: Phaser.GameObjects.GameObject[] = [];
    const redraw = () => {
      marks.clear();
      SLOTS.forEach((x, i) => {
        if (this.course[i]) return;
        marks.lineStyle(5, 0xfffaf0, 0.85);
        for (let a = 0; a < 12; a += 2) {
          marks.beginPath();
          marks.arc(x, GY + 4, 84, (a / 12) * Math.PI * 2, ((a + 1) / 12) * Math.PI * 2);
          marks.strokePath();
        }
      });
      // not ready yet: greyed, but still clearly a Go! button
      go.forEach((o, n) => (o as any).setAlpha(this.count() >= 2 ? 1 : n ? 0.75 : 0.55));
    };
    this.buildChanged = redraw;
    SLOTS.forEach((x, i) => this.keep(this.add.text(x, GY + 46, `${i + 1}`, { fontFamily: KID_FONT, fontSize: '34px', color: '#fffaf0' }).setOrigin(0.5).setDepth(3).setAlpha(0.9), false));
    // the gear tray
    this.keep(paper(this, 880, 118, 0.6).setPosition(480, 140).setDepth(50));
    ORDER.forEach((kind, k) => {
      const x = 110 + k * 148;
      const K = KINDS[kind];
      const im = this.keep(this.add.image(x, 130, K.tex).setDepth(52));
      im.setScale(Math.min(110 / im.width, 62 / im.height));
      this.keep(label(this, x, 175, K.name, 25, '#6b5544', { fontFamily: KID_FONT }).setDepth(52));
      this.tap(x, 140, 136, 104, () => {
        const i = this.course.findIndex((p) => !p);
        if (i < 0) return Audio.sfx('nope');
        this.place(i, kind);
        redraw();
      });
    });
    go = this.pill(1090, 116, 'Go!', () => (this.count() >= 2 ? this.startRun() : Audio.sfx('nope')), 0xfff0a8, 0.9);
    this.pill(1182, 178, 'Surprise', () => {
      SLOTS.forEach((_, i) => this.unplace(i));
      const pool = Phaser.Utils.Array.Shuffle([...ORDER]);
      SLOTS.forEach((_, i) => this.place(i, pool[i]));
      redraw();
    }, 0xffffff, 0.6);
    this.pill(1182, 230, 'Done', () => this.leave(), 0xffffff, 0.6);
    redraw();
    this.nav.onBack = () => this.leave();
  }
  private count() {
    return this.course.filter(Boolean).length;
  }

  // ------------------------------------------------------------ the run
  private startRun() {
    this.clearUi();
    this.phase = 'run';
    this.stars = 0;
    this.dx = START_X;
    this.tx = START_X + 200;
    this.ty = GY - 150;
    this.startAt = 0;
    this.bored = 0;
    this.zoomUntil = 0;
    // the zoomies strike once somewhere in a longer course
    this.zoomAt = this.count() >= 4 && Math.random() < 0.7 ? Phaser.Math.Between(900, 1700) : 0;
    this.treat.setVisible(true);
    this.course.forEach((p) => {
      if (!p) return;
      p.state = 'wait';
      p.good = false;
      p.tip = this.add.text(p.x, GY - (p.kind === 'hoop' ? 270 : 190), KINDS[p.kind].tip, { fontFamily: KID_FONT, fontSize: '28px', color: '#4a3a6a', backgroundColor: '#fff6dc', padding: { x: 8, y: 2 } }).setOrigin(0.5).setDepth(40).setAngle(Phaser.Math.Between(-4, 4));
    });
    const hint = this.keep(paper(this, 620, 60, 0.5).setPosition(640, 104).setDepth(60));
    const ht = this.keep(label(this, 640, 104, 'Hold the biscuit out in front of him and lead the way', 24, '#5a4636', { fontFamily: KID_FONT }).setDepth(61));
    this.time.delayedCall(4200, () => this.tweens.add({ targets: [hint, ht], alpha: 0, duration: 400 }));
    this.pill(1170, 48, 'Change', () => this.showBuild(), 0xffffff, 0.62);
    this.nav.onBack = () => this.showBuild();
    Audio.sfx('bark');
  }

  private pop(x: number, y: number, text: string, color = '#e8782a') {
    const z = this.add.text(x, y, text, { fontFamily: KID_FONT, fontSize: '32px', color, stroke: '#fffaf0', strokeThickness: 6 }).setOrigin(0.5).setDepth(45);
    this.tweens.add({ targets: z, y: y - 60, alpha: 0, duration: 900, onComplete: () => z.destroy() });
  }
  private jump(h: number, ms: number) {
    this.hopT = 0.0001;
    this.hopH = h;
    this.hopMs = ms;
  }
  private clear(p: Piece) {
    p.state = 'ok';
    this.stars++;
    Audio.sfx('star');
    const st = this.add.image(p.x, GY - (p.kind === 'hoop' ? 270 : 190), 'ui_star').setDepth(44).setDisplaySize(20, 20);
    this.tweens.add({ targets: st, displayWidth: 84, displayHeight: 84, angle: 360, duration: 420, ease: 'Back.out' });
    p.tip?.destroy();
    p.tip = undefined;
    p.extra.push(st);
  }
  private miss(p: Piece, word: string) {
    p.state = 'miss';
    Audio.sfx('bonk');
    this.pop(p.x, GY - 190, word, '#c8443a');
    if (p.kind !== 'seesaw') this.tweens.add({ targets: p.img, angle: { from: -7, to: 7 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => p.img.setAngle(0) });
    p.tip?.setAlpha(0.5);
  }
  /** a tap on the dog: "Sit!" ends the zoomies early */
  private calm() {
    if (this.phase !== 'run' || this.time.now > this.zoomUntil) return;
    this.zoomUntil = 0;
    this.stunUntil = this.time.now + 700;
    this.setAnim('sit');
    this.pop(this.dx, GY - 170, 'Sit!', '#3a62b0');
    Audio.sfx('whistle');
  }

  private finish() {
    this.phase = 'done';
    this.treat.setVisible(false);
    this.setAnim('sit');
    Audio.sfx('cheer');
    const total = this.count();
    const secs = ((this.time.now - this.startAt) / 1000).toFixed(1);
    for (let i = 0; i < 14; i++) {
      const s = this.add.image(FLAG_X - 40, GY - 120, 'p_star').setDepth(46);
      this.tweens.add({ targets: s, x: s.x + Phaser.Math.Between(-260, 60), y: s.y + Phaser.Math.Between(-200, 120), alpha: 0, angle: 360, duration: Phaser.Math.Between(600, 1200), onComplete: () => s.destroy() });
    }
    this.time.delayedCall(700, () => {
      this.clearUi();
      this.keep(this.add.image(640, 330, 'panel').setScale(0.72, 0.62).setDepth(62));
      const perfect = this.stars === total;
      this.keep(this.add.text(640, 232, perfect ? 'Perfect run!' : this.stars >= total / 2 ? 'Good boy!' : 'What a goof!', { fontFamily: KID_FONT, fontSize: '50px', color: '#4a3a6a' }).setOrigin(0.5).setDepth(63));
      for (let i = 0; i < total; i++) {
        const st = this.keep(this.add.image(640 - ((total - 1) * 78) / 2 + i * 78, 318, 'ui_star').setDepth(63).setDisplaySize(74, 74));
        if (i >= this.stars) st.setTint(0x777777).setAlpha(0.35);
        else this.tweens.add({ targets: st, angle: { from: -8, to: 8 }, duration: 500, yoyo: true, repeat: -1, delay: i * 90 });
      }
      this.keep(label(this, 640, 386, `${secs} seconds`, 28, '#a07a52', { fontFamily: KID_FONT }).setDepth(63));
      if (perfect && total >= 5 && Save.sticker('agility')) this.game.events.emit('toast', { icon: 'stk_agility', text: 'Top Dog', sub: 'New sticker!' });
      this.pill(450, 452, 'Run again', () => this.startRun(), 0xfff0a8, 0.7);
      this.pill(680, 452, 'New course', () => this.showBuild(), 0xffffff, 0.7);
      this.pill(888, 452, 'Done', () => this.leave(), 0xffffff, 0.62);
      this.nav.onBack = () => this.leave();
    });
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('Yard', { from: 'course' });
  }

  update(_t: number, deltaMs: number) {
    this.nav.update();
    const dt = Math.min(0.033, deltaMs / 1000);
    const now = this.time.now;
    if (this.phase === 'run') {
      // keys move the biscuit too
      const p1 = controls.p1 as any;
      if (p1.left) this.tx -= 420 * dt;
      if (p1.right) this.tx += 420 * dt;
      if (p1.up || p1.jumpHeld) this.ty -= 380 * dt;
      if (p1.down) this.ty += 380 * dt;
      this.tx = Phaser.Math.Clamp(this.tx, 30, WW - 30);
      this.ty = Phaser.Math.Clamp(this.ty, GY - 400, GY - 16);
      this.treat.setPosition(this.tx, this.ty + Math.sin(now / 160) * 3).setAngle(Math.sin(now / 240) * 10);
      this.runDog(dt, now);
      if (this.startAt) this.timeText.setText(`${'★'.repeat(this.stars)}  ${((now - this.startAt) / 1000).toFixed(1)}`);
    }
    // jump arc
    if (this.hopT > 0) {
      this.hopT += (deltaMs / this.hopMs);
      this.hop = this.hopT >= 1 ? 0 : Math.sin(this.hopT * Math.PI) * this.hopH;
      if (this.hopT >= 1) this.hopT = 0;
    }
    // the camera keeps the dog a little left of the middle, or shows the next empty spot while building
    const next = this.course.findIndex((p) => !p);
    const want = this.phase === 'build' ? (next < 0 ? SLOTS[4] : SLOTS[next]) - 560 : this.dx - 480;
    this.camX += (Phaser.Math.Clamp(want, 0, WW - 1280) - this.camX) * Math.min(1, dt * 4);
    this.cameras.main.scrollX = this.camX;
    const y = GY - this.hop - this.lift;
    this.dog.setPosition(this.dx, y);
    this.shadow.setPosition(this.dx, GY + 2).setScale(1 - Math.min(0.5, (this.hop + this.lift) / 240)).setVisible(this.dog.alpha > 0.5);
  }

  private runDog(dt: number, now: number) {
    const zooming = now < this.zoomUntil;
    let want = 0;
    if (now < this.stunUntil) want = 0;
    else if (zooming) {
      if (this.dx > Math.min(FLAG_X - 120, this.camX + 1180)) this.zoomDir = -1;
      if (this.dx < Math.max(200, this.camX + 80)) this.zoomDir = 1;
      want = this.zoomDir * 820;
    } else {
      const d = this.tx - this.dx - this.facing * 40;
      const far = Math.abs(d) > 680;
      this.bored = far ? this.bored + dt : 0;
      if (Math.abs(d) < 26 || this.bored > 0.5) want = 0;
      else want = Math.sign(d) * Phaser.Math.Clamp(Math.abs(d) * 1.9, 110, 560);
      if (this.bored > 0.5 && this.bored - dt <= 0.5) this.pop(this.dx, GY - 120, '?', '#3a62b0');
    }
    this.vx += (want - this.vx) * Math.min(1, dt * (zooming ? 9 : 6));
    const sp = Math.abs(this.vx);
    if (sp > 12) this.facing = Math.sign(this.vx);
    if (!this.startAt && sp > 40) this.startAt = now;
    this.dx = Phaser.Math.Clamp(this.dx + this.vx * dt, 180, FLAG_X + 10);
    this.dog.setFlipX(this.facing < 0);
    if (now >= this.stunUntil || this.anim !== 'roll') {
      if (now < this.stunUntil) this.setAnim(this.anim === 'roll' ? 'roll' : 'sit');
      else this.setAnim(zooming ? 'zoom' : sp > 300 ? 'run' : sp > 30 ? 'walk' : this.bored > 0.5 ? 'sit' : 'idle');
    }
    // zoomies!
    if (this.zoomAt && !zooming && this.dx > this.zoomAt) {
      this.zoomAt = 0;
      this.zoomUntil = now + 2800;
      this.zoomDir = 1;
      Audio.sfx('bark');
      const z = this.add.text(640, 180, 'ZOOMIES!', { fontFamily: KID_FONT, fontSize: '76px', color: '#e8782a', stroke: '#fffaf0', strokeThickness: 10 }).setOrigin(0.5).setDepth(70).setScale(0.4).setScrollFactor(0);
      this.tweens.add({ targets: z, scale: 1, duration: 300, ease: 'Back.out' });
      this.tweens.add({ targets: z, alpha: 0, delay: 1700, duration: 500, onComplete: () => z.destroy() });
      const tip = this.add.text(640, 246, 'Tap him to say "Sit!"', { fontFamily: KID_FONT, fontSize: '28px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 6 }).setOrigin(0.5).setDepth(70).setScrollFactor(0);
      this.tweens.add({ targets: tip, alpha: 0, delay: 2000, duration: 500, onComplete: () => tip.destroy() });
    }
    // treat wiggles (up and down), for the weave poles
    const dy = this.ty - this.lastTy;
    this.lastTy = this.ty;
    if (Math.abs(this.ty - this.wigFrom) > 26) {
      const dir = Math.sign(this.ty - this.wigFrom);
      if (dir !== this.wigDir) {
        this.wigDir = dir;
        this.course.forEach((p) => p && p.state === 'in' && p.kind === 'poles' && p.wiggles++);
      }
      this.wigFrom = this.ty;
    }
    void dy;

    // ---- the obstacles
    this.lift = 0;
    let inTunnel = false;
    let depth = 10;
    for (const p of this.course) {
      if (!p) continue;
      const K = KINDS[p.kind];
      const rel = this.dx - p.x;
      const inside = Math.abs(rel) < K.w / 2;
      if (zooming) {
        // he barges through everything; whatever he hits is left wobbling
        if (inside && p.kind !== 'seesaw' && !this.tweens.isTweening(p.img)) {
          this.tweens.add({ targets: p.img, angle: { from: -9, to: 9 }, duration: 70, yoyo: true, repeat: 4, onComplete: () => p.img.setAngle(0) });
          Audio.sfx('bonk');
        }
        if (inside && (p.kind === 'hurdle' || p.kind === 'hoop') && this.hopT === 0) this.jump(100, 300);
        continue;
      }
      const lead = K.w / 2 + 60;
      if (p.state === 'wait' && this.vx > 0 && rel > -lead && rel < -K.w / 2 + 10) {
        // arriving: is the hand doing the right thing?
        p.state = 'in';
        p.wiggles = 0;
        p.still = 0;
        if (p.kind === 'hurdle' || p.kind === 'hoop') {
          p.good = sp > 300;
          if (p.good) {
            this.jump(p.kind === 'hoop' ? 150 : 120, 470);
            Audio.sfx('jump');
          }
        } else if (p.kind === 'tunnel') {
          p.good = this.ty > GY - 120;
          if (!p.good) this.jump(150, 640);
        } else if (p.kind === 'seesaw') p.good = true;
        else p.good = false;
      }
      if (p.state === 'in') {
        if (p.kind === 'tunnel' && p.good && inside) inTunnel = true;
        if (p.kind === 'seesaw' && inside) {
          const k = Phaser.Math.Clamp(rel / (K.w / 2), -1, 1);
          if (p.good && sp > 350 && k < 0.2) p.good = false;
          if (p.good) {
            p.img.setAngle(Phaser.Math.Linear(p.img.angle, k > 0 ? 11 : -11, 0.12));
            this.lift = 52 + Math.sin(Phaser.Math.DegToRad(p.img.angle)) * rel;
          } else if (k > -0.6 && now > this.stunUntil) {
            // too fast: the plank slams down and he tumbles off
            p.img.setAngle(11);
            this.miss(p, 'Whoa!');
            this.setAnim('roll');
            this.anim = 'roll';
            this.stunUntil = now + 800;
            this.vx = 80;
          }
        }
        if (p.kind === 'poles' && inside) depth = Math.sin(rel / 20) > 0 ? 12 : 10;
        if (p.kind === 'table' && inside) {
          this.lift = 58;
          p.still = sp < 26 ? p.still + dt : 0;
          if (p.still > 0.9 && !p.good) {
            p.good = true;
            this.setAnim('sit');
            this.clear(p);
          }
        }
        if (rel > K.w / 2 + 8 || rel < -lead - 20) {
          // out the far side (or he backed off)
          if (rel < 0) p.state = 'wait';
          else if (p.kind === 'poles') (p.wiggles >= 3 ? this.clear(p) : this.miss(p, 'Clonk!'));
          else if (p.kind === 'table') {
            if (!p.good) this.miss(p, 'Wait!');
          } else if (p.good) this.clear(p);
          else if (p.state === 'in') this.miss(p, p.kind === 'tunnel' ? 'Over the top!' : p.kind === 'seesaw' ? 'Whoa!' : 'Too slow!');
        }
      }
    }
    this.dog.setAlpha(inTunnel ? 0 : 1).setDepth(depth);
    if (this.dx >= FLAG_X - 30 && !zooming) this.finish();
  }
}
