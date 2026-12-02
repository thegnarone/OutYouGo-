// Always-on overlay: touch controls, toasts for new finds, sound toggle, player 2 badge,
// plus the paper grain that gives everything a storybook texture.
import Phaser from 'phaser';
import { controls, TouchState } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, INK } from '../ui/widgets';
import { COLLECTIBLES } from '../config/collectibles';

interface Toast {
  icon: string;
  text: string;
  sub?: string;
}

export class UI extends Phaser.Scene {
  private touchLayer!: Phaser.GameObjects.Container;
  private queue: Toast[] = [];
  private showing = false;
  private p2Badge!: Phaser.GameObjects.Container;
  private runBtn!: Phaser.GameObjects.Image;
  private pauseBtn!: Phaser.GameObjects.Container;
  private finds!: Phaser.GameObjects.Container;
  private findsText!: Phaser.GameObjects.Text;
  private startWas = false;
  private hint?: Phaser.GameObjects.Container;
  private slowMs = 0;

  constructor() {
    super('UI');
  }

  create() {
    this.add.tileSprite(640, 360, 1280, 720, 'paper').setAlpha(1);
    this.add.image(640, 360, 'vignette').setDisplaySize(1280, 720).setAlpha(0.7);

    // sound toggle
    const snd = this.add.image(1232, 48, Save.data.muted ? 'ui_mute' : 'ui_sound').setScale(0.42).setAlpha(0.85).setInteractive({ useHandCursor: true });
    snd.on('pointerdown', () => {
      Audio.unlock();
      Audio.setMuted(!Audio.muted);
      snd.setTexture(Audio.muted ? 'ui_mute' : 'ui_sound');
    });
    this.game.events.on('muted', () => snd.setTexture(Audio.muted ? 'ui_mute' : 'ui_sound'));
    // pause button (also Esc, P or Start)
    const pg = this.add.graphics();
    pg.fillStyle(0xfffaf0, 0.85);
    pg.fillCircle(1160, 48, 26);
    pg.fillStyle(0x5a4636, 0.9);
    pg.fillRoundedRect(1150, 37, 7, 22, 2);
    pg.fillRoundedRect(1163, 37, 7, 22, 2);
    this.pauseBtn = this.add.container(0, 0, [pg]);
    this.add.zone(1160, 48, 60, 60).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.pause());
    window.addEventListener('keydown', this.onKey);
    // how many finds so far
    const cg = this.add.graphics();
    cg.fillStyle(0xfffaf0, 0.85);
    cg.fillRoundedRect(-62, -20, 124, 40, 20);
    this.findsText = label(this, 14, -1, '', 22, INK);
    this.finds = this.add.container(1054, 48, [cg, this.add.image(-38, 0, 'col_ladybug').setScale(0.3), this.findsText]);
    this.input.on('pointerdown', () => Audio.unlock());
    window.addEventListener('keydown', () => Audio.unlock(), { once: true });

    // player 2 badge
    const face = this.add.sprite(0, 14, 'toddler', 0).setScale(0.55);
    const txt = label(this, 44, 0, 'Player 2', 22, INK).setOrigin(0, 0.5);
    this.p2Badge = this.add.container(40, 44, [face, txt]).setVisible(false);
    this.game.events.on('p2', (on: boolean) => {
      this.p2Badge.setVisible(on);
      this.toast({ icon: 'stk_unknown', text: on ? 'Player 2 joined!' : 'Player 2 is resting', sub: on ? 'You are the little one' : 'Press Enter to join again' });
    });
    this.game.events.on('toast', (t: Toast) => this.toast(t));
    this.game.events.on('hint', (text: string) => this.showHint(text));

    this.buildTouch();
    this.events.on('shutdown', () => {
      this.game.events.off('p2');
      this.game.events.off('toast');
      this.game.events.off('hint');
      this.game.events.off('muted');
      window.removeEventListener('keydown', this.onKey);
    });
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape' || e.code === 'KeyP') this.pause();
  };
  /** open the pause menu over whichever walk-around scene is running */
  private pause() {
    if (this.game.registry.get('modal')) return;
    const play = this.game.scene.getScenes(true).find((sc) => (sc as any).kid1 && typeof (sc as any).overlay === 'function') as any;
    if (!play || play.busy) return;
    Audio.sfx('select');
    play.overlay('Pause');
  }

  private buildTouch() {
    this.touchLayer = this.add.container(0, 0).setVisible(false);
    const mk = (x: number, y: number, key: string, scale: number, prop: keyof TouchState, toggle = false) => {
      const b = this.add.image(x, y, key).setScale(scale).setAlpha(0.6).setInteractive();
      const set = (v: boolean) => {
        controls.touch[prop] = v;
        b.setAlpha(v ? 0.95 : 0.6);
      };
      if (toggle) {
        b.on('pointerdown', () => set(!controls.touch[prop]));
      } else {
        b.on('pointerdown', () => set(true));
        b.on('pointerup', () => set(false));
        b.on('pointerout', () => set(false));
      }
      this.touchLayer.add(b);
      return b;
    };
    mk(92, 628, 'ui_left', 1.0, 'left');
    mk(236, 628, 'ui_right', 1.0, 'right');
    this.runBtn = mk(92, 500, 'ui_run', 0.62, 'run', true);
    mk(1180, 620, 'ui_jump', 1.05, 'jump');
    mk(1044, 652, 'ui_hand', 0.82, 'interact');
    mk(1206, 488, 'ui_heart', 0.66, 'hands');
  }

  private showHint(text: string) {
    this.hint?.destroy();
    const t = label(this, 0, 0, text, 26, INK);
    const g = this.add.graphics();
    g.fillStyle(0x3a2c34, 0.2);
    g.fillRoundedRect(-t.width / 2 - 22, -20, t.width + 44, 48, 24);
    g.fillStyle(0xfffaf0, 0.96);
    g.fillRoundedRect(-t.width / 2 - 22, -24, t.width + 44, 48, 24);
    const c = this.add.container(640, 168, [g, t]).setAlpha(0);
    this.hint = c;
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
    this.time.delayedCall(5200, () => this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() }));
  }

  private toast(t: Toast) {
    this.queue.push(t);
    if (!this.showing) this.nextToast();
  }
  private nextToast() {
    const t = this.queue.shift();
    if (!t) {
      this.showing = false;
      return;
    }
    this.showing = true;
    const g = this.add.graphics();
    const name = label(this, 36, t.sub ? -12 : 0, t.text, 30, INK).setOrigin(0, 0.5);
    const sub = t.sub ? label(this, 36, 18, t.sub, 20, '#a07a52').setOrigin(0, 0.5) : undefined;
    const w = Math.max(name.width, sub?.width || 0) + 150;
    g.fillStyle(0x5a4636, 0.15);
    g.fillRoundedRect(-w / 2 + 3, -44 + 5, w, 88, 44);
    g.fillStyle(0xfffaf0, 0.97);
    g.fillRoundedRect(-w / 2, -44, w, 88, 44);
    g.lineStyle(3, 0xe2b46a, 0.9);
    g.strokeRoundedRect(-w / 2, -44, w, 88, 44);
    const icon = this.add.image(-w / 2 + 52, 0, t.icon);
    icon.setScale(70 / Math.max(icon.width, icon.height));
    name.x = -w / 2 + 100;
    if (sub) sub.x = -w / 2 + 100;
    const c = this.add.container(640, -70, [g, icon, name, ...(sub ? [sub] : [])]);
    this.tweens.add({
      targets: c,
      y: 70,
      duration: 420,
      ease: 'Back.out',
      hold: 2000,
      yoyo: true,
      onComplete: () => {
        c.destroy();
        this.nextToast();
      },
    });
  }

  update() {
    const modal = !!this.game.registry.get('modal');
    const show = controls.touchSeen && !modal;
    if (this.touchLayer.visible !== show) {
      this.touchLayer.setVisible(show);
      if (!show) Object.assign(controls.touch, { left: false, right: false, jump: false, interact: false, hands: false });
    }
    this.runBtn.setAlpha(controls.touch.run ? 0.95 : 0.6);
    const playing = this.game.scene.getScenes(true).some((sc) => (sc as any).kid1) && !modal;
    this.pauseBtn.setVisible(playing);
    this.finds.setVisible(playing);
    if (playing) this.findsText.setText(`${Save.count()}/${COLLECTIBLES.length}`);
    const pad = navigator.getGamepads ? navigator.getGamepads()[0] : null;
    const start = !!pad?.buttons[9]?.pressed;
    if (start && !this.startWas) this.pause();
    this.startWas = start;
    // slow device: drop the glow pass so play stays smooth
    if (!this.game.registry.get('lowfx')) {
      const fps = this.game.loop.actualFps;
      this.slowMs = fps < 40 && this.time.now > 4000 ? this.slowMs + this.game.loop.delta : 0;
      if (this.slowMs > 3000) {
        this.game.registry.set('lowfx', true);
        this.game.scene.getScenes(true).forEach((sc) => (sc.cameras.main as any).postFX?.clear());
      }
    }
    this.scene.bringToTop();
  }
}
