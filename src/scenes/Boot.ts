import Phaser from 'phaser';
import { makeCharacters } from '../art/characters';
import { makeIcons } from '../art/icons';
import { makeProps } from '../art/props';
import { makeScenery } from '../art/scenery';

/** Generates every placeholder texture, then opens the title screen. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create() {
    makeProps(this);
    makeScenery(this);
    makeIcons(this);
    makeCharacters(this);
    this.scene.launch('UI');
    this.scene.start('Title');
  }
}
