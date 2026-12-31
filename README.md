# Sports Island

A living-room sports game. A PC browser on the TV is the screen, and up to four phones are the controllers, swung like a racket.
Tennis comes first, then bowling, swordplay and golf, all set in Hong Kong.

| Folder | What it holds |
|---|---|
| `src/worker.js` | The room. It passes messages between the PC and the phones |
| `public/swing/` | The arm-swing test and phone controller |
| `public/game/` | The game on the big screen: `tennis.js` holds the rules, `theme.js` the colours, `world.js` the harbourfront, `people.js` the players, `show.js` the drawing, `main.js` everything else |
| `public/bowl/` | Bowling. `bowling.js` has the rules, the turns and the computer's bowlers; `pins.js` rolls the ball and knocks down the pins, in the background through `roller.js`; `alley.js` draws the three places and up to four lanes, `bowler.js` the people, `stage.js` the picture, `sound.js` the pins and the echo; `game.js` ties it to the TV page. `throw.js` reads the arm on the phone. `index.html` and `solo.js` are the throw test on one phone, with a curve test whose copied results hold whole throws (`throwTrace.replay` in `throw.js` plays them back; `tests/real` keeps some, and `node tests/same-play.cjs` checks that the curve test, the ordinary throw test and the TV game all make the same of them) |
| `public/sword/` | Sword duels. `cut.js` reads slashes on the phone; `blade.js` is the sword of light; `duel.js` has the rules and the computer's fighters, and can be tested without a page; `arena.js` draws the drum stage in the harbour, `places.js` two more original places (Kai Tak Hangar and Tide Engine), `fighter.js` the people, `ring.js` the picture; `game.js` ties it to the TV page. `index.html` and `check.js` are the sword check on one phone |
| `public/golf/` | Golf. `club.js` reads the swing, and `pad.js` is golf on the phone; `flight.js` flies, bounces and rolls the ball, and putts; `range.js` draws the practice ground; `holes.js` is the shape of the three holes, `course.js` draws them, `golfer.js` is the player and the clubs, `brain.js` is how the caddie and a computer player choose a shot, and `think.js` lets them do it beside the game; `stage.js` is the picture: cameras, the little map and replays; `game.js` ties it to the TV page; `watch.html` and `watch.js` show a computer player going round (`?hole=1` to `3`, `?who=poppy`, `?left`, `?slow`, `?seed=`); `index.html` and `solo.js` are the test, whose copied results hold whole swings (`clubTrace.replay` in `club.js` plays them back; `tests/real/golf-1.txt` keeps sixteen real ones, and `tests/golf-real.test.cjs` checks that each does what the player meant, also with a stop at the top of the swing); `putts.html` and `putts.js` are the putting play test: the game's own phone screen without a TV (`tests/golf-putts.cjs`; `tests/real/putts-1.txt` keeps the first one that was played). The flag is out for every shot from the green. |
| Replays | `public/game/replay.js` is shared by every sport: slow motion, the tape that keeps the last seconds, what counts as a best moment (`RULES`), the highlights, and showing them. Tennis makes its replays in `show.js` and `main.js`, bowling in `public/bowl/again.js` and `stage.js`, swords in `public/sword/ring.js`, golf in `public/golf/stage.js`. On the golf page and the bowling phone test, `?replays=every` or `off` changes when they come |
| Pause | In `public/game/main.js`, for every sport: any player's phone, Esc or P on the keyboard, or the button that shows when the mouse moves. A sport can add its own to the menu: `rows(true)` for its settings, `quick(f)` for what belongs to one player, `aids(f)` for the guide and the rails. `node tests/pause.cjs` checks all four |
| Music | `public/game/music.js` plays it, `public/audio/` holds the pieces, `tools/music/` the notes they are made from, and `docs/music.md` says what plays when |
| `public/vendor/` | Three.js for drawing and Rapier for the pins |
| `docs/swing-message.md` | The messages that both halves agree on |
| `docs/music.md` | What the game tells a music player, and how to plug one in |
| `docs/aiming.md` | How aiming works, version by version, and how to go back |

Every colour is in `public/game/theme.js`, one set for each court: Garden Lawn and Blue Hard Court. `node tools/looks.cjs <folder>` takes pictures of both.

`node tools/alley.cjs <folder>` takes pictures of the bowling places, and `node tools/crash.cjs <folder>` saves the pin sounds as files. `node tools/duel.cjs <folder>` takes pictures of moments in a duel, and `node tests/duel.test.cjs --levels` shows how hard the computer's three levels are.

The players come from `public/game/cast.js`. After changing it, run `node tools/faces.cjs` to redraw the portraits.

## Planned

- Six more holes of golf
- Players making their own character, saved on the phone. A character is already a plain list of features, so this adds a page to choose them

`npm install`, then `npm run dev` to run it and `npm run test:room` to test the room.
