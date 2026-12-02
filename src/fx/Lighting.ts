// Mood lighting. A low-resolution light map is filled with the scene's ambient colour each
// frame, every light is stamped into it as a soft additive glow, and the whole map is laid
// over the scene with a multiply blend. Lit areas keep their colour; everything else sinks
// into the ambient tone. The map is drawn at one quarter resolution and scaled up with hard
// pixels, so the light falls off in chunky pixel-art steps.
import Phaser from 'phaser';

export interface Light {
  x: number;
  y: number;
  /** radius in world pixels */
  r: number;
  color: number;
  /** 0..1 */
  a: number;
  /** gentle candle-like flicker amount, 0..1 */
  flicker?: number;
  /** follow a moving object */
  follow?: { x: number; y: number; active?: boolean; visible?: boolean; alpha?: number };
  offX?: number;
  offY?: number;
  /** if set, the light is fixed to the screen at this position instead of the world */
  screen?: boolean;
  on?: boolean;
}

const RES = 4;

export class LightMap {
  rt: Phaser.GameObjects.RenderTexture;
  lights: Light[] = [];
  private w: number;
  private h: number;
  private seed = Math.random() * 100;

  constructor(private scene: Phaser.Scene, public ambient: number, depth = 58) {
    // big enough to cover the view at the widest zoom
    this.w = Math.ceil(1280 / 0.7 / RES) + 4;
    this.h = Math.ceil(720 / 0.7 / RES) + 4;
    this.rt = scene.add.renderTexture(640, 360, this.w, this.h).setScrollFactor(0).setDepth(depth).setScale(RES).setBlendMode(Phaser.BlendModes.MULTIPLY);
    const tick = (time: number) => this.draw(time);
    scene.events.on('postupdate', tick);
    scene.events.once('shutdown', () => scene.events.off('postupdate', tick));
    this.draw(0);
  }

  add(l: Light) {
    this.lights.push({ on: true, ...l });
    return this.lights[this.lights.length - 1];
  }

  private draw(time: number) {
    const cam = this.scene.cameras.main;
    const rt = this.rt;
    rt.clear();
    rt.fill(this.ambient, 1);
    const t = time / 1000;
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i];
      if (!l.on) continue;
      let wx = l.x;
      let wy = l.y;
      let a = l.a;
      if (l.follow) {
        if (l.follow.active === false) continue;
        wx = l.follow.x + (l.offX || 0);
        wy = l.follow.y + (l.offY || 0);
        if (l.follow.alpha !== undefined) a *= l.follow.alpha;
        if (l.follow.visible === false) continue;
      }
      if (a <= 0.01) continue;
      // the map is fixed to the screen and zooms with the camera, so the zoom cancels out
      const lx = (wx - (l.screen ? 0 : cam.scrollX) - 640) / RES + this.w / 2;
      const ly = (wy - (l.screen ? 0 : cam.scrollY) - 360) / RES + this.h / 2;
      const rr = l.r / RES;
      if (lx < -rr || ly < -rr || lx > this.w + rr || ly > this.h + rr) continue;
      if (l.flicker) a *= 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 9.3 + i * 1.7 + this.seed) * Math.sin(t * 5.1 + i)) * 0.6;
      rt.stamp('glow_soft', undefined, lx, ly, { scale: (rr * 2) / 64, alpha: a, tint: l.color, blendMode: Phaser.BlendModes.ADD });
    }
  }
}
