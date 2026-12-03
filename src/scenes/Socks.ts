// House mini game 2: sock matching. Pairs are scattered on the rug. Pick two that look the
// same and they fly into the basket. A mismatch just wobbles.
// Levels: 1 all face up; 2 face down after a long peek (memory); 3 a short peek; 4 more pairs
// including near-twins; 5 the most pairs and only a flash of a peek.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, title, MenuNav, pillButton, KID_FONT } from '../ui/widgets';

const MAX_LEVEL = 5;
const LEVELS = [null, { pairs: 6, peek: -1, kinds: 6 }, { pairs: 6, peek: 4000, kinds: 6 }, { pairs: 7, peek: 2200, kinds: 8 }, { pairs: 8, peek: 1800, kinds: 10 }, { pairs: 10, peek: 1200, kinds: 10 }];
let PAIRS = 6;

export class Socks extends Phaser.Scene {
  private nav!: MenuNav;
  private socks: { img: Phaser.GameObjects.Image; kind: number; idx: number; gone: boolean }[] = [];
  private first = -1;
  private matched = 0;
  private returnX = 1010;
  private busy = false;
  private finished = false;
  private counter!: Phaser.GameObjects.Text;
  private level = 1;
  private hidden = false;
  private misses = 0;

  constructor() {
    super('Socks');
  }

  create(data: { x?: number; level?: number }) {
    this.returnX = data?.x ?? 1010;
    this.level = Phaser.Math.Clamp(data?.level ?? Save.level('socks'), 1, MAX_LEVEL);
    const L = LEVELS[this.level]!;
    PAIRS = L.pairs;
    this.hidden = false;
    this.misses = 0;
    this.socks = [];
    this.first = -1;
    this.matched = 0;
    this.busy = false;
    this.finished = false;
    this.game.registry.set('modal', true);
    Audio.setMood('bedroom');
    this.cameras.main.fadeIn(400, 246, 236, 217);

    if (this.textures.exists('sock_bg')) this.add.image(684, 393, 'sock_bg').setDisplaySize(1408, 792);
    else {
      this.add.tileSprite(640, 360, 1280, 720, 'house_floor').setTileScale(1.6);
      this.add.ellipse(540, 390, 980, 520, 0xc9785a, 0.9);
      this.add.ellipse(540, 390, 900, 450, 0xe9c9a0, 0.5);
      this.add.ellipse(540, 390, 820, 380, 0xc9785a, 0.35);
    }
    this.add.text(540, 56, `Sock Match  ·  Level ${this.level}`, { fontFamily: KID_FONT, fontSize: '56px', color: '#fffaf0', stroke: '#4a2a1a', strokeThickness: 10 }).setOrigin(0.5).setDepth(9);
    this.add.text(540, 110, L.peek < 0 ? 'Find two socks that look the same' : 'Remember where they are, then find the pairs', { fontFamily: KID_FONT, fontSize: '30px', color: '#fffaf0', stroke: '#4a2a1a', strokeThickness: 7 }).setOrigin(0.5).setDepth(9);
    this.add.sprite(1120, 452, 'toddler').setOrigin(0.5, 1).setScale(2).play('toddler_cheer').setDepth(2);
    this.add.image(1110, 470, 'big_basket').setDepth(3);
    this.counter = this.add.text(1110, 624, `0 of ${PAIRS} pairs`, { fontFamily: KID_FONT, fontSize: '34px', color: '#fffaf0', stroke: '#4a2a1a', strokeThickness: 7 }).setOrigin(0.5).setDepth(9);

    // pick which sock designs are in play; the higher levels include the near-twins
    const pool = Phaser.Utils.Array.Shuffle([...Array(L.kinds).keys()]).slice(0, PAIRS);
    const kinds = Phaser.Utils.Array.Shuffle([...pool, ...pool]);
    this.nav = new MenuNav(this, 30);
    const cols = PAIRS * 2 <= 12 ? 6 : PAIRS * 2 <= 16 ? 8 : 10;
    const rows = Math.ceil((PAIRS * 2) / cols);
    const sx = 900 / cols;
    const sy = Math.min(210, 420 / rows);
    const sc = rows > 2 ? 0.72 : cols > 6 ? 0.85 : 1;
    kinds.forEach((kind, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 540 - 450 + sx * (col + 0.5) + Phaser.Math.Between(-8, 8);
      const y = 390 - (rows * sy) / 2 + sy * (row + 0.5) + Phaser.Math.Between(-10, 10);
      const img = this.add.image(x, y, `sock_${kind}`).setScale(sc).setData('sc', sc).setAngle(Phaser.Math.Between(-22, 22)).setDepth(5).setFlipX(Math.random() < 0.5);
      const idx = this.nav.add(x, y, 116 * sc, 150 * sc, () => this.pick(i));
      this.socks.push({ img, kind, idx, gone: false });
    });
    this.nav.onBack = () => this.leave();
    if (L.peek > 0) {
      this.busy = true;
      const peekText = label(this, 540, 680, 'Look closely...', 28, '#6b5544');
      this.time.delayedCall(L.peek, () => {
        peekText.destroy();
        this.hidden = true;
        this.socks.forEach((s) => this.turn(s, false));
        this.time.delayedCall(260, () => (this.busy = false));
      });
    }
  }

  /** flip a sock face up or face down */
  private turn(s: { img: Phaser.GameObjects.Image; kind: number }, up: boolean) {
    const sc = s.img.getData('sc') as number;
    this.tweens.add({
      targets: s.img,
      scaleX: 0,
      duration: 110,
      onComplete: () => {
        s.img.setTexture(up ? `sock_${s.kind}` : 'sock_back');
        this.tweens.add({ targets: s.img, scaleX: sc, duration: 110 });
      },
    });
  }

  private pick(i: number) {
    const s = this.socks[i];
    if (this.busy || s.gone || this.finished) return;
    if (this.first === i) {
      // put it back down
      this.tweens.add({ targets: s.img, y: s.img.y + 14, duration: 120 });
      if (this.hidden) this.turn(s, false);
      this.first = -1;
      return;
    }
    Audio.sfx('select');
    this.tweens.add({ targets: s.img, y: s.img.y - 14, duration: 140, ease: 'Back.out' });
    if (this.hidden) this.turn(s, true);
    if (this.first < 0) {
      this.first = i;
      return;
    }
    const a = this.socks[this.first];
    this.first = -1;
    this.busy = true;
    if (a.kind === s.kind) {
      Audio.sfx('pickup');
      [a, s].forEach((k, n) => {
        k.gone = true;
        this.nav.remove(k.idx);
        this.tweens.add({ targets: k.img, x: 1110 + (n ? 26 : -26), y: 400, angle: n ? 20 : -20, scale: 0.7, duration: 520, delay: 260, ease: 'Cubic.inOut', onComplete: () => k.img.setDepth(1) });
      });
      this.matched++;
      this.counter.setText(`${this.matched} of ${PAIRS} pairs`);
      this.time.delayedCall(760, () => {
        this.busy = false;
        if (this.matched >= PAIRS) this.finish();
      });
    } else {
      Audio.sfx('nope');
      this.misses++;
      const hold = this.hidden ? 900 : 420;
      [a, s].forEach((k) => {
        this.tweens.add({ targets: k.img, angle: k.img.angle + 10, duration: 70, yoyo: true, repeat: 3, delay: this.hidden ? 300 : 0 });
        this.tweens.add({ targets: k.img, y: k.img.y + 14, duration: 200, delay: hold });
        if (this.hidden) this.time.delayedCall(hold, () => this.turn(k, false));
      });
      this.time.delayedCall(hold + 250, () => (this.busy = false));
    }
  }

  private finish() {
    this.finished = true;
    Audio.sfx('cheer');
    if (Save.sticker('socks')) this.game.events.emit('toast', { icon: 'stk_socks', text: 'Sock Sorter', sub: 'New sticker!' });
    this.nav.clear();
    this.add.image(540, 370, 'panel').setScale(0.62, 0.5).setDepth(40);
    // level up unless it took a lot of guessing
    const earned = this.level < MAX_LEVEL && this.misses <= PAIRS;
    if (earned) Save.levelUp('socks', this.level, MAX_LEVEL);
    title(this, 540, 290, 'All matched!', 52).setDepth(41);
    const line = earned ? `Only ${this.misses} wrong guesses. Level ${this.level + 1} unlocked!` : this.level < MAX_LEVEL ? `${this.misses} wrong guesses. ${PAIRS} or fewer unlocks the next level.` : 'Every sock found its friend.';
    label(this, 540, 350, line, 26, '#6b5544', { wordWrap: { width: 640 } }).setDepth(41);
    this.nav = new MenuNav(this, 60);
    const a = pillButton(this, this.nav, 410, 440, earned ? `Level ${this.level + 1}` : 'Again', () => this.scene.restart({ x: this.returnX, level: earned ? this.level + 1 : this.level }), 0xffffff, 0.7);
    const b = pillButton(this, this.nav, 670, 440, 'Done', () => this.leave(), 0xf6e7b8, 0.7);
    [...a, ...b].forEach((o) => (o as any).setDepth(42));
    this.nav.focus(1);
    this.nav.onBack = () => this.leave();
  }

  private leave() {
    this.game.registry.set('modal', false);
    this.scene.start('House', { x: this.returnX, msg: this.finished ? 'Thank you, helpers!' : undefined });
  }

  update() {
    this.nav.update();
    void controls;
  }
}
