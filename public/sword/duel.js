// duel.js: the rules of a duel, and the computer's fighters. No page and no pictures, so it can be tested on its own.
// Two fighters stand on a round stage and always face each other. A slash that lands pushes the other one back, away from whoever slashed.
// Everybody guards all the time, with the sword wherever they hold it, except while they hold the attack button and slash. A guard held across the slash stops it, and whoever slashed is staggered for a moment. That moment is the time to hit back: a counter-attack pushes half as far again.
// A sword that points to the left or right takes a small step that way, round the rival. Nobody can step off the stage, only be pushed off, and that loses the round.
(function (root) {
'use strict';
const { abs, min, max, random, cos, sin, sign, hypot, sqrt, PI } = Math, D = PI / 180, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const EDGE = 2.75, GAP = 1.75, REACH = .085, REST = .3, STAGGER = 1.2, FLINCH = .34, PUSH = [.35, .3], COUNTER = 1.5, CROSS = 38; // STAGGER: for how long somebody whose slash was blocked can neither guard nor slash, in seconds. COUNTER: a slash that lands in that time pushes so much further. CROSS: how far across a slash the guard must be, in degrees
// far: how long a step is, in metres. takes, rest: how long it takes and how long until the next, in seconds. aside: how far to the side the sword must point, 1 is all the way. wait: for how long. keep: how near the edge a step may end.
const FOOT = { far: .32, takes: .24, rest: .2, aside: .5, wait: .13, keep: .3 }, ACROSS = .36; // ACROSS: a sword that points nearly straight ahead does not guard
// tell: how long the computer draws back before it slashes. hold: how long it keeps a guard. open: how often it drops its guard. read: how often it sees through a guard. back: how often it answers when the other is staggered.
// roam: how often it steps to the side between two slashes; with its back to the edge it does so whenever it is wise enough.
// quick: how often it turns its guard to meet a slash that is already coming. wise: how often it covers up after it was hit.
const LEVELS = [{ name: 'Easy', tell: .8, hold: [.9, 1.7], open: .42, read: .2, back: .3, quick: .12, wise: .45, roam: .2, power: [.15, .45] }, { name: 'Medium', tell: .56, hold: [.6, 1.2], open: .2, read: .5, back: .45, quick: .42, wise: .75, roam: .35, power: [.35, .7] }, { name: 'Hard', tell: .4, hold: [.35, .8], open: .08, read: .8, back: .7, quick: .68, wise: .95, roam: .45, power: [.5, .9] }];
// The angle between two lines, 0 to 90. A slash is seen by its own fighter; the other one sees it mirrored.
const between = (a, b) => { const d = abs(((a - b) % 180 + 180) % 180); return min(d, 180 - d); }, mirror = a => 180 - a, stops = (guard, slash) => between(guard, mirror(slash)) >= CROSS;

// o: { players: [{ human, left, level }], wins: rounds needed, on(what, data), random }. With three or four players the winner stays on, and the loser goes to the back of the queue.
root.duelMatch = function (o) {
  const rnd = o.random || random, on = o.on || (() => {}), pick = ([a, b]) => lerp(a, b, rnd()), many = o.players.length > 2, M = { T: 0, state: 'intro', t: 0, round: 0, over: false, many, need: o.wins || 2, clash: 0, winner: null };
  const P = M.players = o.players.map((q, i) => ({ i, level: 0, ...q, was: q.human, wins: 0, hits: 0, blocks: 0, counters: 0, falls: 0 })); M.queue = P.map(p => p.i);
  // side 1 begins nearer to the first picture and looks towards minus z; side -1 looks back at it. x, z: where they stand. hx, hz: which way they face.
  const fighter = (i, side) => ({ p: P[i], i, side, x: 0, z: side * GAP / 2, hx: 0, hz: -side, vx: 0, vz: 0, arm: false, guard: false, foot: null, idle: 0, leant: 0, line: 90, dir: [.1, .5, .85], cut: null, cool: 0, stun: 0, flinch: 0, safe: 0, ai: { do: 'hold', t: .4 + rnd() * .5, line: 0, angle: 0 }, last: null });
  M.f = [null, null]; const other = f => M.f[f === M.f[0] ? 1 : 0]; M.of = i => M.f.find(f => f && f.i === i) || null; M.other = other;
  function round() { M.round++; M.state = 'intro'; M.t = 0; const [a, b] = M.queue; M.f = [fighter(a, 1), fighter(b, -1)]; on('intro', { round: M.round, f: M.f }); }
  M.start = () => { round(); };
  // How far it is to the edge straight behind somebody.
  const behind = (x, z, hx, hz) => { const d = -(x * hx + z * hz); return -d + sqrt(max(0, d * d + EDGE * EDGE - x * x - z * z)); }; M.behind = f => behind(f.x, f.z, f.hx, f.hz);
  function face() { const [a, b] = M.f, x = b.x - a.x, z = b.z - a.z, n = hypot(x, z) || 1; a.hx = x / n; a.hz = z / n; b.hx = -a.hx; b.hz = -a.hz; return n; }
  // Where somebody ends up after going d metres to their own side, 1 right and -1 left, round the rival.
  function round1(f, d) { const g = other(f), n = hypot(f.x - g.x, f.z - g.z), x = f.x - f.hz * d - g.x, z = f.z + f.hx * d - g.z, k = n / (hypot(x, z) || 1); return [g.x + x * k, g.z + z * k]; }
  function stepTo(f, way) { const [x, z] = round1(f, way * FOOT.far), r = hypot(x, z); if (f.foot || r > EDGE - FOOT.keep && r > hypot(f.x, f.z)) return false; f.foot = { way, t: 0 }; on('step', { f, way }); return true; }
  // What people do. arm: the attack button is held or let go. angle: the way the tip goes, seen by its own fighter: 0 right, 90 up. power: 0 to 1.
  M.arm = (i, yes) => { const f = M.of(i); if (!f) return; if (f.arm && !yes) f.idle = max(f.idle, .3); f.arm = yes; if (yes) f.guard = false; };
  M.cut = (i, angle, power = .5) => { const f = M.of(i); if (!f || M.state !== 'fight' || f.cut || f.cool > 0 || f.stun > 0 || f.flinch > 0) return false; f.guard = false; f.idle = .45; f.cut = { angle, power: clamp(power, 0, 1), t: 0, back: M.other(f).stun > 0 }; f.last = angle; on('cut', { f, angle, power: f.cut.power }); { const g = other(f), a = g.ai; if (!g.p.human && a.do === 'hold' && !(g.stun > 0) && !stops(a.line, angle) && rnd() < LEVELS[g.p.level].quick) { a.line = g.line = mirror(angle) + 90; a.t = max(a.t, .3); } } return true; };
  M.blade = (i, dir, line) => { const f = M.of(i); if (!f) return; f.dir = dir; if (line != null) f.line = line; };
  const shove = (f, d) => { f.vx = -f.hx * d * 6; f.vz = -f.hz * d * 6; };
  function land(f) {
    const g = other(f), c = f.cut; f.cut = null; f.cool = REST; if (g.safe > 0) return;
    if (g.cut) { g.cut = null; g.cool = f.cool = REST + .12; shove(f, .35); shove(g, .35); on('clash', { f, g }); return; } // both at once
    if (g.guard && stops(g.line, c.angle)) { f.stun = STAGGER; f.guard = false; g.p.blocks++; shove(f, .18); on('block', { f, g, angle: c.angle }); return; }
    const counter = c.back || g.stun > 0, push = (PUSH[0] + PUSH[1] * c.power) * (counter ? COUNTER : 1); if (counter) f.p.counters++; shove(g, push); g.flinch = FLINCH; g.safe = .36; g.stun = min(g.stun, .1); f.p.hits++; g.foot = null; g.idle = .4; on('hit', { f, g, angle: c.angle, power: c.power, through: g.guard, counter }); g.guard = false; if (!g.p.human) { const a = g.ai; if (rnd() < LEVELS[g.p.level].wise) { a.do = 'hold'; a.line = mirror(c.angle) + 90; a.t = .5 + rnd() * .6; } else if (a.do === 'tell') a.t += .15; }
  }
  // A computer's fighter: guard, or drop it, then draw back and slash. The drawing back shows which way the slash will come.
  function think(f, dt) {
    const a = f.ai, L = LEVELS[f.p.level], g = other(f), go = (what, t) => { a.do = what; a.t = t; }; a.t -= dt; if (f.stun > 0) { f.guard = false; go('hold', .1); aimAt(f, dt, [.5, -.35, .55]); return; }
    const slashes = [-90, -90, -135, -45, 0, 180, 90], ready = () => { let c = slashes[rnd() * slashes.length | 0]; if (g.guard && rnd() < L.read) { c = mirror(g.line); if (sin(c * D) > .3) c += 180; } a.angle = c; go('tell', L.tell * (g.stun > 0 ? .55 : 1)); on('tell', { f, angle: c }); };
    // To the side: round the rival, best of all away from an edge right behind.
    const near = M.behind(f) < 1.15, aside = () => { let way = rnd() < .5 ? 1 : -1; if (near) { const [r, l] = [1, -1].map(w => { const [x, z] = round1(f, w * FOOT.far * 2), n = hypot(g.x - x, g.z - z) || 1; return behind(x, z, (g.x - x) / n, (g.z - z) / n); }); way = r > l ? 1 : -1; } a.way = way; a.line = 0; go('step', near ? .75 : .42 + (rnd() < .4 ? .36 : 0)); };
    // On guard, the blade points up, or across the body when it lies level.
    if (a.do === 'hold') { const c = cos(a.line * D), s = sin(a.line * D); f.guard = true; f.line = a.line; { const w = abs(s) > .5 ? s > 0 ? 1 : -1 : c > 0 ? -1 : 1; aimAt(f, dt, [c * .93 * w, s * .93 * w, .32]); } if (g.stun > .35 && !a.saw) { a.saw = true; if (rnd() < L.back) { ready(); return; } } if (!(g.stun > 0)) a.saw = false; if (a.t <= 0) { if (!a.went && rnd() < (near ? L.wise : L.roam)) { a.went = true; aside(); } else { a.went = false; rnd() < L.open ? go('open', .55 + rnd() * .5) : ready(); } } }
    else if (a.do === 'step') { f.guard = true; f.line = 0; aimAt(f, dt, [a.way * .86, .06, .5], 14); if (!(f.idle > 0)) stepTo(f, a.way); if (a.t <= 0) { a.line = [0, 90, 45, 135][rnd() * 4 | 0]; go('hold', .2 + rnd() * .3); } }
    else if (a.do === 'open') { f.guard = false; aimAt(f, dt, [.3, -.3, .9]); if (a.t <= 0) ready(); }
    else if (a.do === 'tell') { f.guard = false; const c = cos(a.angle * D), s = sin(a.angle * D); aimAt(f, dt, [-c * .85, -s * .8 + .12, abs(s) > .5 && s < 0 ? -.1 : .3], 11); if (a.t <= 0) { M.cut(f.i, a.angle, pick(L.power)); go('swing', .42); } }
    else { const c = cos(a.angle * D), s = sin(a.angle * D), u = 1 - a.t / .42; aimAt(f, dt, u < .3 ? [0, .1, 1] : [c * .85, s * .8, .4], 26); if (a.t <= 0) { a.line = [0, 90, 45, 135][rnd() * 4 | 0]; go('hold', pick(L.hold)); } }
  }
  function aimAt(f, dt, to, k = 9) { const s = 1 - Math.exp(-dt * k), n = Math.hypot(...to); f.dir = f.dir.map((v, i) => lerp(v, to[i] / n, s)); }
  M.step = dt => {
    M.T += dt; M.t += dt; if (M.state === 'over') return; const [a, b] = M.f;
    if (M.state === 'intro') { for (const f of M.f) if (!f.p.human) aimAt(f, dt, [.12, .75, .6]); if (M.t > (o.intro ?? 2.6)) { M.state = 'fight'; M.t = 0; on('fight', {}); } return; }
    if (M.state === 'fight') {
      for (const f of M.f) {
        for (const k of ['cool', 'stun', 'flinch', 'safe']) f[k] = max(0, f[k] - dt); if (!f.foot) f.idle = max(0, f.idle - dt); if (f.cut) f.cut.t += dt; if (!f.p.human) { think(f, dt); continue; }
        // People guard whenever they are not attacking, and step to the side that their sword points to.
        const [x, y] = f.dir, busy = f.arm || f.cut || f.cool > 0 || f.stun > 0 || f.flinch > 0; f.guard = !busy && hypot(x, y) > ACROSS; const way = !busy && abs(x) > FOOT.aside && abs(x) > abs(y) * 1.3 ? sign(x) : 0; f.leant = way && way === f.leaning ? f.leant + dt : 0; f.leaning = way; if (f.leant > FOOT.wait && !(f.idle > 0)) stepTo(f, way);
      }
      for (const f of M.f) if (f.cut && f.cut.t >= REACH) land(f);
      face(); for (const f of M.f) if (f.foot) { const e = u => { u = clamp(u / FOOT.takes, 0, 1); return u * u * (3 - 2 * u); }, was = e(f.foot.t); f.foot.t += dt; [f.x, f.z] = round1(f, f.foot.way * FOOT.far * (e(f.foot.t) - was)); face(); if (f.foot.t >= FOOT.takes || f.stun > 0) { f.foot = null; f.idle = FOOT.rest; } }
      for (const f of M.f) { f.x += f.vx * dt; f.z += f.vz * dt; const k = Math.exp(-dt * 6); f.vx *= k; f.vz *= k; } // pushed back, and the other one follows
      const gap = face(), va = hypot(a.vx, a.vz), vb = hypot(b.vx, b.vz), go = (f, d) => { f.x += f.hx * d; f.z += f.hz * d; }; if (gap > GAP) { const step = min(gap - GAP, dt * 2.6); if (vb > .3 && va < .3) go(a, step); else if (va > .3 && vb < .3) go(b, step); else { go(a, step / 2); go(b, step / 2); } } else if (gap < GAP) { go(a, (gap - GAP) / 2); go(b, (gap - GAP) / 2); }
      const lost = [a, b].filter(f => hypot(f.x, f.z) > EDGE).sort((p, q) => hypot(q.x, q.z) - hypot(p.x, p.z))[0]; if (lost) { M.state = 'fall'; M.t = 0; const w = other(lost), n = hypot(lost.x, lost.z); w.guard = lost.guard = false; w.cut = lost.cut = w.foot = lost.foot = null; w.p.wins++; lost.p.falls++; lost.fell = [lost.x / n, lost.z / n]; M.last = { w, lost }; on('fall', { w, lost, done: w.p.wins >= M.need }); }
    } else if (M.state === 'fall' && M.t > 2.9) {
      const { w, lost } = M.last; if (w.p.wins >= M.need) { M.state = 'over'; M.over = true; M.winner = w.i; M.order = [...P].sort((x, y) => y.wins - x.wins || y.hits - x.hits); on('over', { winner: w.p, order: M.order }); return; }
      if (many) { const q = M.queue.filter(i => i !== w.i && i !== lost.i); M.queue = [w.i, q[0], ...q.slice(1), lost.i]; } round();
    }
  };
  M.takeOver = (i, human) => { const p = P[i]; if (!p.was || p.human === human) return; p.human = human; const f = M.of(i); if (f) { f.guard = f.arm = false; f.ai.do = 'hold'; f.ai.t = .8; } };
  return M;
};
root.DUEL = { LEVELS, STAGGER, COUNTER, EDGE, GAP, FOOT, between, mirror, stops };
})(globalThis);
