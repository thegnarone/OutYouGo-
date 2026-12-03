// The "imagination" moment: once the kids are in their ordinary toy, crayon doodles of the
// world they are dreaming of swirl out of it, a warm light opens up and fills the screen,
// and the next scene starts as if the room had turned into that place.
import Phaser from 'phaser';
import { Audio } from '../core/Audio';

export function imagine(scene: Phaser.Scene, x: number, y: number, tints: number[], done: () => void) {
  Audio.sfx('imagine');
  const cam = scene.cameras.main;
  // doodles spiral out of the toy
  const keys = ['p_star', 'p_heart', 'p_note', 'p_star', 'twinkle'];
  for (let i = 0; i < 46; i++) {
    const key = keys[i % keys.length];
    const d = scene.add.image(x, y, key).setDepth(95).setScale(0.2).setTint(tints[i % tints.length]).setAlpha(0);
    const a0 = (i / 46) * Math.PI * 6;
    const rad = 120 + i * 14;
    const t = { k: 0 };
    scene.tweens.add({
      targets: t,
      k: 1,
      delay: i * 28,
      duration: 1500,
      ease: 'Sine.out',
      onUpdate: () => {
        const a = a0 + t.k * 2.4;
        d.setPosition(x + Math.cos(a) * rad * t.k, y - 60 + Math.sin(a) * rad * 0.7 * t.k - t.k * 80);
        d.setScale(0.3 + t.k * 1.1).setAngle(t.k * 200).setAlpha(Math.sin(t.k * Math.PI) * 0.95 + 0.05);
      },
      onComplete: () => d.destroy(),
    });
  }
  // a warm bloom that grows from the toy until it fills the screen
  const glow = scene.add.image(x, y - 60, 'glow_soft').setDepth(96).setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0c8).setAlpha(0);
  scene.tweens.add({ targets: glow, alpha: 1, scale: 60 / cam.zoom, duration: 1700, delay: 500, ease: 'Cubic.in' });
  scene.time.delayedCall(1900, () => {
    cam.fadeOut(400, 255, 246, 226);
    cam.once('camerafadeoutcomplete', done);
  });
}
