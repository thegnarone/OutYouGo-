import Phaser from 'phaser';
import { makeCharacters } from '../art/characters';
import { makeIcons } from '../art/icons';
import { makeProps } from '../art/props';
import { makeScenery } from '../art/scenery';
import { ART, pixelizeAll } from '../art/pixel';
import { makeFxTextures } from '../fx/Atmosphere';

/** Generates every placeholder texture, then opens the title screen. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create() {
    const before = new Set(this.textures.getTextureKeys());
    makeProps(this);
    makeScenery(this);
    makeIcons(this);
    makeCharacters(this);
    makeFxTextures(this);
    if (ART.pixel) pixelizeAll(this, this.textures.getTextureKeys().filter((k) => !before.has(k)));
    this.scene.launch('UI');
    this.scene.start('Title');
  }
}
