// duel.js: the rules of a duel, and the computer's fighters. No page and no pictures, so it can be tested on its own.
// Two fighters stand on a round stage, one at each end of a line through its middle. A slash that lands pushes the other one back.
// A guard held across the slash stops it, and whoever slashed is staggered for a moment. Whoever is pushed off the stage loses the round.
(function (root) {
'use strict';
const { abs, min, max, random, cos, sin, PI } = Math, D = PI / 180, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const EDGE = 2.75, GAP = 1.75, REACH = .085, REST = .3, STAGGER = .95, FLINCH = .34, PUSH = [.35, .3], CROSS = 38; // CROSS: how far across a slash the guard must be, in degrees
// tell: how long the computer draws back before it slashes. hold: how long it keeps a guard. open: how often it drops its guard. read: how often it sees through a guard. back: how often it answers when the other is staggered.
// quick: how often it turns its guard to meet a slash that is already coming. wise: how often it covers up after it was hit.
const LEVELS = [{ name: 'Easy', tell: .8, hold: [.9, 1.7], open: .42, read: .2, back: .45, quick: .12, wise: .45, power: [.15, .45] }, { name: 'Medium', tell: .56, hold: [.6, 1.2], open: .2, read: .5, back: .8, quick: .42, wise: .75, power: [.35, .7] }, { name: 'Hard', tell: .4, hold: [.35, .8], open: .08, read: .8, back: 1, quick: .68, wise: .95, power: [.5, .9] }];
// The angle between two lines, 0 to 90. A slash is seen by its own fighter; the other one sees it mirrored.
const between = (a, b) => { const d = abs(((a - b) % 180 + 180) % 180); return min(d, 180 - d); }, mirror = a => 180 - a, stops = (guard, slash) => between(guard, mirror(slash)) >= CROSS;

// o: { players: [{ human, left, level }], wins: rounds needed, on(what, data), random }. With three or four players the winner stays on, and the loser goes to the back of the queue.
root.duelMatch = function (o) {
  const rnd = o.random || random, on = o.on || (() => {}), pick = ([a, b]) => lerp(a, b, rnd()), many = o.players.length > 2, M = { T: 0, state: 'intro', t: 0, round: 0, over: false, many, need: o.wins || 2, clash: 0, winner: null };
  const P = M.players = o.players.map((q, i) => ({ i, level: 0, ...q, was: q.human, wins: 0, hits: 0, blocks: 0, falls: 0 })); M.queue = P.map(p => p.i);
  // side 1 stands nearer to the first picture and looks towards minus z; side -1 looks back at it.
  const fighter = (i, side) => ({ p: P[i], i, side, z: side * GAP / 2, v: 0, guard: false, line: 90, dir: [.1, .5, .85], cut: null, cool: 0, stun: 0, flinch: 0, safe: 0, ai: { do: 'hold', t: .4 + rnd() * .5, line: 0, angle: 0 }, last: null });
  M.f = [null, null]; const other = f => M.f[f === M.f[0] ? 1 : 0]; M.of = i => M.f.find(f => f && f.i === i) || null; M.other = other;
  function round() { M.round++; M.state = 'intro'; M.t = 0; const [a, b] = M.queue; M.f = [fighter(a, 1), fighter(b, -1)]; on('intro', { round: M.round, f: M.f }); }
  M.start = () => { round(); };
  // What people do. angle: the way the tip goes, seen by its own fighter: 0 right, 90 up. power: 0 to 1.
  M.cut = (i, angle, power = .5) => { const f = M.of(i); if (!f || M.state !== 'fight' || f.cut || f.cool > 0 || f.stun > 0 || f.flinch > 0 || f.guard) return false; f.cut = { angle, power: clamp(power, 0, 1), t: 0 }; f.last = angle; on('cut', { f, angle, power: f.cut.power }); { const g = other(f), a = g.ai; if (!g.p.human && a.do === 'hold' && !(g.stun > 0) && !stops(a.line, angle) && rnd() < LEVELS[g.p.level].quick) { a.line = g.line = mirror(angle) + 90; a.t = max(a.t, .3); } } return true; };
  M.guard = (i, yes, line) => { const f = M.of(i); if (!f) return; if (line != null) f.line = line; if (yes && f.cut && f.cut.t < REACH) { f.cut = null; f.cool = 0; } /* a quick move into a guard can look like a slash */ const now = yes && !(f.stun > 0); if (now !== f.guard) { f.guard = now; on('guard', { f, on: now }); } f.want = yes; };
  M.blade = (i, dir) => { const f = M.of(i); if (f) f.dir = dir; };
  function land(f) {
    const g = other(f), c = f.cut; f.cut = null; f.cool = REST; if (g.safe > 0) return;
    if (g.cut) { g.cut = null; g.cool = f.cool = REST + .12; f.v = f.side * 2.1; g.v = g.side * 2.1; on('clash', { f, g }); return; } // both at once
    if (g.guard && stops(g.line, c.angle)) { f.stun = STAGGER; f.guard = false; g.p.blocks++; f.v = f.side * 1.1; on('block', { f, g, angle: c.angle }); return; }
    const push = (PUSH[0] + PUSH[1] * c.power) * (g.stun > 0 ? 1.15 : 1); g.v = g.side * push * 6; g.flinch = FLINCH; g.safe = .36; g.stun = min(g.stun, .1); f.p.hits++; on('hit', { f, g, angle: c.angle, power: c.power, through: g.guard }); g.guard = false; if (!g.p.human) { const a = g.ai; if (rnd() < LEVELS[g.p.level].wise) { a.do = 'hold'; a.line = mirror(c.angle) + 90; a.t = .5 + rnd() * .6; } else if (a.do === 'tell') a.t += .15; }
  }
  // A computer's fighter: guard, or drop it, then draw back and slash. The drawing back shows which way the slash will come.
  function think(f, dt) {
    const a = f.ai, L = LEVELS[f.p.level], g = other(f), go = (what, t) => { a.do = what; a.t = t; }; a.t -= dt; if (f.stun > 0) { f.guard = false; go('hold', .1); aimAt(f, dt, [.5, -.35, .55]); return; }
    const slashes = [-90, -90, -135, -45, 0, 180, 90], ready = () => { let c = slashes[rnd() * slashes.length | 0]; if (g.guard && rnd() < L.read) { c = mirror(g.line); if (sin(c * D) > .3) c += 180; } a.angle = c; go('tell', L.tell * (g.stun > 0 ? .55 : 1)); on('tell', { f, angle: c }); };
    // On guard, the blade points up, or across the body when it lies level.
    if (a.do === 'hold') { const c = cos(a.line * D), s = sin(a.line * D); f.guard = true; f.line = a.line; { const w = abs(s) > .5 ? s > 0 ? 1 : -1 : c > 0 ? -1 : 1; aimAt(f, dt, [c * .93 * w, s * .93 * w, .32]); } if (g.stun > .35 && !a.saw) { a.saw = true; if (rnd() < L.back) { ready(); return; } } if (!(g.stun > 0)) a.saw = false; if (a.t <= 0) rnd() < L.open ? go('open', .55 + rnd() * .5) : ready(); }
    else if (a.do === 'open') { f.guard = false; aimAt(f, dt, [.3, -.3, .9]); if (a.t <= 0) ready(); }
    else if (a.do === 'tell') { f.guard = false; const c = cos(a.angle * D), s = sin(a.angle * D); aimAt(f, dt, [-c * .85, -s * .8 + .12, abs(s) > .5 && s < 0 ? -.1 : .3], 11); if (a.t <= 0) { M.cut(f.i, a.angle, pick(L.power)); go('swing', .42); } }
    else { const c = cos(a.angle * D), s = sin(a.angle * D), u = 1 - a.t / .42; aimAt(f, dt, u < .3 ? [0, .1, 1] : [c * .85, s * .8, .4], 26); if (a.t <= 0) { a.line = [0, 90, 45, 135][rnd() * 4 | 0]; go('hold', pick(L.hold)); } }
  }
  function aimAt(f, dt, to, k = 9) { const s = 1 - Math.exp(-dt * k), n = Math.hypot(...to); f.dir = f.dir.map((v, i) => lerp(v, to[i] / n, s)); }
  M.step = dt => {
    M.T += dt; M.t += dt; if (M.state === 'over') return; const [a, b] = M.f;
    if (M.state === 'intro') { for (const f of M.f) if (!f.p.human) aimAt(f, dt, [.12, .75, .6]); if (M.t > (o.intro ?? 2.6)) { M.state = 'fight'; M.t = 0; on('fight', {}); } return; }
    if (M.state === 'fight') {
      for (const f of M.f) { for (const k of ['cool', 'stun', 'flinch', 'safe']) f[k] = max(0, f[k] - dt); if (f.want && !f.guard && !(f.stun > 0) && f.p.human && !f.cut) { f.guard = true; on('guard', { f, on: true }); } if (!f.p.human) think(f, dt); if (f.cut) { f.cut.t += dt; } }
      for (const f of M.f) if (f.cut && f.cut.t >= REACH) land(f);
      for (const f of M.f) { f.z += f.v * dt; f.v *= Math.exp(-dt * 6); } // pushed back, and the other one follows
      const gap = a.z - b.z; if (gap > GAP) { const step = min(gap - GAP, dt * 2.6); if (abs(b.v) > .3 && abs(a.v) < .3) a.z -= step; else if (abs(a.v) > .3 && abs(b.v) < .3) b.z += step; else { a.z -= step / 2; b.z += step / 2; } } else if (gap < GAP) { a.z += (GAP - gap) / 2; b.z -= (GAP - gap) / 2; }
      const lost = [a, b].find(f => f.z * f.side > EDGE); if (lost) { M.state = 'fall'; M.t = 0; const w = other(lost); w.guard = lost.guard = false; w.cut = lost.cut = null; w.p.wins++; lost.p.falls++; lost.fell = true; M.last = { w, lost }; on('fall', { w, lost, done: w.p.wins >= M.need }); }
    } else if (M.state === 'fall' && M.t > 2.9) {
      const { w, lost } = M.last; if (w.p.wins >= M.need) { M.state = 'over'; M.over = true; M.winner = w.i; M.order = [...P].sort((x, y) => y.wins - x.wins || y.hits - x.hits); on('over', { winner: w.p, order: M.order }); return; }
      if (many) { const q = M.queue.filter(i => i !== w.i && i !== lost.i); M.queue = [w.i, q[0], ...q.slice(1), lost.i]; } round();
    }
  };
  M.takeOver = (i, human) => { const p = P[i]; if (!p.was || p.human === human) return; p.human = human; const f = M.of(i); if (f) { f.guard = f.want = false; f.ai.do = 'hold'; f.ai.t = .8; } };
  return M;
};
root.DUEL = { LEVELS, EDGE, GAP, between, mirror, stops };
})(globalThis);
