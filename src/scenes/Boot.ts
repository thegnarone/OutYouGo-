import Phaser from 'phaser';
import { makeCharacters } from '../art/characters';
import { makeIcons } from '../art/icons';
import { makeProps } from '../art/props';
import { makeScenery } from '../art/scenery';
import { makeCowboyArt } from '../art/cowboy';
import { ART, pixelizeAll } from '../art/pixel';
import { oilAll } from '../art/oil';
import { makeFxTextures } from '../fx/Atmosphere';

/** Generates every placeholder texture, then opens the title screen. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create() {
    const before = new Set(this.textures.getTextureKeys());
    makeProps(this);
    makeCowboyArt(this);
    makeScenery(this);
    makeIcons(this);
    makeCharacters(this);
    makeFxTextures(this);
    const made = this.textures.getTextureKeys().filter((k) => !before.has(k));
    const t0 = performance.now();
    if (ART.pixel) pixelizeAll(this, made);
    else oilAll(this, made);
    (window as any).__artMs = Math.round(performance.now() - t0);
    this.scene.launch('UI');
    this.scene.start('Title');
  }
}
