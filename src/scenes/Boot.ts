import Phaser from 'phaser';
import { makeCharacters } from '../art/characters';
import { makeIcons } from '../art/icons';
import { makeProps } from '../art/props';
import { makeScenery } from '../art/scenery';
import { makeCowboyArt } from '../art/cowboy';
import { ART, pixelizeAll } from '../art/pixel';
import { oilJobs } from '../art/oil';
import { label, INK } from '../ui/widgets';
import { preloadPainted, applyPainted, paintedKeys } from '../art/painted';
import { SKIP_DRAW } from '../art/paint';
import { makeFxTextures } from '../fx/Atmosphere';

/** Generates every placeholder texture, then opens the title screen. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    preloadPainted(this);
  }
  create() {
    const before = new Set(this.textures.getTextureKeys());
    const tm: Record<string, number> = {};
    const step = (name: string, fn: () => void) => {
      const t = performance.now();
      fn();
      tm[name] = Math.round(performance.now() - t);
    };
    paintedKeys(this).forEach((k) => SKIP_DRAW.add(k));
    step('props', () => makeProps(this));
    step('cowboy', () => makeCowboyArt(this));
    step('scenery', () => makeScenery(this));
    step('icons', () => makeIcons(this));
    step('characters', () => makeCharacters(this));
    step('fx', () => makeFxTextures(this));
    SKIP_DRAW.clear();
    let swappedList: string[] = [];
    step('painted', () => (swappedList = applyPainted(this)));
    (window as any).__bootMs = tm;
    const swapped = new Set(swappedList);
    const made = this.textures.getTextureKeys().filter((k) => !before.has(k) && !swapped.has(k) && !k.startsWith('ai_'));
    this.t0 = performance.now();
    if (ART.pixel) {
      pixelizeAll(this, made);
      return this.done();
    }
    // the brushwork takes a few seconds, so show the canvas filling in
    this.jobs = oilJobs(this, made);
    this.total = this.jobs.length;
    this.cameras.main.setBackgroundColor('#efe2c8');
    label(this, 640, 318, 'Painting the world…', 44, INK);
    const g = this.add.graphics();
    g.fillStyle(0xd9c7a3, 1);
    g.fillRoundedRect(400, 372, 480, 22, 11);
    this.bar = this.add.graphics();
  }

  private jobs: (() => void)[] = [];
  private total = 0;
  private t0 = 0;
  private bar?: Phaser.GameObjects.Graphics;
  private frames = 0;

  update() {
    if (!this.bar) return;
    // let the loading screen draw once before the heavy work starts
    if (this.frames++ < 2) return;
    const until = performance.now() + 40;
    while (this.jobs.length && performance.now() < until) this.jobs.shift()!();
    const f = 1 - this.jobs.length / Math.max(1, this.total);
    this.bar.clear();
    this.bar.fillStyle(0xc9783c, 1);
    this.bar.fillRoundedRect(400, 372, Math.max(22, 480 * f), 22, 11);
    if (!this.jobs.length) {
      this.bar = undefined;
      this.done();
    }
  }

  private done() {
    (window as any).__artMs = Math.round(performance.now() - this.t0);
    this.scene.launch('UI');
    this.scene.start('Title');
  }
}
