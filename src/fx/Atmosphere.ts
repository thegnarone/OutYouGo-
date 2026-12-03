// Ambient life laid over each place: drifting haze between the parallax layers, slow light
// shafts, dust and pollen in the air, fireflies at dusk, falling leaves, grass that moves in
// the wind and twinkling stars in space. Nothing here affects play.
import Phaser from 'phaser';
import { Light, LightMap } from './Lighting';

/** the small textures the ambience uses; drawn at boot before the pixel pass (they stay soft) */
export function makeFxTextures(scene: Phaser.Scene) {
  const canvas = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const t = scene.textures.createCanvas(key, w, h)!;
    draw(t.getContext());
    t.refresh();
  };
  // a crisp 1 art-pixel speck (4x4 screen pixels)
  canvas('mote', 4, 4, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 4, 4);
  });
  // a pixel plus-shaped twinkle
  canvas('twinkle', 20, 20, (c) => {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(8, 0, 4, 20);
    c.fillRect(0, 8, 20, 4);
    c.fillStyle = '#fff';
    c.fillRect(8, 4, 4, 12);
    c.fillRect(4, 8, 12, 4);
  });
  canvas('glow_soft', 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  // a horizontal band of mist, opaque in the middle, fading top and bottom, lumpy along x
  canvas('haze', 512, 160, (c) => {
    for (let x = 0; x < 512; x += 4) {
      const lump = 0.65 + 0.35 * Math.sin((x / 512) * Math.PI * 4) * Math.sin((x / 512) * Math.PI * 2 + 1);
      const g = c.createLinearGradient(0, 0, 0, 160);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${0.55 * lump})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x, 0, 4, 160);
    }
  });
  // one soft light shaft, bright at the top
  canvas('shaft', 160, 720, (c) => {
    const h = c.createLinearGradient(0, 0, 160, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.5, 'rgba(255,255,255,1)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = h;
    c.fillRect(0, 0, 160, 720);
    c.globalCompositeOperation = 'destination-in';
    const v = c.createLinearGradient(0, 0, 0, 720);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = v;
    c.fillRect(0, 0, 160, 720);
  });
}

export type AtmoKind = 'yard' | 'yardDusk' | 'house' | 'houseDusk' | 'space' | 'cowboy';

interface HazeLayer {
  ts: Phaser.GameObjects.TileSprite;
  f: number;
  speed: number;
}

const AMBIENT: Record<AtmoKind, number> = { yard: 0xb2a6c6, yardDusk: 0x54487e, house: 0xd8c2bc, houseDusk: 0x5e4868, space: 0xb0a4d4, cowboy: 0xa88a9a };

/** sets the mood of a place: ambient light, light sources, haze, specks and wildlife. Returns the light map. */
export function atmosphere(scene: Phaser.Scene, kind: AtmoKind, opts: { ground: number; worldW: number; windows?: number[]; trees?: number[]; grass?: Phaser.GameObjects.Image[]; lamps?: Light[] }): LightMap {
  const lm = new LightMap(scene, AMBIENT[kind]);
  for (const l of opts.lamps || []) lm.add(l);
  const low = !!scene.game.registry.get('lowfx');
  const cam = scene.cameras.main;
  const G = opts.ground;
  const hazes: HazeLayer[] = [];
  const COVER = 1280 / 0.72 + 120;
  const haze = (y: number, depth: number, tint: number, alpha: number, f: number, speed: number, h = 160) => {
    const ts = scene.add.tileSprite(640, y, COVER, h, 'haze').setScrollFactor(0, 1).setDepth(depth).setTint(tint).setAlpha(alpha);
    hazes.push({ ts, f, speed });
    return ts;
  };
  /** screen-space drifting specks */
  const specks = (tint: number[], count: number, depth: number, rise: number, blend = Phaser.BlendModes.ADD) => {
    const e = scene.add.particles(0, 0, 'mote', {
      x: { min: -200, max: 1480 },
      y: { min: -100, max: 820 },
      lifespan: { min: 5000, max: 9000 },
      speedX: { min: -14, max: 14 },
      speedY: { min: -rise * 1.6, max: -rise * 0.4 },
      accelerationX: { min: -6, max: 6 },
      scale: { min: 0.5, max: 1 },
      alpha: { values: [0, 0.9, 0.7, 0.9, 0], interpolation: 'linear' } as any,
      tint,
      frequency: Math.max(40, 7000 / count),
      blendMode: blend,
    });
    e.setScrollFactor(0).setDepth(depth);
    e.fastForward(8000, 33);
    return e;
  };

  if (kind === 'yard' || kind === 'yardDusk') {
    const dusk = kind === 'yardDusk';
    // mist resting between the far hills and the tree line, and a thinner veil in front
    haze(G - 250, -88, dusk ? 0xb89ad0 : 0xeef4f8, dusk ? 0.36 : 0.3, 0.25, 4, 200);
    haze(G - 150, -80, dusk ? 0x9a86c0 : 0xf6f1e2, dusk ? 0.26 : 0.18, 0.5, 9, 130);
    if (!dusk) {
      // late afternoon sun from the upper right: everything near it glows, the far side sits in soft shade
      lm.add({ screen: true, x: 1300, y: -120, r: 1700, color: 0xffe4b8, a: 1 });
      lm.add({ screen: true, x: 900, y: 200, r: 800, color: 0xffe0c0, a: 0.5 });
      const sun = scene.add.image(1240, -20, 'glow_soft').setScrollFactor(0).setDepth(39).setScale(16).setTint(0xffa850).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.32);
      scene.tweens.add({ targets: sun, alpha: 0.24, scale: 15, duration: 5000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      // slow sun shafts falling from the upper right
      [[260, 0.12], [620, 0.17], [1040, 0.1]].forEach(([x, a], i) => {
        const s = scene.add.image(x, -40, 'shaft').setOrigin(0.5, 0).setScrollFactor(0).setDepth(39).setAngle(22).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe6b0).setAlpha(a).setScale(1.2 + i * 0.3, 1.3);
        scene.tweens.add({ targets: s, alpha: a * 0.35, duration: 4200 + i * 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      });
      // pollen and seed fluff drifting up through the light
      specks([0xfff6d8, 0xfff0b0, 0xffffff], low ? 12 : 30, 41, 10);
    } else {
      // moonlight from the upper left, the porch lamp and the kitchen window glowing warm
      lm.add({ screen: true, x: -100, y: -150, r: 1200, color: 0x9890d0, a: 0.7 });
      lm.add({ x: 150, y: G - 300, r: 420, color: 0xffc888, a: 0.95, flicker: 0.12 });
      lm.add({ x: 300, y: G - 320, r: 300, color: 0xffb070, a: 0.8 });
      const porch = scene.add.image(150, G - 300, 'glow_soft').setScale(3).setTint(0xffb060).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5).setDepth(61);
      scene.tweens.add({ targets: porch, alpha: 0.38, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      fireflies(scene, opts.worldW, G, low ? 14 : 28, lm);
      specks([0xd8c8ff, 0xffffff], low ? 6 : 14, 41, 4);
    }
    // leaves let go of the trees now and then
    for (const tx of opts.trees || []) {
      scene.add
        .particles(0, 0, 'p_leaf', {
          x: { min: tx - 220, max: tx + 220 },
          y: { min: G - 560, max: G - 380 },
          lifespan: 7000,
          speedX: { min: 10, max: 50 },
          speedY: { min: 30, max: 70 },
          accelerationX: { min: -20, max: 20 },
          rotate: { min: 0, max: 360 },
          alpha: { start: 1, end: 0.6 },
          tint: dusk ? [0x9a86b0, 0x7e6e9a] : [0xb0c76a, 0x82a95a, 0xe8a06a, 0xdcd98a],
          frequency: low ? 2600 : 1300,
        })
        .setDepth(-8);
    }
    // the near grass bends with the wind, with a stronger gust every so often
    (opts.grass || []).forEach((g, i) => {
      g.setOrigin(0, 1).setY(g.y + g.displayHeight);
      scene.tweens.add({ targets: g, scaleY: { from: g.scaleY * 0.93, to: g.scaleY * 1.04 }, duration: 1600 + (i % 5) * 190, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: (i * 260) % 1600 });
    });
  }

  if (kind === 'house' || kind === 'houseDusk') {
    const dusk = kind === 'houseDusk';
    for (const x of opts.windows || []) {
      // daylight pouring through each window and pooling on the floor; a cool glow at dusk
      lm.add({ x, y: G - 300, r: dusk ? 260 : 420, color: dusk ? 0xc8a0d8 : 0xfff2d8, a: dusk ? 0.5 : 0.9 });
      if (!dusk) lm.add({ x: x + 160, y: G + 20, r: 300, color: 0xffe8c0, a: 0.6 });
      if (!dusk) {
        // dust turning slowly in each window's beam of light
        scene.add
          .particles(0, 0, 'mote', {
            x: { min: x + 30, max: x + 300 },
            y: { min: G - 420, max: G - 40 },
            lifespan: { min: 4000, max: 7000 },
            speedX: { min: -8, max: 8 },
            speedY: { min: -6, max: 6 },
            scale: { min: 0.5, max: 0.75 },
            alpha: { values: [0, 0.85, 0.5, 0.85, 0], interpolation: 'linear' } as any,
            tint: [0xfff2c8, 0xffffff],
            frequency: low ? 500 : 220,
            blendMode: Phaser.BlendModes.ADD,
          })
          .setDepth(31)
          .fastForward(6000, 33);
      }
    }
    lm.add({ x: 130, y: G - 250, r: dusk ? 560 : 320, color: 0xffc070, a: dusk ? 1 : 0.6, flicker: 0.1 });
    lm.add({ x: 2160, y: G - 140, r: dusk ? 280 : 170, color: 0xff9a50, a: dusk ? 0.7 : 0.35, flicker: 0.25 });
    if (dusk) {
      // the dinner table under a warm hanging light
      lm.add({ x: 2440, y: G - 250, r: 520, color: 0xffd090, a: 1 });
      lm.add({ x: 1180, y: G - 200, r: 420, color: 0xffb878, a: 0.7 });
    }
    // the reading lamp breathes a warm pool of light
    const lamp = scene.add.image(130, G - 250, 'glow_soft').setScale(dusk ? 7 : 4.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setAlpha(dusk ? 0.55 : 0.28).setDepth(29);
    scene.tweens.add({ targets: lamp, alpha: lamp.alpha * 0.8, scale: lamp.scale * 0.96, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (dusk) specks([0xffd8a0], low ? 6 : 12, 41, 3);
  }

  if (kind === 'cowboy') {
    // a low sun on the right throws long warm light across the trail; the left sinks into dusky violet
    lm.add({ screen: true, x: 1180, y: 420, r: 1500, color: 0xffcf98, a: 1 });
    lm.add({ screen: true, x: 1050, y: 470, r: 600, color: 0xffe0b0, a: 0.6 });
    const sun = scene.add.image(1100, 470, 'glow_soft').setScrollFactor(0).setDepth(39).setScale(14).setTint(0xff9040).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35);
    scene.tweens.add({ targets: sun, alpha: 0.26, duration: 4600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    haze(G - 230, -89, 0xf0b090, 0.4, 0.25, 5, 200);
    haze(G - 70, -75, 0xe8a878, 0.3, 0.6, 12, 120);
    [[380, 0.1], [760, 0.14]].forEach(([x, a], i) => {
      const s = scene.add.image(x, -40, 'shaft').setOrigin(0.5, 0).setScrollFactor(0).setDepth(39).setAngle(-28).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc890).setAlpha(a).setScale(1.4 + i * 0.3, 1.3);
      scene.tweens.add({ targets: s, alpha: a * 0.4, duration: 5200 + i * 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    specks([0xffe0b0, 0xf0c090], low ? 12 : 28, 41, 6);
    (opts.grass || []).forEach((g, i) => {
      g.setOrigin(0, 1).setY(g.y + g.displayHeight);
      scene.tweens.add({ targets: g, scaleY: { from: g.scaleY * 0.92, to: g.scaleY * 1.04 }, duration: 1500 + (i % 5) * 210, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: (i * 260) % 1500 });
    });
  }

  if (kind === 'space') {
    lm.add({ screen: true, x: 640, y: 200, r: 1100, color: 0xe8e0ff, a: 0.6 });
    // slow nebula ribbons and twinkling pixel stars
    haze(250, -96, 0xd48fc8, 0.2, 0.04, 3, 260).setScrollFactor(0);
    haze(520, -95, 0x7fb3e6, 0.15, 0.08, -5, 220).setScrollFactor(0);
    for (let i = 0; i < (low ? 14 : 34); i++) {
      const t = scene.add
        .image(Phaser.Math.Between(-100, 1380), Phaser.Math.Between(-60, 700), 'twinkle')
        .setScrollFactor(0)
        .setDepth(-90)
        .setScale(Phaser.Math.RND.pick([0.4, 0.6, 1]))
        .setTint(Phaser.Math.RND.pick([0xffffff, 0xfff0b0, 0xd4c8e6, 0xb8d4dc]))
        .setAlpha(0);
      scene.tweens.add({ targets: t, alpha: { from: 0.05, to: 0.95 }, duration: Phaser.Math.Between(700, 1800), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 3000), repeatDelay: Phaser.Math.Between(400, 3000), ease: 'Sine.inOut' });
    }
    specks([0xd4c8e6, 0xffffff, 0xb8d4dc], low ? 8 : 18, -60, 2);
    // a shooting star every little while
    const shoot = () => {
      if (!scene.sys.isActive()) return;
      const sx = Phaser.Math.Between(200, 1200);
      const sy = Phaser.Math.Between(20, 220);
      const head = scene.add.image(sx, sy, 'mote').setScrollFactor(0).setDepth(-88).setScale(1.2).setBlendMode(Phaser.BlendModes.ADD);
      const trail = scene.add.particles(0, 0, 'mote', { follow: head, lifespan: 500, scale: { start: 1, end: 0.25 }, alpha: { start: 0.9, end: 0 }, frequency: 16, tint: [0xfff0c0, 0xd4c8e6], blendMode: Phaser.BlendModes.ADD }).setScrollFactor(0).setDepth(-89);
      scene.tweens.add({
        targets: head,
        x: sx - 420,
        y: sy + 200,
        alpha: 0,
        duration: 900,
        ease: 'Quad.in',
        onComplete: () => {
          head.destroy();
          trail.stop();
          scene.time.delayedCall(600, () => trail.destroy());
        },
      });
      scene.time.delayedCall(Phaser.Math.Between(5000, 11000), shoot);
    };
    scene.time.delayedCall(2500, shoot);
  }

  if (hazes.length) {
    const onUpdate = (time: number) => {
      for (const h of hazes) h.ts.tilePositionX = cam.scrollX * h.f + (time / 1000) * h.speed;
    };
    scene.events.on('update', onUpdate);
    scene.events.once('shutdown', () => scene.events.off('update', onUpdate));
  }
  return lm;
}

/** glowing fireflies wandering over the lawn, each a crisp speck with a soft halo, blinking */
function fireflies(scene: Phaser.Scene, worldW: number, G: number, n: number, lm: LightMap) {
  for (let i = 0; i < n; i++) {
    const x = Phaser.Math.Between(150, worldW - 150);
    const y = G - Phaser.Math.Between(40, 300);
    const halo = scene.add.image(x, y, 'glow_soft').setScale(0.9).setTint(0x8aa840).setBlendMode(Phaser.BlendModes.ADD).setDepth(61).setAlpha(0);
    const dot = scene.add.image(x, y, 'mote').setTint(0xf4ffb0).setBlendMode(Phaser.BlendModes.ADD).setDepth(62).setAlpha(0);
    lm.add({ x, y, r: 70, color: 0xd8ff90, a: 0.9, follow: dot });
    const wander = () => {
      if (!dot.active) return;
      const nx = Phaser.Math.Clamp(dot.x + Phaser.Math.Between(-140, 140), 100, worldW - 100);
      const ny = Phaser.Math.Clamp(dot.y + Phaser.Math.Between(-70, 70), G - 340, G - 30);
      scene.tweens.add({ targets: [dot, halo], x: nx, y: ny, duration: Phaser.Math.Between(2200, 4200), ease: 'Sine.inOut', onComplete: wander });
    };
    wander();
    scene.tweens.add({ targets: [dot, halo], alpha: { from: 0, to: 1 }, duration: Phaser.Math.Between(500, 900), yoyo: true, hold: Phaser.Math.Between(300, 1500), repeat: -1, repeatDelay: Phaser.Math.Between(300, 2200), delay: Phaser.Math.Between(0, 3000) });
  }
}
