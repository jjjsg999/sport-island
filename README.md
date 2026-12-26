# Sports Island

A living-room sports game. A PC browser on the TV is the screen, and up to four phones are the controllers, swung like a racket.
Tennis comes first, then bowling, golf and swordplay, all set in Hong Kong.

| Folder | What it holds |
|---|---|
| `src/worker.js` | The room. It passes messages between the PC and the phones |
| `public/swing/` | The arm-swing test and phone controller |
| `public/game/` | The game on the big screen: `tennis.js` holds the rules, `world.js` the harbourfront, `people.js` the players, `show.js` the drawing, `main.js` everything else |
| `docs/swing-message.md` | The messages that both halves agree on |

`npm install`, then `npm run dev` to run it and `npm run test:room` to test the room.
