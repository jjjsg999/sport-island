# Sports Island

A living-room sports game. A PC browser on the TV is the screen, and up to four phones are the controllers, swung like a racket.
Tennis comes first, then bowling, swordplay and golf, all set in Hong Kong.

| Folder | What it holds |
|---|---|
| `src/worker.js` | The room. It passes messages between the PC and the phones |
| `public/swing/` | The arm-swing test and phone controller |
| `public/game/` | The game on the big screen: `tennis.js` holds the rules, `theme.js` the colours, `world.js` the harbourfront, `people.js` the players, `show.js` the drawing, `main.js` everything else |
| `public/bowl/` | Bowling, so far a throw test on one phone: `pins.js` rolls the ball and knocks down the pins, `throw.js` reads the arm, `alley.js` draws the three places, `sound.js` makes the pins, the ball and the echo, `solo.js` runs the test |
| `public/sword/` | Swordplay, so far a check on one phone: `cut.js` reads cuts and blocks, `arena.js` draws the drum stage in the harbour and the swords, `places.js` two more original places (Kai Tak Hangar and Tide Engine), `check.js` runs the check |
| `public/vendor/` | Three.js for drawing and Rapier for the pins |
| `docs/swing-message.md` | The messages that both halves agree on |
| `docs/aiming.md` | How aiming works, version by version, and how to go back |

Every colour is in `public/game/theme.js`, one set for each court: Garden Lawn and Blue Hard Court. `node tools/looks.cjs <folder>` takes pictures of both.

`node tools/alley.cjs <folder>` takes pictures of the bowling places, and `node tools/crash.cjs <folder>` saves the pin sounds as files.

The players come from `public/game/cast.js`. After changing it, run `node tools/faces.cjs` to redraw the portraits.

## Planned

- The full bowling game, then swordplay and golf
- Players making their own character, saved on the phone. A character is already a plain list of features, so this adds a page to choose them

`npm install`, then `npm run dev` to run it and `npm run test:room` to test the room.
