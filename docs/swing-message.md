# What the phone and the PC say to each other

The controller and the game both build to this page.

## Joining

Same room as Legends Abroad: `wss://<address>/ws?room=<code>&id=<own id>&role=screen` for the PC, `role=pad` for a phone.
The room code is four letters from `BCDFGHJKLMNPQRSTVWXZ`, or a group's permanent 24-character room.
The own id is 8 to 32 characters of `a-z0-9`, kept on the device so a phone that reconnects is the same player.

- A phone sends one plain message, such as `{"k":"hi"}`. The PC receives it as `["<phone id>", {"k":"hi"}]`.
- The PC sends a list, `[["<phone id>", {...}], ...]`. Each phone receives only its own `{...}`.
- The room itself tells the PC `{"k":"join","id"}` and `{"k":"left","id"}`, and tells phones `{"k":"screen","on":true|false}`.

Over a direct WebRTC link the same plain messages are used, without the id wrapper. `public/swing/link.js` handles all of this for both ends.

Messages that matter carry `i`, a number that counts up, and `s`, the time they were sent on the PC's clock. They go by both routes at once, and the PC keeps whichever copy arrives first.

## Phone to PC

| Message | When |
|---|---|
| `{k:"hi", s, motion, left, q, kind, order, rate}` | On joining. `s` is new each time the page loads, `motion` is false if the player swipes, `left` is left-handed, `who` is the character this phone chose last time, `q` is where the phone pointed when aimed at the TV |
| `{k:"ping", p}` | Clock check. `p` is the phone's own time in ms |
| `{k:"swing", t, power, side, source}` | The moment a swing clearly starts. Sent once per swing, straight away |
| `{k:"peak", t, power, side, top, before, way, dir}` | Follows each swing, once it is past top speed. Refines, never triggers. `way` is where the top of the phone pointed in the middle of the swing. `top` and `before` are the swing's and the take-back's speeds in degrees a second |
| `{k:"turn", q:[x,y,z,w]}` | Phone's orientation, up to 60 times a second directly or 18 through the room, for the live racket |
| `{k:"tap", q, c}` | A button was pressed. `c` names it when there are several. `sport.tennis`, `sport.bowl`, `sport.sword` and `sport.golf` pick a sport, `rails` turns this player's side rails on or off, and `guide` turns this player's guide on the court on or off |
| `{k:"line", x}` | Bowling. Where the ball is lined up, in metres from the middle of the lane, while the finger slides |
| `{k:"arm", a}` | Bowling. How far the arm has swung, in degrees: 0 while holding the ball, minus behind. The bowler on the TV copies it. Golf sends the same for the club, and on a putt also `v`: the speed the ball would leave with after this backswing, so that the strength bar fills along |
| `{k:"face", a}` | Bowling. Which way the whole body is turned to aim, as an angle in radians to the right. Only for the arrows on the lane: the angle of the throw already has it |
| `{k:"go", t, speed, angle}` | Bowling. The ball leaves the hand, straight away. `speed` is in metres a second, `angle` in radians to the right |
| `{k:"throw", x, speed, angle, spin, peak}` | Bowling. About a quarter of a second later, when the wrist has finished turning, everything about that throw. `speed` and `angle` are the same as before; `spin` is new. `angle` is in radians to the right, `spin` from -1 (curves left) to 1 |
| `{k:"blade", b:[6 numbers]}` | Swords. Where the sword points, up to 60 times a second directly or 18 through the room: which way the phone's right side faces, then which way its top points, each as right, up, ahead, seen by the player. Ahead is where the phone pointed as the round began |
| `{k:"cut", t, a, p}` | Swords. A slash, sent just after its fastest moment. `a` is the way the tip went in degrees, 0 to the right and 90 up. `p` is how hard, 0 to 1 |
| `{k:"attack", on}` | Swords. The attack button is held, or let go. Without it everybody guards, with the sword where it points. A sword that points to the left or right takes small steps that way; the PC works that out from `blade` |
| `{k:"point", a}` | Swords, only from phones without a motion sensor. Which way the sword is held: 0 right, 90 up, 180 left |
| `{k:"aim", n, a, end}` | Golf. How far the player has slid the aim, in degrees to the right of what the caddie suggested. `n` is the shot it belongs to, as in every golf message. `end` when the finger lifts |
| `{k:"club", n, d}` | Golf. The next club (`1`) or the one before (`-1`) |
| the same `arm`, for golf | How far round the club is, in degrees: 0 at the ball, minus behind it, plus past it. The golfer on the TV copies it |
| `{k:"set", n}` | Golf. The club rests behind the ball with a thumb on the glass |
| `{k:"practice", n, power}` | Golf. A swing without a thumb on the glass. `power`: 1 is this player's full swing; a putt has `speed` instead, in metres a second |
| `{k:"strike", n, power}` | Golf. The club meets the ball, straight away. A putt has `speed` |
| `{k:"shot", n, power, start, bend, peak, back, thru}` | Golf. About a quarter of a second later, when the hands have shown what they meant, everything about that shot. `start` is in degrees to the right, `bend` from -1 (left) to 1. The ball is already on its way, and eases onto its real path |
| `{k:"rtc", d}` | Setting up the direct link |

- `t`: ms on the **PC's** clock (`performance.now()` of the PC page), worked out from the clock checks. This is when the swing happened, not when the message arrived.
- `power`: 0 to 1. A normal swing is about 0.7.
- `side`: `"forehand"`, `"backhand"` or `"overhead"`, for a right-handed player unless the phone is set to left-handed.
- `way`: degrees to the left, seen from above, from any starting point. The PC compares it with the same person's earlier swings. Left out when the phone points nearly straight up or down.
- `dir`: from a swipe only, -1 (to the left) to 1 (to the right).

`way` and `dir` are used only when Aiming is set to Timing + swing.
- `source`: `"motion"`, `"swipe"` or `"key"`.

The PC decides what a swing means. While a player is serving, the first swing tosses the ball and the second hits it.

During a replay the phones get a `hint` with the text "Replay" and the button "Skip". A `tap` without `c` from anybody skips it. Everything else a player does is ignored until it ends, apart from letting go of the attack button. `replay.best`, `replay.every` and `replay.off` choose when there are replays.

## PC to phone

| Message | Meaning |
|---|---|
| `{k:"seat", n, who, on}` | You are player `n`, 1 to 4, playing as `who` from `public/game/cast.js`. `on` is how fast a swing must be, in degrees a second. `court` is the court on the TV, `lawn` or `hard`, so the phone can match its colours |
| `{k:"pong", p, t}` | Answer to a ping: the phone's `p` back, and the PC's time `t` |
| `{k:"hint", text, btn, sub, rows, small}` | Short line to show, such as "Your serve", with a button if `btn` is given, rows of choices `[[title, [[id, label, on, colour], ...]], ...]`, characters to pick from `cast: {me, taken}`, how easily to notice a swing `feel: {on, snap}`, and a small corner button. `guide`: true or false shows the switch for the guide on the court, and how it stands now |
| the same `hint`, for bowling | `quiet`: do not listen for racket swings. `lane: {n, x, pins, tip}`: it is this player's go, with ball number `n`, lined up at `x`, and these pins standing. `rails`: shows the switch for side rails. `sports: [[id, name], ...]`: pictures to pick a sport from |
| the same `hint`, for swords | `duel: {on, aim}`: this player is fighting. With `aim`, the phone is still being pointed at the TV before the round, and slashes don't count |
| the same `hint`, for golf | `golf: {n, club, name, far, need, putt, real, swap, how, first}`: it is this player's shot, number `n`, with this club, `far` metres from the hole. `need` is how hard, as `power` or `speed` above; `how` says it in words. `real` is the harder way of playing, and `swap` is false when only one club will do |
| `{k:"probe", n, gap}`, `{k:"report", text}` | Used by the swing test only |
| `{k:"feel", kind}` | `"hit"`, `"perfect"`, `"miss"`, `"turn"` when it is your go, `"clang"` when two swords meet, `"hurt"` when you are hit, `"open"` when you have blocked a slash and can hit back, or `"counter"` when that lands. The phone plays the sound |
| `{k:"rtc", d}` | Setting up the direct link |

## Adjusting for the TV

The PC keeps one number per living room, `tvDelay` in ms, from the calibration test. The game adds it to the ideal moment to hit, because the picture reaches the player that much late.
