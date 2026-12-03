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
import { Bedroom } from './scenes/Bedroom';
import { CarRace } from './scenes/CarRace';
import { DogCourse } from './scenes/DogCourse';
import { TrackBuilder } from './scenes/TrackBuilder';
import { BlanketFort } from './scenes/BlanketFort';
import { Yard } from './scenes/Yard';
import { Space } from './scenes/Space';
import { Pockets } from './scenes/Pockets';
import { Cowboy } from './scenes/Cowboy';
import { Sea } from './scenes/Sea';
import { Jukebox } from './scenes/Jukebox';
import { SeaBattle } from './scenes/SeaBattle';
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
        Promise.all([fonts.load('28px "Patrick Hand"'), fonts.load('40px "Gochi Hand"'), fonts.load('600 48px "Fredoka"'), fonts.load('28px "Pixelify Sans"'), fonts.load('600 48px "Pixelify Sans"')]),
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
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 2400 }, debug: false, fixedStep: false } },
    input: { activePointers: 4 },
    pipeline: ART.pixel ? undefined : ({ PaintFX } as any),
    render: ART.pixel ? { pixelArt: true, antialias: false, roundPixels: true } : { antialias: true, roundPixels: false },
    // Each world and mini game is its own scene. Add new worlds to this list.
    scene: [Boot, Title, House, Bedroom, CarRace, DogCourse, TrackBuilder, BlanketFort, Yard, Space, Cowboy, Sea, SeaBattle, Jukebox, MeteorDodge, RingRace, Pancakes, Socks, Collection, Pockets, Picker, Pause, Result, EndCard, UI],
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

// Browsers and GitHub Pages keep the old page for a while after an update. Check for a
// newer build once at start, and reload into it (once per session) if there is one.
(async () => {
  try {
    const mine = Array.from(document.scripts).map((s) => s.src).find((s) => /assets\/index-[^/]+\.js/.test(s));
    if (!mine) return;
    const res = await fetch(`./index.html?check=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const latest = (await res.text()).match(/assets\/index-[^"']+\.js/)?.[0];
    if (latest && !mine.endsWith(latest) && sessionStorage.getItem('oyg-updated') !== latest) {
      sessionStorage.setItem('oyg-updated', latest);
      location.reload();
    }
  } catch {
    /* offline or blocked: keep playing this copy */
  }
})();
