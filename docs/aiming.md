# How aiming works, version by version

Each version is kept on its own branch, with its own test link, so it can be played again or brought back.

## Version 1: Timing + swing as first tried (26 December 2026)

- Commit `f036ce9`, branch `aiming-first`. Never push anything else to that branch. Test link: https://aiming-first-sport-island.jjjsg999.workers.dev/game/
- Owner's verdict on 27 December: likes timing and swing together, but the swing should count for more, and too many balls land in the middle.

| What | Value |
|---|---|
| Timing alone: side targets | 84% of the way to the edge |
| Timing + swing: side targets from timing | 60% of the way to the edge |
| Timing + swing: how far the swing can push the ball | up to 36% more |
| Half-width of the middle, in seconds | Easy 0.13, Medium 0.12, Hard 0.11 |
| Best early moment | middle + 0.12 s before |
| Best late moment | middle + 0.10 s after |
| Swing direction ignored below | 5 degrees from usual |
| Swing direction at full strength from | 25 degrees from usual |
| Usual swing | the first 4 strokes on the side the ball came to |
| Guide on the court | always on, solid colours |
| Words after each stroke | always |

"The edge" is 3.35 m from the centre in singles and 4.55 m in doubles.

How it plays: a swing right across, on time, still landed in the middle third of the court 93% of the time in simulation. The game also sometimes learned someone's "usual" swing from their arm coming home, which hid real leans.

### Going back to version 1

`git checkout f036ce9 -- public tests docs/swing-message.md`, then commit. Nothing else in the game depends on the aiming.

## Version 2: the swing counts for more (27 December 2026)

Same words and measures as version 1.

| What | Value |
|---|---|
| Timing alone: side targets | 84% of the way to the edge, as before |
| Timing + swing: side targets from timing | 40% of the way to the edge |
| Timing + swing: how far the swing can push the ball | up to 76% more |
| Timing sensitivity, a new setting | Low keeps the old middle, Medium (standard) 65% of it, High 42% of it |
| Half-width of the middle on Medium sensitivity, in seconds | Easy 0.08, Medium 0.08, Hard 0.07 |
| Best early and late moments | follow the size of the middle |
| Late target in a long rally | never shorter than 0.075 s |
| Swing direction ignored below | 3 degrees from usual |
| Swing direction at full strength from | 18 degrees from usual |
| Usual swing | learned from the first stroke on, separately for forehand, backhand and serve, and only from real strokes |
| Guide on the court | alone: on. With other people: off, each phone can turn on its own, half see-through |
| Words after each stroke | only when playing alone |

The same swing right across, on time, now lands in the middle third 55% of the time. Those numbers count a third of the swings as straight.

Where the numbers are: `SIDE`, `PUSH` and `SENSE` near the top of `public/game/tennis.js`, `swingLean` at the end of it, and `DIM` in `public/game/show.js`.
