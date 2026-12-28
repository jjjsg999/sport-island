// bowling.js: a whole game of bowling: whose turn it is, what the balls do, the score, and the computer's bowlers. No page and no pictures, so it can be tested on its own.
(function (root) {
'use strict';
const { abs, min, max, random, log, cos, PI, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
// off: how far beside its target the ball usually reaches the pins, in metres. spare: the same when only some pins stand. spin: how much it curves.
const LEVELS = [{ name: 'Easy', off: .33, spare: .31, speed: [5.6, 6.6], spin: 0, wild: .1 }, { name: 'Medium', off: .2, spare: .2, speed: [6.7, 7.8], spin: 0, wild: .04 }, { name: 'Hard', off: .105, spare: .11, speed: [7.6, 8.8], spin: .45, wild: 0 }];
// The arm of a computer's bowler, in degrees: 0 while holding the ball, minus behind. A person's arm comes from their phone.
const SWING = [[0, 0], [.18, -20], [.55, -118], [.66, -124], [.92, -52]], LET = .92, armAt = t => { for (let i = 1; i < SWING.length; i++) if (t < SWING[i][0]) { const [a, x] = SWING[i - 1], [b, y] = SWING[i], u = (t - a) / (b - a); return lerp(x, y, u * u * (3 - 2 * u)); } return SWING.at(-1)[1]; };
const full = () => BOWL.SPOTS.map((s, i) => ({ i, ...s }));

// When the last pin that falls has fallen, in seconds after the ball reached the pins. Nobody has to wait for the last pin to stop rolling about.
function settled(r) { let last = 0; const n = r.spots.length, M = BOWL.PIN.middle - .03, down = new Set(r.down); for (let k = 0; k < n; k++) { if (!down.has(r.spots[k].i)) continue; for (let f = r.frames.length - 1; f > last; f--) { const F = r.frames[f], o = k * 7; if (1 - 2 * (F[o + 3] ** 2 + F[o + 5] ** 2) > .9 && F[o + 1] > M) { last = f; break; } } } return last / 60; }

// Where a computer aims: at the pocket for a full rack, otherwise at the thickest group of pins that are left.
function plan(p, rnd) {
  const L = LEVELS[p.level], bell = () => sqrt(-2 * log(1 - rnd())) * cos(2 * PI * rnd()), hand = p.left ? -1 : 1, st = p.standing, spin = -hand * L.spin * (st ? 0 : 1); let to = .06 * hand;
  if (st) { let best = -1; for (let x = -.52; x <= .52; x += .02) { const s = st.reduce((a, q) => { const d = abs(q.x - x); return a + (d < .15 ? 1 - d * 2.2 : 0) * (1 + (q.z + BOWL.HEAD) * .1); }, 0); if (s > best + 1e-6) { best = s; to = x; } } }
  to += bell() * (st ? L.spare : L.off) * (rnd() < L.wild ? 2.6 : 1); const x = clamp(to * .7 + (spin ? hand * .24 : hand * .05), -.42, .42), speed = lerp(L.speed[0], L.speed[1], rnd()); let a = (to - x) / BOWL.HEAD, da = .004; const end = a => { const w = BOWL.lane({ x, speed, angle: a, spin }); return w.gutter ? w.gutter * .6 : w.p.x; };
  if (spin) for (let i = 0; i < 6; i++) { const e = end(a) - to; if (abs(e) < .004) break; const g = (end(a + da) - to - e) / da; a -= clamp(e / (abs(g) < 4 ? 17 : g), -.02, .02); } return { x, speed, angle: a, spin };
}

// o: { players: [{ human, level, rails, left }], frames: 10 or 5, how: 'turns' or 'lanes', roller(throw, pins, done), on(what, data), random }
// On 'turns' everyone waits for their go. On 'lanes' everyone bowls at the same time.
root.bowlMatch = function (o) {
  const N = o.frames || 10, rnd = o.random || random, on = o.on || (() => {}), M = { T: 0, N, how: o.how === 'lanes' ? 'lanes' : 'turns', over: false, turn: 0, best: null };
  const P = M.players = o.players.map((q, i) => ({ i, level: 1, ...q, was: q.human, balls: [], standing: null, state: 'wait', x: 0, turn: 0, arm: 0, at: 0, t: 0, way: null, r: null, o: null, streak: 0, strikes: 0, spares: 0, fast: 0, count: 0 }));
  const score = p => BOWL.score(p.balls, N); M.score = i => score(P[i]);
  const aim = p => { p.state = 'aim'; p.t = 0; p.arm = 0; p.way = p.r = p.o = null; p.at = 0; p.hit = p.told = false; p.plan = null; p.swing = -1; p.wait = 1 + rnd() * .9; on('aim', { p }); };
  // Everyone who is still bowling, and how far the slowest person has come: a computer never runs ahead of the people.
  const pace = () => min(...P.filter(p => p.human && p.state !== 'done').map(p => score(p).frame), 99);
  M.start = () => { if (M.how === 'lanes') P.forEach(aim); else { M.turn = 0; on('turn', { p: P[0], first: true }); aim(P[0]); } };
  M.aim = (i, x) => { const p = P[i]; if (p.state === 'aim' && p.human) p.x = clamp(x, -.44, .44); }; M.face = (i, a) => { const p = P[i]; if (p.state === 'aim' && p.human) p.turn = clamp(a, -.04, .04); }; M.arm = (i, a) => { const p = P[i]; if (p.state === 'aim' && p.human) p.arm = clamp(a, -180, 60); };
  // The ball leaves the hand. The first message says how fast, which way and how the wrist has turned so far; a moment later, once the wrist has finished, the second one settles the curve.
  M.go = (i, speed, angle = 0, spin = 0) => { const p = P[i]; if (p.state !== 'aim' || M.over) return false; release(p, BOWL.curve({ x: p.x, speed: clamp(speed, 4, 12), angle: clamp(+angle || 0, -.09, .09), spin: clamp(+spin || 0, -1, 1), to: BOWL.facing(p.standing), rails: p.rails })); return true; };
  M.throw = (i, q) => { const p = P[i], w = BOWL.curve({ x: q.x == null ? p.x : clamp(q.x, -.44, .44), speed: clamp(+q.speed || 6, 4, 12), angle: clamp(+q.angle || 0, -.09, .09), spin: clamp(+q.spin || 0, -1, 1), to: BOWL.facing(p.standing), rails: p.rails }); if (p.state === 'aim' && !M.over) release(p, w); else if (p.state !== 'roll' || p.sure) return false; decide(p, w); return true; };
  function release(p, w) { p.state = 'roll'; p.at = 0; p.sure = false; p.o = w; p.x = w.x; p.way = BOWL.lane(w); p.count++; on('release', { p }); }
  function decide(p, w) {
    // The wrist may have turned further since the ball left: it glides over to its new path, without a jump.
    const was = p.way && p.way.path; p.sure = true; p.o = w; p.way = BOWL.lane(w); { const now = p.way.path, k = Math.ceil(p.at * 60), off = was && was[k] && now[k] ? was[k][0] - now[k][0] : 0; if (off) for (let n = 0; n < 45 && now[k + n]; n++) now[k + n][0] += off * (1 - n / 45) ** 2; } p.fast = max(p.fast, w.speed); const pins = p.standing || full(), n = p.count; if (p.way.gutter) { p.r = { path: p.way.path, spots: pins, frames: [], ball: [], hits: [], down: [], left: pins, gutter: p.way.gutter, bumps: p.way.bumps, at: 0, speed: w.speed }; p.still = 0; return; }
    o.roller(w, pins, r => { if (p.count !== n || p.state !== 'roll') return; p.r = r; p.still = settled(r); });
  }
  function result(p) {
    const r = p.r, before = score(p), fresh = !p.standing; p.balls.push(r.down.length); const now = score(p), all = !r.left.length, strike = all && fresh, kind = strike ? 'strike' : all ? 'spare' : r.gutter ? 'gutter' : r.down.length ? 'some' : 'miss';
    p.told = true; p.state = 'show'; p.t = 0; if (strike) { p.streak++; p.strikes++; } else p.streak = 0; if (kind === 'spare') p.spares++; p.next = { frame: now.over || now.frame !== before.frame, over: now.over }; p.standing = all || p.next.frame ? null : r.left; p.kind = kind; on('result', { p, kind, down: r.down.length, streak: p.streak, open: p.next.frame && !all });
  }
  function onward(p) {
    const n = p.next; if (n.over) { p.state = 'done'; p.total = score(p).total; on('done', { p }); } else if (M.how === 'lanes' || !n.frame) { aim(p); return; } else p.state = 'wait';
    if (P.every(q => q.state === 'done')) { M.over = true; const t = P.map(q => ({ p: q, total: q.total })).sort((a, b) => b.total - a.total); M.order = t; M.best = t[0].total; on('over', { order: t }); return; }
    if (M.how === 'turns') { for (let k = 1; k <= P.length; k++) { const q = P[(p.i + k) % P.length]; if (q.state !== 'done') { M.turn = q.i; on('turn', { p: q }); aim(q); return; } } }
  }
  const HOLD = { strike: 2.7, spare: 2.3, some: 1.35, miss: 1.3, gutter: 1.3 };
  M.step = dt => {
    M.T += dt; if (M.over) return; for (const p of P) {
      if (p.held) continue; // their own replay is on
      p.t += dt; if (p.state === 'aim' && !p.human) {
        if (p.swing < 0) { if (M.how === 'lanes' && score(p).frame > pace()) { p.t = 0; continue; } p.plan ||= plan(p, rnd); p.x = lerp(p.x, p.plan.x, 1 - Math.exp(-dt * 3.5)); if (p.t > p.wait) { p.swing = 0; p.x0 = p.x; } }
        else { p.swing += dt; p.x = lerp(p.x0, p.plan.x, min(1, p.swing / .5)); p.arm = armAt(p.swing); if (p.swing >= LET) { const w = { ...p.plan, rails: p.rails }; release(p, w); decide(p, w); } }
      } else if (p.state === 'roll') {
        const n = p.way.path.length / 60; if (!p.sure && p.at > .7) decide(p, p.o); // the second message never came
        p.at += dt; if (p.at >= n && !p.r) p.at = n - .001; if (p.at >= n && !p.hit) { p.hit = true; on('crash', { p, r: p.r }); }
        if (p.hit && p.at >= n + (p.r.gutter ? .1 : p.r.left.length ? min(p.still + .5, max(.6, p.r.frames.length / 60)) : p.still + .1)) result(p);
      } else if (p.state === 'show') { p.at += dt; if (p.t > HOLD[p.kind]) onward(p); }
    }
  };
  // While somebody sees their own throw again, nothing goes on for them. hurry: how long the result stays from now on, at most.
  M.hold = (i, on) => { P[i].held = !!on; }; M.hurry = (i, s) => { const p = P[i]; if (p.state === 'show') p.t = max(p.t, HOLD[p.kind] - s); }; M.last = p => !!p.next && p.next.over && P.every(q => q === p || q.state === 'done');
  // A phone that went away: the computer bowls for it until it comes back.
  M.takeOver = (i, human) => { const p = P[i]; if (!p.was || p.human === human) return; p.human = human; if (p.state === 'aim') { p.swing = -1; p.t = 0; p.arm = 0; p.plan = null; } };
  return M;
};
root.BOWLING = { LEVELS, plan, settled, full, LET };
})(globalThis);
