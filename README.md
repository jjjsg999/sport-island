# Sports Island

A living-room sports game. A PC browser on the TV is the screen, and up to four phones are the controllers, swung like a racket.
Tennis comes first, then bowling, golf and swordplay, all set in Hong Kong.

| Folder | What it holds |
|---|---|
| `src/worker.js` | The room. It passes messages between the PC and the phones |
| `public/swing/` | The arm-swing test and phone controller |
| `public/game/` | The game on the big screen: `tennis.js` holds the rules, `theme.js` the colours, `world.js` the harbourfront, `people.js` the players, `show.js` the drawing, `main.js` everything else |
| `docs/swing-message.md` | The messages that both halves agree on |

Every colour is in `public/game/theme.js`, one set for each court: Garden Lawn and Blue Hard Court. `node tools/looks.cjs <folder>` takes pictures of both.

The players come from `public/game/cast.js`. After changing it, run `node tools/faces.cjs` to redraw the portraits.

## Planned

- Bowling, then golf and swordplay
- Players making their own character, saved on the phone. A character is already a plain list of features, so this adds a page to choose them
- A harder way to play tennis, where the direction of the swing steers the ball

`npm install`, then `npm run dev` to run it and `npm run test:room` to test the room.
