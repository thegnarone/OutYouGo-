import Phaser from 'phaser';
import { Audio } from './core/Audio';
import { ART } from './art/pixel';
import { PaintFX } from './fx/PaintFX';
import { controls } from './core/Controls';
import { Save } from './core/Save';
import { Boot } from './scenes/Boot';
import { Title } from './scenes/Title';
import { UI } from './scenes/UI';
import { House } from './scenes/House';
import { Yard } from './scenes/Yard';
import { Space } from './scenes/Space';
import { Collection } from './scenes/Collection';
import { Picker } from './scenes/Picker';
import { Pause } from './scenes/Pause';
import { Result } from './scenes/Result';
import { EndCard } from './scenes/EndCard';
import { Pancakes } from './scenes/Pancakes';
import { Socks } from './scenes/Socks';
import { MeteorDodge } from './scenes/MeteorDodge';
import { RingRace } from './scenes/RingRace';

async function start() {
  Save.load();
  // wait briefly for the storybook fonts so canvas text uses them
  try {
    const fonts = (document as any).fonts;
    if (fonts?.load) {
      await Promise.race([
        Promise.all([fonts.load('28px "Patrick Hand"'), fonts.load('600 48px "Fredoka"'), fonts.load('28px "Pixelify Sans"'), fonts.load('600 48px "Pixelify Sans"')]),
        new Promise((res) => setTimeout(res, 2500)),
      ]);
    }
  } catch {
    /* fall back to system fonts */
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1280,
    height: 720,
    backgroundColor: '#f6ecd9',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 2400 }, debug: false } },
    input: { activePointers: 4 },
    pipeline: ART.pixel ? undefined : ({ PaintFX } as any),
    render: ART.pixel ? { pixelArt: true, antialias: false, roundPixels: true } : { antialias: true, roundPixels: false },
    // Each world and mini game is its own scene. Add new worlds to this list.
    scene: [Boot, Title, House, Yard, Space, MeteorDodge, RingRace, Pancakes, Socks, Collection, Picker, Pause, Result, EndCard, UI],
  });
  if (new URLSearchParams(location.search).has('lowfx')) game.registry.set('lowfx', true);
  if (new URLSearchParams(location.search).has('glow')) game.registry.set('glow', true);
  if (new URLSearchParams(location.search).has('nopaint')) game.registry.set('nopaint', true);
  if (ART.pixel) document.body.classList.add('pixel');
  controls.init(game);
  (window as any).__game = game;
  (window as any).__controls = controls;
  (window as any).__audio = Audio;
  (window as any).__save = Save;
}
start();

// Browsers only let sound start from inside a real tap, click or key press. Tablets do not
// count the start of a touch, only its end, so listen for every kind directly on the page.
for (const ev of ['touchend', 'pointerup', 'mouseup', 'click', 'keydown']) {
  window.addEventListener(ev, () => Audio.unlock(), { capture: true, passive: true });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Audio.ctx) Audio.unlock();
});
