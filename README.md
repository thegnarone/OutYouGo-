# Out You Go!

A calm, low-stress 2D side-scroller for two siblings and their dog. Mom sends the kids
outside; the house and backyard are the hub, and a hidden cardboard-box rocket leads to
the first fantasy world. No fail state, no damage.

Built with TypeScript, Phaser 3 and Vite. Runs as a static site (GitHub Pages ready).

## Run it

```
npm install
npm run dev      # play at http://localhost:5173
npm run build    # static site in dist/ (relative paths, works on GitHub Pages)
```

The soft glow is painted into the art. Add `?glow` to the URL to try an extra WebGL bloom pass (it turns itself off on slow devices).

## Controls

| | Player 1 (6-year-old) | Player 2 (3-year-old) |
|---|---|---|
| Move | A / D | Arrow keys |
| Jump | W or Space | Up arrow |
| Run | Left Shift | Right Shift |
| Interact (touch, pick up, pet, ride) | E | Enter |
| Hold hands | Q | / |
| Join / leave | | Enter joins, Backspace leaves |

- Arrow keys also drive Player 1 until Player 2 joins.
- Gamepads: stick or d-pad, A jump, X interact, B or a trigger to run, Y hold hands. Any button on a second gamepad joins as Player 2.
- Touch: on-screen buttons for Player 1. In Ring Race the rocket follows a finger.
- Interact with nothing nearby whistles for the dog. When Player 2 is idle the toddler follows on their own.

## What is in Milestone 1

- House: kitchen intro with Mom, bug jars, rock shelf, treasure box and sticker book (tap a find for a fact), pancake flipping and sock matching.
- Yard: dog bed, fetch, tire swing, wagon, sandbox, sprinkler rainbow, puddles, flower bed with bugs and butterflies, a cat, dog dig spots, and the hidden rocket.
- Dog (AI only): waits to be petted or whistled for, follows, minds the toddler, digs up rare finds, fetches, boosts the toddler, shakes off water, zoomies, idle gags, space helmet.
- Space world: low-gravity moons, bounce craters, a shy alien, 15 stars and 3 constellations, Meteor Dodge and Ring Race with Easy / Normal / Tricky, the Star Lantern, then "Dinner time!" and the walk home.
- 26 collectibles, 6 stickers, progress saved in localStorage.

## Where things live

- `src/config/collectibles.ts`, `src/config/worlds.ts`: data for collectibles, stickers, worlds and challenges.
- `src/art/`: all placeholder art is drawn in code and registered under texture keys. Replace a key with a loaded PNG or spritesheet of the same size to swap art.
- `src/scenes/PlayScene.ts`: shared base for walk-around scenes (kids, toddler AI, dog, camera, pickups).
- `src/scenes/`: one scene per place, world and mini game. New worlds extend `PlayScene` and are listed in `src/main.ts`.
- `src/entities/`: `Kid`, `ToddlerBrain`, `Dog`.
- `src/core/`: controls, save data, synthesized audio.
