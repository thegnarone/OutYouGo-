// Always-on overlay: touch controls, toasts for new finds, sound toggle, player 2 badge,
// plus the paper grain that gives everything a storybook texture.
import Phaser from 'phaser';
import { ART } from '../art/pixel';
import { controls, TouchState } from '../core/Controls';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { label, INK, KID_FONT, ensureCrayon, paper, boil } from '../ui/widgets';
import { COLLECTIBLES } from '../config/collectibles';
import { ITEMS, TOYS } from '../config/items';

interface Toast {
  icon: string;
  text: string;
  sub?: string;
}

const PLACES: Record<string, string> = { House: 'Home', Bedroom: "The Boys' Room", Yard: 'The Back Yard', Space: 'The Moon', Cowboy: 'The Wild West' };

export class UI extends Phaser.Scene {
  private touchLayer!: Phaser.GameObjects.Container;
  private queue: Toast[] = [];
  private showing = false;
  private p2Badge!: Phaser.GameObjects.Container;
  private stickBase!: Phaser.GameObjects.Image;
  private stickKnob!: Phaser.GameObjects.Image;
  private wobbly: Phaser.GameObjects.Image[] = [];
  private stickId = -1;
  private stickX = 0;
  private stickY = 0;
  private actionText!: Phaser.GameObjects.Text;
  private actionBtn!: { g: Phaser.GameObjects.Image; ic: Phaser.GameObjects.Image; zone: Phaser.GameObjects.Zone };
  private handsBtn!: { g: Phaser.GameObjects.Image; ic: Phaser.GameObjects.Image; zone: Phaser.GameObjects.Zone };
  private lastAction = '';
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
    if (!ART.pixel) this.add.tileSprite(640, 360, 1280, 720, 'paper').setAlpha(0.5);
    this.add.image(640, 360, 'vignette').setDisplaySize(1280, 720).setAlpha(ART.pixel ? 0.55 : 0.7);

    // ---- top bar: every button is a paper circle the boys coloured in with crayons
    ensureCrayon(this);
    this.wobbly = [];
    const disc = (x: number, y: number, key = 'ui_btn', size = 60) => {
      const im = this.add.image(x, y, key).setDisplaySize(size, size);
      this.wobbly.push(im);
      return im;
    };
    this.disc = disc;
    boil(this, () => (this.wobbly = this.wobbly.filter((o) => o.active)));
    const press = (o: Phaser.GameObjects.Container) => this.tweens.add({ targets: o, scale: 0.88, duration: 70, yoyo: true });
    // sound toggle
    const sg = disc(0, 0, Audio.muted ? 'ui_btn_mute' : 'ui_btn_sound');
    const drawSnd = () => sg.setTexture(Audio.muted ? 'ui_btn_mute' : 'ui_btn_sound');
    const sndC = this.add.container(1232, 48, [sg]);
    this.topBar.push(sndC);
    this.add.zone(1232, 48, 60, 60).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      Audio.unlock();
      Audio.setMuted(!Audio.muted);
      drawSnd();
      press(sndC);
    });
    this.game.events.on('muted', drawSnd);
    // pause button (also Esc, P or Start)
    const pg = disc(0, 0, 'ui_btn_pause');
    this.pauseBtn = this.add.container(1160, 48, [pg]);
    this.add.zone(1160, 48, 60, 60).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      press(this.pauseBtn);
      this.pause();
    });
    window.addEventListener('keydown', this.onKey);
    // full screen on and off (also the F key); hidden where the browser cannot do it
    const sc = this.scale;
    const FX = 1088;
    const fsG = disc(FX, 48, 'ui_btn_full');
    const drawFs = () => fsG.setFlipX(sc.isFullscreen);
    drawFs();
    this.topBar.push(fsG);
    // Home-screen apps already fill the screen, so the button is not needed there
    const standalone = (navigator as any).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
    const framed = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    const fallback = () => {
      if (framed) {
        // inside another page (like the Claude link) the browser blocks full screen: open the game on its own
        window.open('https://thegnarone.github.io/OutYouGo-/', '_blank');
        this.toast({ icon: 'stk_unknown', text: 'Full screen', sub: 'Opened the game in its own tab. Tap this button there.' });
      } else {
        // iPhone browsers have no full screen; a home-screen icon opens the game without any browser bars
        this.toast({ icon: 'stk_unknown', text: 'Full screen on iPhone', sub: 'Tap Share, then "Add to Home Screen"' });
      }
    };
    fsG.setVisible(!standalone);
    this.standaloneApp = standalone;
    const toggleFs = () => {
      if (standalone) return;
      if (sc.isFullscreen) return sc.stopFullscreen();
      if (!sc.fullscreen.available || framed) return fallback();
      sc.startFullscreen();
    };
    sc.on('fullscreenfailed', fallback);
    sc.on('fullscreenunsupported', fallback);
    if (!standalone) this.add.zone(FX, 48, 60, 60).setInteractive({ useHandCursor: true }).on('pointerup', toggleFs);
    sc.on('enterfullscreen', drawFs);
    sc.on('leavefullscreen', drawFs);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyF' && !e.repeat) toggleFs();
    });
    // pockets: everything the kids have picked up, and the things they can use
    const cg = this.add.image(0, 0, 'pill').setDisplaySize(160, 62);
    this.findsText = label(this, 28, -1, '', 24, INK, { fontFamily: KID_FONT });
    this.finds = this.add.container(980, 48, [cg, this.add.image(-44, 0, 'ui_pocket').setScale(0.4), this.findsText]);
    this.add.zone(980, 48, 150, 60).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      press(this.finds);
      this.pockets();
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        this.pockets();
      }
      if (e.code === 'KeyR') this.game.events.emit('useItem');
    });
    // hotbar: the things a kid can use, one tap each, in the same style as the buttons on the right
    this.hotbar = this.add.container(0, 0);
    window.addEventListener('keydown', (e) => {
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (n >= 0 && !e.repeat && this.hotbar.visible && this.hotIds[n]) this.pickHot(this.hotIds[n]);
    });
    this.input.on('pointerdown', () => Audio.unlock());
    window.addEventListener('keydown', () => Audio.unlock(), { once: true });

    // player 2 badge
    const face = this.add.sprite(0, 14, 'toddler', 0).setScale(0.55);
    const txt = label(this, 44, 0, 'Player 2', 22, INK).setOrigin(0, 0.5);
    this.p2Badge = this.add.container(40, 112, [face, txt]).setVisible(false);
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
  private disc!: (x: number, y: number, key?: string, size?: number) => Phaser.GameObjects.Image;
  private hotbar!: Phaser.GameObjects.Container;
  private hotIds: string[] = [];
  private hotKey = '';
  private pickHot(id: string) {
    Save.setItem(id);
    Audio.sfx('select');
    this.game.events.emit('useItem');
  }
  /** redraw the hotbar when the items or the chosen one change */
  private drawHotbar() {
    const ids = [...ITEMS, ...TOYS.filter((t) => Save.flag(`toy_${t.id}`))].map((i) => i.id);
    const sel = Save.data.item || 'bubbles';
    const key = ids.join() + sel;
    if (key === this.hotKey) return;
    this.hotKey = key;
    this.hotIds = ids;
    this.hotbar.removeAll(true);
    ids.forEach((id, i) => {
      const x = 50 + i * 64;
      // the one in hand is the big yellow one
      const g = this.disc(x, 48, id === sel ? 'ui_btn_act' : 'ui_btn', id === sel ? 68 : 56);
      const ic = this.add.image(x, 48, `itm_${id}`).setScale(0.36);
      const zone = this.add.zone(x, 48, 60, 60).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        this.tweens.add({ targets: ic, scale: 0.28, duration: 70, yoyo: true });
        this.pickHot(id);
      });
      this.hotbar.add([g, ic, zone]);
    });
  }
  private itemBtn?: { g: Phaser.GameObjects.Image; ic: Phaser.GameObjects.Image; zone: Phaser.GameObjects.Zone };
  private lastItem = '';
  /** top-bar buttons that step aside while a menu is open */
  private topBar: (Phaser.GameObjects.Container | Phaser.GameObjects.Image)[] = [];
  private standaloneApp = false;
  /** open the pockets over whichever walk-around scene is running */
  private pockets() {
    if (this.game.registry.get('modal')) return;
    const play = this.game.scene.getScenes(true).find((sc) => (sc as any).kid1 && typeof (sc as any).overlay === 'function') as any;
    if (!play || play.busy) return;
    Audio.sfx('select');
    play.overlay('Pockets');
  }
  /** open the pause menu over whichever walk-around scene is running */
  private pause() {
    if (this.game.registry.get('modal')) return;
    const play = this.game.scene.getScenes(true).find((sc) => (sc as any).kid1 && typeof (sc as any).overlay === 'function') as any;
    if (!play || play.busy) return;
    Audio.sfx('select');
    play.overlay('Pause');
  }

  private buildTouch() {
    this.input.addPointer(3);
    this.touchLayer = this.add.container(0, 0).setVisible(false);
    // round button: pressed while a finger is on it
    const btn = (x: number, y: number, rad: number, prop: 'jump' | 'interact' | 'hands' | 'item', icon: string, iconScale: number) => {
      const key = { jump: 'ui_btn_jump', interact: 'ui_btn_act', hands: 'ui_btn_heart', item: 'ui_btn' }[prop];
      const g = this.disc(x, y, key, rad * 2.06);
      const base = g.scaleX;
      const draw = (down: boolean) => g.setScale(base * (down ? 0.9 : 1)).setTint(down ? 0xd8d0c0 : 0xffffff);
      const ic = this.add.image(x, y - (prop === 'interact' ? 16 : 0), icon).setScale(iconScale).setAlpha(prop === 'jump' || prop === 'hands' ? 0 : 1);
      const zone = this.add.zone(x, y, rad * 2.3, rad * 2.3).setInteractive();
      const set = (v: boolean) => {
        if (prop !== 'item') controls.touch[prop] = v;
        else if (v) this.game.events.emit('useItem');
        draw(v);
      };
      zone.on('pointerdown', () => set(true));
      zone.on('pointerup', () => set(false));
      zone.on('pointerout', () => set(false));
      this.touchLayer.add([g, ic, zone]);
      return { g, ic, zone };
    };
    btn(1180, 600, 62, 'jump', 'ui_jump', 0.62);
    const act = btn(1030, 640, 66, 'interact', 'ui_hand', 0.5);
    this.actionText = label(this, 1030, 686, '', 22, INK, { fontFamily: KID_FONT, stroke: '#fff6dc', strokeThickness: 6 });
    this.actionBtn = act;
    this.touchLayer.add(this.actionText);
    const hands = btn(1196, 462, 40, 'hands', 'ui_heart', 0.4);
    // whatever is ready in the pocket: tap to use it
    this.itemBtn = btn(896, 664, 42, 'item', 'itm_bubbles', 0.5);
    this.handsBtn = hands;

    // floating joystick: put a finger down anywhere on the open screen and drag
    this.stickBase = this.add.image(0, 0, 'ui_stick').setDisplaySize(172, 172).setAlpha(0.8).setVisible(false);
    this.stickKnob = this.add.image(0, 0, 'ui_knob').setDisplaySize(78, 78).setVisible(false);
    this.wobbly.push(this.stickKnob);
    this.touchLayer.add([this.stickBase, this.stickKnob]);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      // the page hears about the first touch only after this, so the very first drag would
      // otherwise do nothing: count it as touch play right away
      if (p.wasTouch && !controls.touchSeen) {
        controls.touchSeen = true;
        if (this.touchWanted()) this.touchLayer.setVisible(true);
      }
      if (!this.touchLayer.visible || this.stickId >= 0 || over.length) return;
      if (p.y < 96 && (p.x > 900 || p.x < 400)) return;
      this.stickId = p.id;
      this.stickX = p.x;
      this.stickY = p.y;
      this.drawStick(0, 0);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.stickId) return;
      let dx = p.x - this.stickX;
      let dy = p.y - this.stickY;
      const d = Math.hypot(dx, dy);
      const R = 70;
      if (d > R) {
        // the base follows a finger that drags far away
        this.stickX += (dx / d) * (d - R);
        this.stickY += (dy / d) * (d - R);
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      const nx = dx / R;
      const ny = dy / R;
      controls.touch.x = Math.abs(nx) < 0.15 ? 0 : nx;
      controls.touch.y = Math.abs(ny) < 0.3 ? 0 : ny;
      this.drawStick(dx, dy);
    });
    const end = (p: Phaser.Input.Pointer) => p.id === this.stickId && this.stickEnd();
    this.input.on('pointerup', end);
    this.input.on('pointerupoutside', end);
  }

  /** touch buttons show while the boys can walk around and no menu is open */
  private touchWanted() {
    const modal = !!this.game.registry.get('modal');
    const walking = this.game.scene.getScenes(true).some((sc) => (sc as any).kid1) || this.game.scene.isActive('MeteorDodge');
    return controls.touchSeen && !modal && walking;
  }

  private drawStick(dx: number, dy: number) {
    this.stickBase.setPosition(this.stickX, this.stickY).setVisible(true);
    this.stickKnob.setPosition(this.stickX + dx, this.stickY + dy).setVisible(true);
  }
  stickEnd() {
    this.stickId = -1;
    controls.touch.x = 0;
    controls.touch.y = 0;
    this.stickBase?.setVisible(false);
    this.stickKnob?.setVisible(false);
  }

  /** a paper banner that names the place when the boys arrive */
  private placeKey = '';
  private banner?: Phaser.GameObjects.Container;
  private showPlace(name: string) {
    this.banner?.destroy();
    const b = this.add.image(0, 0, 'ui_banner').setDisplaySize(400, 110);
    const t = this.add.text(0, -8, name, { fontFamily: KID_FONT, fontSize: '34px', color: '#4a3a6a' }).setOrigin(0.5);
    const c = this.add.container(640, -90, [b, t]).setAngle(-3);
    this.banner = c;
    this.tweens.add({ targets: c, y: 176, duration: 520, ease: 'Back.out' });
    this.tweens.add({ targets: c, angle: 3, duration: 900, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
    this.time.delayedCall(2900, () => c.active && this.tweens.add({ targets: c, y: -100, duration: 380, ease: 'Back.in', onComplete: () => c.destroy() }));
  }

  private showHint(text: string) {
    this.hint?.destroy();
    const t = label(this, 0, 0, text, 26, INK, { fontFamily: KID_FONT });
    const g = paper(this, t.width + 64, 62, 0.5);
    const c = this.add.container(640, this.banner?.active ? 268 : 176, [g, t]).setAlpha(0).setAngle(-1);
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
    const name = label(this, 36, t.sub ? -13 : 0, t.text, 31, INK, { fontFamily: KID_FONT }).setOrigin(0, 0.5);
    const sub = t.sub ? label(this, 36, 18, t.sub, 20, '#a07a52').setOrigin(0, 0.5) : undefined;
    const w = Math.max(name.width, sub?.width || 0) + 160;
    const g = paper(this, w, 96, 0.55);
    // a gold star spins behind whatever was found
    const star = this.add.image(-w / 2 + 52, 0, 'ui_star').setDisplaySize(96, 96);
    this.tweens.add({ targets: star, angle: 360, duration: 6000, repeat: -1 });
    const icon = this.add.image(-w / 2 + 52, 0, t.icon);
    icon.setScale(70 / Math.max(icon.width, icon.height));
    icon.setScale(58 / Math.max(icon.width, icon.height));
    name.x = -w / 2 + 108;
    if (sub) sub.x = -w / 2 + 108;
    const c = this.add.container(640, -70, [g, star, icon, name, ...(sub ? [sub] : [])]).setAngle(Phaser.Math.Between(-2, 2));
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
    const scenes = this.game.scene.getScenes(true);
    const play = scenes.find((sc) => (sc as any).kid1) as any;
    const show = this.touchWanted();
    if (this.touchLayer.visible !== show) {
      this.touchLayer.setVisible(show);
      if (!show) {
        Object.assign(controls.touch, { x: 0, y: 0, left: false, right: false, jump: false, interact: false, hands: false });
        this.stickEnd();
      }
    }
    if (show) {
      // the action button says what it will do; with nothing in reach it calls the dog
      const act = play ? (this.game.registry.get('action') as string) || (play.dog ? 'Call dog' : '') : '';
      if (act !== this.lastAction) {
        this.lastAction = act;
        this.actionText.setText(act);
        const live = act && act !== 'Call dog';
        this.actionBtn.ic.setVisible(!!act).setScale(live ? 0.55 : 0.45);
        this.actionBtn.zone.input!.enabled = !!act;
        this.actionBtn.g.setAlpha(act ? 1 : 0);
        this.actionText.setAlpha(live ? 1 : 0.7);
        this.tweens.killTweensOf(this.actionBtn.ic);
        if (live) this.tweens.add({ targets: this.actionBtn.ic, scale: 0.62, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      const it = Save.data.item || 'bubbles';
      if (it !== this.lastItem && this.itemBtn) {
        this.lastItem = it;
        this.itemBtn.ic.setTexture(`itm_${it}`);
      }
      const itemOk = !!play;
      this.itemBtn?.g.setVisible(itemOk);
      this.itemBtn?.ic.setVisible(itemOk);
      if (this.itemBtn) this.itemBtn.zone.input!.enabled = itemOk;
      const handsOk = !!play && !controls.p2Active;
      this.handsBtn.g.setVisible(handsOk);
      this.handsBtn.ic.setVisible(handsOk);
      this.handsBtn.zone.input!.enabled = handsOk;
    }
    const pk = play ? (play.scene.key as string) : '';
    if (pk && pk !== this.placeKey && PLACES[pk]) this.showPlace(PLACES[pk]);
    if (pk) this.placeKey = pk;
    const playing = this.game.scene.getScenes(true).some((sc) => (sc as any).kid1) && !modal;
    this.banner?.setVisible(!modal);
    this.hint?.setVisible(!modal);
    this.pauseBtn.setVisible(playing);
    const bar = !modal && (playing || this.game.scene.isActive('Title'));
    this.topBar.forEach((o, i) => o.setVisible(bar && !(i === 1 && this.standaloneApp)));
    this.finds.setVisible(playing);
    this.hotbar.setVisible(playing);
    if (playing) this.drawHotbar();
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
