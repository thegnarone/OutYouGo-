// One input layer for keyboard, gamepads and touch. Scenes read controls.p1 / controls.p2.
//
// Player 1: A/D move, W or Space jump, Left Shift run, E interact, Q hold hands.
//           (Arrow keys also drive Player 1 until Player 2 joins.)
// Player 2: press Enter (or any button on a second gamepad) to drop in. Arrows move,
//           Up jumps, Right Shift runs, Enter interacts, "/" holds hands. Backspace leaves.
// Gamepad:  stick or d-pad, A jump, X interact, B or a trigger to run, Y hold hands.
// Touch:    hold anywhere on the left and drag for a floating joystick (push far to run),
//           a jump button and an action button that names what it will do (see UI.ts).
import Phaser from 'phaser';

export interface PInput {
  x: number;
  y: number;
  run: boolean;
  jump: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  handsPressed: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  back: boolean;
}
const blank = (): PInput => ({ x: 0, y: 0, run: false, jump: false, jumpPressed: false, interactPressed: false, handsPressed: false, left: false, right: false, up: false, down: false, back: false });

export interface TouchState {
  /** floating joystick, -1..1 */
  x: number;
  y: number;
  left: boolean;
  right: boolean;
  jump: boolean;
  interact: boolean;
  hands: boolean;
  run: boolean;
}

const P2_IDLE_MS = 30000;

class ControlsImpl {
  p1 = blank();
  p2 = blank();
  p2Active = false;
  touch: TouchState = { x: 0, y: 0, left: false, right: false, jump: false, interact: false, hands: false, run: false };
  touchSeen = false;
  padSeen = false;
  anyPressed = false;
  private down = new Set<string>();
  private pressed = new Set<string>();
  private prevPads: boolean[][] = [];
  private prevTouch: TouchState = { ...this.touch };
  private prevDir = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  private p2Idle = 0;
  private padOk = false;
  private game?: Phaser.Game;

  init(game: Phaser.Game) {
    this.game = game;
    window.addEventListener('keydown', (e) => {
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Slash', 'Backspace'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    window.addEventListener('touchstart', () => (this.touchSeen = true), { passive: true });
    game.events.on('prestep', (_t: number, delta: number) => this.begin(delta));
    game.events.on('poststep', () => this.pressed.clear());
  }

  /** test hook and convenience for virtual presses */
  press(code: string) {
    this.down.add(code);
    this.pressed.add(code);
  }
  release(code: string) {
    this.down.delete(code);
  }

  private begin(delta: number) {
    const k = (c: string) => this.down.has(c);
    const kp = (c: string) => this.pressed.has(c);
    let rawPads: (Gamepad | null)[] = [];
    try {
      rawPads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    } catch {
      rawPads = [];
    }
    const pads = rawPads.filter((p) => p && p.connected) as Gamepad[];
    const dead = (v: number) => (Math.abs(v || 0) < 0.3 ? 0 : v);
    const padOf = (i: number) => {
      const p = pads[i];
      if (!p) return null;
      const prev = this.prevPads[i] || [];
      const b = (n: number) => !!p.buttons[n]?.pressed;
      const bp = (n: number) => b(n) && !prev[n];
      return {
        b,
        bp,
        ax: dead(p.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0),
        ay: dead(p.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0),
        any: p.buttons.some((x, n) => x.pressed && !prev[n]),
      };
    };
    const g0 = padOf(0);
    const g1 = padOf(1);
    if (g0?.any) this.padSeen = true;
    const t = this.touch;
    const pt = this.prevTouch;

    // drop-in / drop-out for player 2
    let joined = false;
    if (!this.p2Active && (kp('Enter') || kp('NumpadEnter') || g1?.any)) {
      this.p2Active = true;
      joined = true;
      this.p2Idle = 0;
      this.game?.events.emit('p2', true);
    } else if (this.p2Active && (kp('Backspace') || this.p2Idle > P2_IDLE_MS)) {
      this.p2Active = false;
      this.game?.events.emit('p2', false);
    }
    const solo = !this.p2Active;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));

    const a = this.p1;
    a.x = clamp((k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0) + (solo ? (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0) : 0) + (g0?.ax || 0) + (t.right ? 1 : 0) - (t.left ? 1 : 0) + t.x);
    a.y = clamp((k('KeyS') ? 1 : 0) - (k('KeyW') ? 1 : 0) + (solo ? (k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0) : 0) + (g0?.ay || 0) + t.y);
    a.run = k('ShiftLeft') || (solo && k('ShiftRight')) || !!g0?.b(1) || !!g0?.b(7) || !!g0?.b(5) || t.run || Math.abs(t.x) > 0.8;
    a.jump = k('KeyW') || k('Space') || (solo && k('ArrowUp')) || !!g0?.b(0) || t.jump;
    a.jumpPressed = kp('KeyW') || kp('Space') || (solo && kp('ArrowUp')) || !!g0?.bp(0) || (t.jump && !pt.jump);
    a.interactPressed = kp('KeyE') || kp('KeyF') || !!g0?.bp(2) || (t.interact && !pt.interact);
    a.handsPressed = kp('KeyQ') || !!g0?.bp(3) || (t.hands && !pt.hands);
    a.back = kp('Escape') || !!g0?.bp(1);

    const b = this.p2;
    if (this.p2Active) {
      b.x = clamp((k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0) + (g1?.ax || 0));
      b.y = clamp((k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0) + (g1?.ay || 0));
      b.run = k('ShiftRight') || !!g1?.b(1) || !!g1?.b(7) || !!g1?.b(5);
      b.jump = k('ArrowUp') || !!g1?.b(0);
      b.jumpPressed = kp('ArrowUp') || !!g1?.bp(0);
      // the press that joins the game does not also poke whatever is nearby
      b.interactPressed = !joined && (kp('Enter') || kp('NumpadEnter') || !!g1?.bp(2));
      if (joined) b.jumpPressed = false;
      b.handsPressed = kp('Slash') || kp('Period') || !!g1?.bp(3);
      b.back = !!g1?.bp(1);
      const active = b.x || b.y || b.jump || b.interactPressed || b.handsPressed || b.run;
      this.p2Idle = active ? 0 : this.p2Idle + delta;
    } else {
      Object.assign(b, blank());
    }

    // edge-triggered directions for menus
    [a, b].forEach((p, i) => {
      const dx = p.x > 0.5 ? 1 : p.x < -0.5 ? -1 : 0;
      const dy = p.y > 0.5 ? 1 : p.y < -0.5 ? -1 : 0;
      const prev = this.prevDir[i];
      p.right = dx === 1 && prev.x !== 1;
      p.left = dx === -1 && prev.x !== -1;
      p.down = dy === 1 && prev.y !== 1;
      p.up = dy === -1 && prev.y !== -1;
      prev.x = dx;
      prev.y = dy;
    });

    this.padOk = !!g0?.bp(0) || !!g1?.bp(0);
    this.anyPressed = this.pressed.size > 0 || !!g0?.any || !!g1?.any;
    pads.forEach((p, i) => (this.prevPads[i] = p.buttons.map((x) => x.pressed)));
    this.prevTouch = { ...t };
  }

  /** merged menu navigation from both players */
  menu() {
    const a = this.p1;
    const b = this.p2;
    return {
      left: a.left || b.left,
      right: a.right || b.right,
      up: a.up || b.up,
      down: a.down || b.down,
      ok: a.interactPressed || b.interactPressed || this.pressed.has('Space') || this.pressed.has('Enter') || this.padOk,
      back: a.back || b.back,
    };
  }
  /** "do the thing" press used by one-button mini games */
  action() {
    return this.p1.jumpPressed || this.p1.interactPressed || this.p2.jumpPressed || this.p2.interactPressed || this.pressed.has('Enter');
  }
}

export const controls = new ControlsImpl();
