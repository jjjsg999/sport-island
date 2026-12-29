# Music and jingles: how they plug in

The game announces every moment that music could need, and the player in `public/game/music.js` listens and decides what to play.

```js
globalThis.MUSIC = {
  cue(name, data) {},  // something happened: the table below
  audio(context) {},   // the game's AudioContext, after the first click or key on the PC. Called again on later clicks
  rows: () => [],      // choices for the Settings page, on the TV and on the first player's phone: [[title, [[id, label, on], ...]], ...]. Every id starts with 'music.'
  press(id) {},        // one of them was chosen
  jingles: true        // real jingles play, so the game leaves out its own few notes for a strike, a spare, a good hole and a win
};
```

Files: `public/game/music.js` is the player and decides everything. The pieces are in `public/audio/`, and `tools/music/` holds the notes they are made from.

## What plays when

| Where | What |
|---|---|
| Choosing a sport, every menu | Breezy (`menu`). A short welcome for each phone that joins, one step higher for every player |
| Tennis | Court intro until the first serve is hit. Then only the game's sounds while the ball is in play. Deuce, game point and changeover before a serve |
| Bowling | The lounge, all the way through. It draws back while a ball rolls. Strike, spare, two in a row, three or more in a row |
| Swords | "Ready" builds up for 2.6 seconds and lands with "Fight!", and the contest goes on from that beat. Its four layers follow `sword.level`. After a block it holds its breath, and a counter-attack brings in the whole orchestra for two bars. A flourish for a round won or lost |
| Golf | A quiet tune between shots. It stops while the ball is in the air. A jingle for every score |
| End of a game | That sport's own piece for at least 14 seconds, and until the best moments have been shown. Then Skipping (`outro`) until somebody plays again or goes back to the menu |

There are two switches, in Settings and in the pause menu, both on to begin with. **Music**: On, Quiet, Off. **Jingles**: On, Off. A jingle is a short piece for a moment: somebody joins, a strike, a spare, a golf score, a round won or lost. “Ready” before a duel belongs to the music. With only the jingles on, a game still ends with the first bars of its results piece.

## Signals

`mine` and `won` are true when it was a real player, not the computer. Signals stop while the menu shows its demonstration game, apart from `scene`, `join` and `leave`.

| Signal | Data | When |
|---|---|---|
| `scene` | `phase, sport, paused, replay, highlights` | Any of these changed. `phase`: `pick` (choosing a sport), `menu` (that sport's menu), `warm` (tennis warm-up), `match`, `end` (final score). `replay`: a replay fills the TV |
| `join` | `n, who` | A phone joined as player `n`, with the character `who`. Once for each visit, not for a short loss of connection |
| `leave` | `n` | A phone has been gone for 5 seconds |
| `tennis.start` | `people` | The match begins |
| `tennis.serve` | `points, games, deuce, gamePoint` | Before each serve, except the very first |
| `tennis.rally` | | The serve is hit. From here to the next `tennis.point`, only the game's own sounds |
| `tennis.point` | `mine, why` | `why`: `net`, `out`, `winner` or `ace` |
| `tennis.game` | `mine, games` | A game is won |
| `tennis.end` | `won` | The final score |
| `bowl.start` | `people` | The game begins |
| `bowl.turn` | `mine` | The next bowler, when people take turns |
| `bowl.release` | `mine` | The ball leaves the hand |
| `bowl.result` | `kind, streak, down, mine` | `kind`: `strike`, `spare`, `gutter`, `miss` or `some`. `streak`: strikes in a row |
| `bowl.end` | `won, score` | The final score |
| `sword.round` | `round` | The fighters face each other |
| `sword.fight` | | "Fight!" |
| `sword.level` | `level` | How tense it is: 0 as the round starts, 1 after a hit, 2 after four hits, 3 with somebody's back to the edge. It can also go down |
| `sword.hit` | `mine` | A slash lands |
| `sword.open` | `mine` | A slash was blocked: the blocker has about a second to hit back |
| `sword.counter` | `mine` | A counter-attack lands. The biggest moment of a duel |
| `sword.fall` | `mine, last` | Somebody falls and the round is over. `last`: so is the duel |
| `sword.end` | `won` | The final score |
| `golf.hole` | `hole, par` | The camera flies over the hole, for about 6 seconds. It can be skipped |
| `golf.shot` | `mine, putt` | The ball is struck. From here to `golf.landed`, only the game's own sounds |
| `golf.landed` | `mine, wet, putt, holed, left` | The ball has stopped. `left`: metres to the hole |
| `golf.holed` | `mine, shots, par` | In the hole. `shots - par` picks the jingle; `shots` 1 is a hole in one |
| `golf.card` | | The table of scores between two holes, for 4 seconds |
| `golf.end` | `won, over` | The final score. `over`: shots over par |

`tests/replay-game.cjs tennis 1 --cues` (or `bowl 1`, `sword 1`) and `tests/golf-game.cjs` play whole matches and list what a player would hear about.
