// House mini game 1: pancake flipping. One button. Watch the pancake turn golden, flip it,
// cook the other side, and stack it on the plate. There is no way to fail: gooey ones go
// back in the pan and crispy ones still count (somebody likes them that way).
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, title, MenuNav, pillButton, bubble, KID_FONT } from '../ui/widgets';

const PAN = { x: 560, y: 470 };
const MAX_LEVEL = 5;
/** Each level: more pancakes, they cook faster, the golden window is narrower, and from
 *  level 4 the meter no longer marks the golden zone, so you judge by colour. */
const LEVELS = [
  null,
  { total: 5, cook: 4200, lo: 0.42, hi: 0.86, zone: true },
  { total: 6, cook: 3300, lo: 0.48, hi: 0.82, zone: true },
  { total: 7, cook: 2600, lo: 0.52, hi: 0.78, zone: true },
  { total: 8, cook: 2100, lo: 0.55, hi: 0.75, zone: false },
  { total: 10, cook: 1700, lo: 0.58, hi: 0.72, zone: false },
];
let TOTAL = 5;
let COOK_MS = 4200;
let LO = 0.42;
let HI = 0.86;

export class Pancakes extends Phaser.Scene {
  private cake!: Phaser.GameObjects.Image;
  private cook = 0;
  private side = 0;
  private state: 'cooking' | 'air' | 'done' = 'cooking';
  private made = 0;
  private golden = 0;
  private stack: Phaser.GameObjects.Image[] = [];
  private meter!: Phaser.GameObjects.Graphics;
  private counter!: Phaser.GameObjects.Text;
  private returnX = 2160;
  private nav?: MenuNav;
  private lastSizzle = 0;
  private steam!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('Pancakes');
  }

  private level = 1;

  create(data: { x?: number; level?: number }) {
    this.returnX = data?.x ?? 2160;
    this.level = Phaser.Math.Clamp(data?.level ?? Save.level('pancakes'), 1, MAX_LEVEL);
    const L = LEVELS[this.level]!;
    TOTAL = L.total;
    COOK_MS = L.cook;
    LO = L.lo;
    HI = L.hi;
    this.made = 0;
    this.golden = 0;
    this.stack = [];
    this.nav = undefined;
    this.game.registry.set('modal', true);
    Audio.setMood('kitchen');
    this.cameras.main.fadeIn(400, 246, 236, 217);

    if (this.textures.exists('pk_bg')) this.add.image(575, 330, 'pk_bg').setDisplaySize(1460, 821);
    else {
      this.add.tileSprite(640, 250, 1280, 512, 'house_wall');
      this.add.image(250, 250, 'window').setScale(1.3);
      this.add.image(640, 600, 'stove_close').setOrigin(0.5, 0.5);
    }
    this.add.image(PAN.x, PAN.y + 62, 'flame').setScale(1.5, 0.8).setAlpha(0.75).setDepth(4);
    this.add.image(PAN.x + 70, PAN.y, 'pan').setDepth(5);
    this.add.image(1090, 598, 'plate').setDepth(4);
    this.add.text(640, 64, `Pancake Flip  ·  Level ${this.level}`, { fontFamily: KID_FONT, fontSize: '58px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 10 }).setOrigin(0.5).setDepth(9);
    this.add.text(640, 122, controls.touchSeen ? 'Tap to flip when it turns golden!' : 'Flip when it turns golden!  (Space or tap)', { fontFamily: KID_FONT, fontSize: '30px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(9);
    this.counter = this.add.text(1090, 668, '', { fontFamily: KID_FONT, fontSize: '36px', color: '#4a3a6a', stroke: '#fffaf0', strokeThickness: 7 }).setOrigin(0.5).setDepth(9);
    this.meter = this.add.graphics().setDepth(6);
    this.steam = this.add.particles(0, 0, 'p_dust', { x: { min: PAN.x - 80, max: PAN.x + 80 }, y: PAN.y - 30, speedY: { min: -70, max: -30 }, lifespan: 1300, scale: { start: 0.3, end: 1 }, alpha: { start: 0.35, end: 0 }, frequency: 260 }).setDepth(7);

    const kid = this.add.sprite(170, 640, 'kid').setOrigin(0.5, 164 / 176).setScale(2.2).play('kid_idle').setDepth(8);
    const tod = this.add.sprite(60, 648, 'toddler').setOrigin(0.5, 118 / 128).setScale(2.2).play('toddler_idle').setDepth(8);
    this.data.set('kids', [kid, tod]);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => p.y > 150 && this.press());
    this.newCake();
  }

  private newCake() {
    this.cook = 0;
    this.side = 0;
    this.state = 'cooking';
    this.cake = this.add.image(PAN.x, PAN.y - 150, 'pancake').setDepth(6).setScale(0.3).setAlpha(0);
    this.tweens.add({ targets: this.cake, y: PAN.y - 12, scale: 1, alpha: 1, duration: 420, ease: 'Bounce.out' });
    this.counter.setText(`${this.made} of ${TOTAL}`);
  }

  private tintFor(c: number) {
    const stops = [0xfff6e0, 0xf3d79a, 0xdba659, 0xb5793a, 0x7a5230];
    const t = Phaser.Math.Clamp(c, 0, 1.3) / 1.3 * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(t));
    const a = Phaser.Display.Color.ValueToColor(stops[i]);
    const b = Phaser.Display.Color.ValueToColor(stops[i + 1]);
    const m = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, 100, (t - i) * 100);
    return Phaser.Display.Color.GetColor(m.r, m.g, m.b);
  }

  private press() {
    if (this.state !== 'cooking') return;
    const say = (text: string) => bubble(this, PAN.x, PAN.y - 190, text, 1100).setDepth(20);
    if (this.cook < LO) {
      Audio.sfx('nope');
      say('Still gooey! Wait a bit...');
      this.tweens.add({ targets: this.cake, scaleX: 1.08, duration: 90, yoyo: true, repeat: 1 });
      return;
    }
    const good = this.cook <= HI;
    if (good) this.golden++;
    say(good ? 'Golden!' : 'Extra crispy!');
    this.flip(good);
  }

  private flip(good: boolean) {
    this.state = 'air';
    Audio.sfx('flip');
    const kids = this.data.get('kids') as Phaser.GameObjects.Sprite[];
    kids[0].play('kid_cheer');
    this.time.delayedCall(700, () => kids[0].play('kid_idle'));
    const cake = this.cake;
    const cooked = this.tintFor(this.cook);
    if (this.side === 0) {
      // up, over, and back into the pan to cook the other side
      this.tweens.add({ targets: cake, y: PAN.y - 300, duration: 420, ease: 'Quad.out', yoyo: true, hold: 60 });
      this.tweens.add({
        targets: cake,
        scaleY: { from: 1, to: -1 },
        duration: 450,
        delay: 200,
        onComplete: () => {
          cake.setScale(1, 1);
          cake.setData('top', cooked);
          this.side = 1;
          this.cook = 0;
          this.state = 'cooking';
          if (good) this.add.particles(PAN.x, PAN.y - 20, 'p_star', { speed: { min: 60, max: 180 }, lifespan: 600, scale: { start: 1, end: 0 }, emitting: false }).setDepth(9).explode(8);
        },
      });
    } else {
      // onto the stack
      const y = 582 - this.made * 20;
      this.tweens.add({ targets: cake, x: 1090, duration: 700, ease: 'Sine.inOut' });
      this.tweens.add({ targets: cake, y: PAN.y - 280, duration: 350, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: cake, y, duration: 350, ease: 'Bounce.out' }) });
      this.tweens.add({ targets: cake, scaleX: 0.92, scaleY: 0.8, duration: 700 });
      cake.setTint(cooked).setDepth(10 + this.made);
      this.stack.push(cake);
      this.made++;
      this.counter.setText(`${this.made} of ${TOTAL}`);
      this.time.delayedCall(800, () => (this.made >= TOTAL ? this.finish() : this.newCake()));
    }
  }

  private finish() {
    this.state = 'done';
    this.steam.stop();
    Audio.sfx('cheer');
    const kids = this.data.get('kids') as Phaser.GameObjects.Sprite[];
    kids[0].play('kid_cheer');
    kids[1].play('toddler_cheer');
    const butter = this.add.rectangle(1090, 582 - TOTAL * 20 - 14, 34, 16, 0xf6e08a).setDepth(30).setStrokeStyle(2, 0xd9b46a);
    this.tweens.add({ targets: butter, y: butter.y + 8, duration: 300, ease: 'Bounce.out' });
    const first = Save.sticker('pancakes');
    if (first) this.game.events.emit('toast', { icon: 'stk_pancakes', text: 'Pancake Pro', sub: 'New sticker!' });
    const msg = this.golden >= TOTAL * 2 ? 'Every flip was golden!' : this.golden >= TOTAL ? 'A lovely golden stack!' : 'A tall, tasty stack!';
    // level up when at least two thirds of the flips were golden
    const earned = this.golden >= Math.ceil(TOTAL * 2 * 0.66) && this.level < MAX_LEVEL;
    if (earned) Save.levelUp('pancakes', this.level, MAX_LEVEL);
    this.time.delayedCall(900, () => {
      this.add.image(640, 330, 'panel').setScale(0.62, 0.5).setDepth(40);
      title(this, 640, 250, 'Yum!', 56).setDepth(41);
      label(this, 640, 312, earned ? `${msg}  Level ${this.level + 1} unlocked!` : this.level < MAX_LEVEL ? `${msg}  Get ${Math.ceil(TOTAL * 2 * 0.66)} golden flips to level up.` : msg, 26, '#6b5544', { wordWrap: { width: 640 } }).setDepth(41);
      this.nav = new MenuNav(this, 60);
      const again = pillButton(this, this.nav, 510, 400, earned ? `Level ${this.level + 1}` : 'Again', () => this.scene.restart({ x: this.returnX, level: earned ? this.level + 1 : this.level }), 0xffffff, 0.7);
      const done = pillButton(this, this.nav, 770, 400, 'Done', () => this.leave(), 0xf6e7b8, 0.7);
      [...again, ...done].forEach((o) => (o as any).setDepth(42));
      this.nav.focus(1);
      this.nav.onBack = () => this.leave();
    });
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('House', { x: this.returnX, msg: 'Mmm, pancakes!\nSave one for me.' });
  }

  update(time: number, delta: number) {
    if (this.nav) {
      this.nav.update();
      return;
    }
    if (controls.p1.back) {
      this.leave();
      return;
    }
    if (this.state === 'cooking') {
      this.cook += delta / COOK_MS;
      const top = this.cake.getData('top');
      // side 0 shows the raw top; side 1 shows the cooked side facing up
      this.cake.setTint(this.side === 0 ? this.tintFor(this.cook * 0.35) : top ?? 0xffffff);
      if (time - this.lastSizzle > 520) {
        this.lastSizzle = time;
        Audio.sfx('sizzle');
      }
      if (this.cook > 1.25) {
        bubble(this, PAN.x, PAN.y - 190, 'Whoops! Flip!', 900).setDepth(20);
        this.flip(false);
      }
      if (controls.action()) this.press();
    }
    // golden-ness meter: a soft arc that fills, with the golden zone marked
    const g = this.meter;
    g.clear();
    if (this.state === 'cooking') {
      const x = PAN.x - 140;
      const y = PAN.y - 110;
      const w = 280;
      g.fillStyle(0xfffaf0, 0.85);
      g.fillRoundedRect(x - 6, y - 6, w + 12, 30, 15);
      g.fillStyle(0xf3d79a, 1);
      g.fillRoundedRect(x, y, w, 18, 9);
      g.fillStyle(0xdba659, 1);
      if (LEVELS[this.level]!.zone) {
        g.fillRect(x + w * (LO / 1.25), y, w * ((HI - LO) / 1.25), 18);
        g.fillStyle(0x8a5a36, 0.55);
        g.fillRoundedRect(x + w * (HI / 1.25), y, w * (1 - HI / 1.25), 18, { tl: 0, bl: 0, tr: 9, br: 9 } as any);
      }
      const mx = x + w * Phaser.Math.Clamp(this.cook / 1.25, 0, 1);
      g.fillStyle(0x5a4636, 1);
      g.fillTriangle(mx - 9, y - 12, mx + 9, y - 12, mx, y + 4);
      g.fillStyle(0xfffaf0, 1);
      g.fillCircle(mx, y + 9, 6);
    }
  }
}
