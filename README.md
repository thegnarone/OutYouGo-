# Out You Go!

**Play it here: https://thegnarone.github.io/OutYouGo-/**

Works in any modern browser on a tablet, phone or computer. No install. Tap once to start the sound.

A calm side-scroller for two siblings and their dog. Mom sends the kids outside; the house and
backyard are the hub, and a hidden cardboard-box rocket leads to the first world (space).
No fail state, no damage. Progress saves in the browser.

## How to play

**On a tablet or phone**
- Hold anywhere on the left side of the screen and drag to walk. Drag farther to run.
- The big round button on the right does whatever its label says: Talk, Swing, Pick up, Go outside... With nothing nearby it calls the dog.
- The arrow button jumps. The small heart button holds hands with the little one.
- Pause is the button at the top right. The square-corners button next to it goes full screen; tap it again (or swipe or press Esc) to leave.

**On a computer** (two players can share one keyboard)

| | Player 1 (big kid) | Player 2 (little kid) |
|---|---|---|
| Move | A / D | Arrow keys |
| Jump | W or Space | Up arrow |
| Run | Left Shift | Right Shift |
| Use / talk / pick up | E | Enter |
| Hold hands | Q | / |
| Join / leave | | Enter joins, Backspace leaves |

- Esc or P pauses and shows the controls. F toggles full screen. Arrow keys drive Player 1 until Player 2 joins.
- Gamepads: stick or d-pad, A jump, X use, B or a trigger to run, Y hold hands. Any button on a second gamepad joins as Player 2.
- When nobody plays the little kid, they follow along on their own. The dog is never controlled; pet him to bring him along.

**Where to go:** walk out the back door into the yard, explore to the right, and find the cardboard rocket to fly to space. Collect stars, bugs, rocks and treasures; they show up on the shelves at home.

Add `?pixel` to the address for the pixel art style, or `?nopaint` to turn off the painting effect on a slow device.

## Run it yourself

```
npm install
npm run dev      # play at http://localhost:5173
npm run build    # static site in dist/
```

Every push to `main` rebuilds the game and publishes it to the `gh-pages` branch through GitHub Actions (`.github/workflows/pages.yml`).

## What is in Milestone 1

- House: kitchen intro with Mom, bug jars, rock shelf, treasure box and sticker book (tap a find for a fact), pancake flipping and sock matching.
- Yard: dog bed, fetch, tire swing, wagon, sandbox, sprinkler rainbow, puddles, flower bed with bugs and butterflies, a cat, dog dig spots, and the hidden rocket.
- Dog (AI only): waits to be petted or whistled for, follows, minds the toddler, digs up rare finds, fetches, boosts the toddler, shakes off water, zoomies, idle gags, space helmet.
- Space world: low-gravity moons, bounce craters, a shy alien, 15 stars and 3 constellations, Meteor Dodge and Ring Race with Easy / Normal / Tricky / Expert, the Star Lantern, then "Dinner time!" and the walk home.
- 26 collectibles, 6 stickers, progress saved in localStorage.

## Where things live

- `src/config/collectibles.ts`, `src/config/worlds.ts`: data for collectibles, stickers, worlds and challenges.
- `src/art/`: all art is drawn in code and registered under texture keys; `pixel.ts` turns it into pixel art. Replace a key with a loaded PNG or spritesheet of the same size to swap art.
- `src/fx/`: mood lighting and ambience (haze, light shafts, fireflies).
- `src/scenes/PlayScene.ts`: shared base for walk-around scenes (kids, toddler AI, dog, camera, pickups).
- `src/scenes/`: one scene per place, world and mini game. New worlds extend `PlayScene` and are listed in `src/main.ts`.
- `src/entities/`: `Kid`, `ToddlerBrain`, `Dog`.
- `src/core/`: controls, save data, synthesized audio.
