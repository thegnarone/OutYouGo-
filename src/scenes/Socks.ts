// House mini game 2: sock matching. Six pairs are scattered on the rug face up. Pick two
// that look the same and they fly into the basket. A mismatch just wobbles.
import Phaser from 'phaser';
import { controls } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, title, MenuNav, pillButton } from '../ui/widgets';

const PAIRS = 6;

export class Socks extends Phaser.Scene {
  private nav!: MenuNav;
  private socks: { img: Phaser.GameObjects.Image; kind: number; idx: number; gone: boolean }[] = [];
  private first = -1;
  private matched = 0;
  private returnX = 1010;
  private busy = false;
  private finished = false;
  private counter!: Phaser.GameObjects.Text;

  constructor() {
    super('Socks');
  }

  create(data: { x?: number }) {
    this.returnX = data?.x ?? 1010;
    this.socks = [];
    this.first = -1;
    this.matched = 0;
    this.busy = false;
    this.finished = false;
    this.game.registry.set('modal', true);
    Audio.setMood('home');
    this.cameras.main.fadeIn(400, 246, 236, 217);

    this.add.tileSprite(640, 360, 1280, 720, 'house_floor').setTileScale(1.6);
    this.add.ellipse(540, 390, 980, 520, 0xc9785a, 0.9);
    this.add.ellipse(540, 390, 900, 450, 0xe9c9a0, 0.5);
    this.add.ellipse(540, 390, 820, 380, 0xc9785a, 0.35);
    title(this, 540, 62, 'Sock Match', 50);
    label(this, 540, 108, 'Find two socks that look the same', 26, '#6b5544');
    this.add.image(1110, 470, 'big_basket');
    this.counter = label(this, 1110, 610, `0 of ${PAIRS} pairs`, 28, '#6b5544');
    this.add.sprite(1130, 300, 'toddler').setScale(2).play('toddler_cheer');

    const kinds = Phaser.Utils.Array.Shuffle([...Array(PAIRS).keys(), ...Array(PAIRS).keys()]);
    this.nav = new MenuNav(this, 30);
    kinds.forEach((kind, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = 165 + col * 150 + Phaser.Math.Between(-10, 10);
      const y = 285 + row * 210 + Phaser.Math.Between(-12, 12);
      const img = this.add.image(x, y, `sock_${kind}`).setAngle(Phaser.Math.Between(-22, 22)).setDepth(5).setFlipX(Math.random() < 0.5);
      const idx = this.nav.add(x, y, 116, 150, () => this.pick(i));
      this.socks.push({ img, kind, idx, gone: false });
    });
    this.nav.onBack = () => this.leave();
  }

  private pick(i: number) {
    const s = this.socks[i];
    if (this.busy || s.gone || this.finished) return;
    if (this.first === i) {
      // put it back down
      this.tweens.add({ targets: s.img, scale: 1, y: s.img.y + 14, duration: 120 });
      this.first = -1;
      return;
    }
    Audio.sfx('select');
    this.tweens.add({ targets: s.img, scale: 1.18, y: s.img.y - 14, duration: 140, ease: 'Back.out' });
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
        this.tweens.add({ targets: k.img, x: 1110 + (n ? 26 : -26), y: 400, angle: n ? 20 : -20, scale: 0.7, duration: 520, delay: 180, ease: 'Cubic.inOut', onComplete: () => k.img.setDepth(1) });
      });
      this.matched++;
      this.counter.setText(`${this.matched} of ${PAIRS} pairs`);
      this.time.delayedCall(760, () => {
        this.busy = false;
        if (this.matched >= PAIRS) this.finish();
      });
    } else {
      Audio.sfx('nope');
      [a, s].forEach((k) => {
        this.tweens.add({ targets: k.img, angle: k.img.angle + 10, duration: 70, yoyo: true, repeat: 3 });
        this.tweens.add({ targets: k.img, scale: 1, y: k.img.y + 14, duration: 200, delay: 420 });
      });
      this.time.delayedCall(650, () => (this.busy = false));
    }
  }

  private finish() {
    this.finished = true;
    Audio.sfx('cheer');
    if (Save.sticker('socks')) this.game.events.emit('toast', { icon: 'stk_socks', text: 'Sock Sorter', sub: 'New sticker!' });
    this.nav.clear();
    this.add.image(540, 370, 'panel').setScale(0.62, 0.5).setDepth(40);
    title(this, 540, 290, 'All matched!', 52).setDepth(41);
    label(this, 540, 350, 'Every sock found its friend.', 28, '#6b5544').setDepth(41);
    this.nav = new MenuNav(this, 60);
    const a = pillButton(this, this.nav, 410, 440, 'Again', () => this.scene.restart({ x: this.returnX }), 0xffffff, 0.7);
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
