// throw.js: turns a phone's motion into a bowling throw. No page, no network, so it can be tested on its own.
// The arm swings back, then forward and up. It moves fastest at the bottom, and that is where the ball leaves the hand, by itself.
// Only the turning of the arm counts, not how the phone sits in the hand, so any firm grip works.
// The phone is held along the arm, like a remote control. So its top shows where the arm points, and turning the wrist turns the phone about its own length.
// Real throws on an iPhone (tests/real, thirty so far, one right-handed person) set the numbers: the arm hangs straight down about .2 s before the ball leaves, and from there, with the arm's own sideways swing taken off, the wrist turns up to 12 degrees in a straight throw and 30 to 104 in a curved one.
// Which way the arm swings shows in two ways. Without a turn of the wrist, the forward swing alone tells it, from hanging down to pointing ahead. With one, the arm crosses the body there, and the whole swing from the back tells it better.
(function (root) {
'use strict';
const D = Math.PI / 180, { abs, min, max, hypot, acos, atan2, sign } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3);
// How a swing becomes a ball. slow and fast: the arm's top speed, in degrees a second, for the slowest and the fastest ball.
const FEEL = { least: 230, slow: 260, fast: 900, low: 5, high: 11, back: 20, arm: .075, most: 1.45, soft: 9.5, at: 0, edge: .47, far: 18.29, rest: [12, 28, 34], late: 1.2, mid: 7, wrist: 21, full: 50, settle: 25, later: 200, lean: 8, fore: 0, hand: 1 };
// rest: how far the wrist of a straight throw turns by itself, towards the body, in each of the readings that measure() takes; that is taken off. late, mid: how much more a turn counts that is made while the ball leaves, and what straight throws then come to on average, which is taken off. most, soft: the widest a ball without a curve can set off, in degrees, and how gently small aims begin. at, edge, far: where the ball is lined up, how close to the edge of the lane it may be aimed, and how far away the pins are, in metres. settle: in how many seconds straight ahead follows a player who has turned. wrist, full: how far the wrist must turn after that before the ball curves at all, and for the most curve. later: how long after the ball has left the wrist still counts, in ms.
// lean, fore: how many degrees across, away from the body, the whole swing and the forward swing of a straight throw go.  hand: 1 right, -1 left.

root.throwDetector = function (o = {}) {
  const S = { ...FEEL, ...o }; let trace = [], home = null, readyAt = null, faced = 0, face = null, last = null, hist = [], st = null, rate = 0, log = [], blocked = 0;
  const fresh = () => ({ back: 0, backAt: 0, fwd: 0, peak: 0, peakAt: 0, gone: 0, from: 0 }); st = fresh();
  // Which way the player faces: while they look at the screen, its back and its top both point ahead.
  function look(q) { const v = turn(q, [0, 1, -1]), n = hypot(v[0], v[1]); if (n > .35) face = [v[0] / n, v[1] / n]; return face; }
  return {
    set: k => Object.assign(S, k), get feel() { return S; }, get face() { return face; },
    // Call this while the screen is being touched or looked at, and before every throw.
    ready(q, t) { look(q); if (face) follow(t); st = fresh(); log = []; trace = []; },
    // Straight ahead is where the player faces now.
    centre() { home = face ? heading(face) : null; faced = 9; },
    // Where the body aims, before the arm has done anything: an angle in radians, and how far the body has turned in degrees.
    get aim() { return angleOf(body(), 0); }, get body() { return body(); },
    // The phone's own turning speed, in any order of axes: only its size is used, to double-check.
    motion(t, r) { if (r && r.alpha != null) { const v = hypot(r.alpha, r.beta, r.gamma); rate = v; if (st.fwd > 0 && !st.gone) st.rate = max(st.rate || 0, v); } },
    // One orientation reading. Returns nothing, { k: 'go', speed } as the ball leaves the hand, or a moment later { k: 'throw', ... } with everything known about it.
    orient(t, q) {
      hist.push({ t, q }); while (hist.length > 2 && t - hist[0].t > 60) hist.shift(); const a = hist[0]; if (!face) look(q); if (t - a.t < 12) return null;
      const dt = (t - a.t) / 1000, d = mul(q, inv(a.q)), g = d[3] < 0 ? -1 : 1, s = hypot(d[0], d[1], d[2]), k = s > 1e-6 ? 2 * acos(clamp(abs(d[3]), 0, 1)) / D / dt / s * g : 0, w = [d[0] * k, d[1] * k, d[2] * k]; // turning speed in the room, over the last few readings
      const v = w[0] * face[1] - w[1] * face[0], twist = turn(inv(q), w)[1], step = last ? min(.05, (t - last) / 1000) : 0; last = t; // v: forward and up is plus. twist: about the arm, to the right is plus
      if (log.length < 400) log.push([Math.round(t), Math.round(v), Math.round(twist)]); trace.push({ t, q }); if (trace.length > 260) trace.shift();
      if (st.gone) { if (t - st.gone >= S.later) { const z = done(t); return z; } return null; }
      if (v < -45) { if (st.fwd > 0) { const f = st.fwd; st = fresh(); if (f > 60) st.back = 0; } st.back += -v * step; st.backAt = t; }
      else if (v > 45 && t < blocked) return null;
      else if (v > 45) {
        if (!st.fwd) st.from = t; st.fwd += v * step; if (v > st.peak) { st.peak = v; st.peakAt = t; st.q = q; }
        const swungBack = st.back >= S.back && st.from - st.backAt < 1500; if (st.peak >= S.least && swungBack && st.fwd > 22 && (v < st.peak * .93 && t - st.peakAt > 8 || st.fwd > 130)) { st.gone = t; const m = measure(t); st.off = m.off; return { k: 'go', t, speed: speedOf(st.peak), spin: spinOf(m.twist), angle: angleOf(m.off + body(), spinOf(m.twist)) }; }
      } else if (st.fwd > 0) { const soft = st.peak > 110 && st.back >= S.back; const p = st.peak; st = fresh(); if (soft && p < S.least) return { k: 'soft', t, peak: Math.round(p) }; }
      else if (st.back && t - st.backAt > 1500) st = fresh();
      return null;
    },
    get log() { return log; }, get arm() { return st.fwd - st.back; } // where the arm is now, in degrees: minus is behind where it started
  };
  function speedOf(p) { return S.low + (S.high - S.low) * clamp((p - S.slow) / (S.fast - S.slow), 0, 1) ** .85; }
  // Which way the ball sets off, in radians. to: which way the arm went in the room, in degrees to the right: the body's turn and the arm's swing together, because people aim with both, and one often makes up for the other. A few degrees hardly show, and a clear aim counts nearly in full. However far to the side somebody aims, the ball reaches the outermost pin and no further; only a really wild swing puts it in the gutter. When the wrist turns one way and the arm swings out the other, that is a hook, and it may go wider, since it comes back.
  function angleOf(to, spin) { const h = to * spin < 0 ? abs(spin) : 0, room = clamp(atan2(S.edge - sign(to) * S.at, S.far) / D, .1, S.most), plain = room * (1 - Math.exp(-((to / S.soft) ** 2))) + .05 * Math.max(0, abs(to) - 40), hook = clamp(abs(to) - 2, 0, 26) * (S.arm + .03); return Math.sign(to) * (plain + (hook - plain) * h) * D; }
  // How far the body has turned from straight ahead, in degrees to the right.
  function heading(f) { return atan2(f[0], f[1]) / D; }
  // Straight ahead is learnt from where the player faces while lining up. For the first two seconds, or until the first throw, it settles quickly; after that it follows slowly, and slower still when the body is clearly turned, so that aiming that way still counts, but shuffling round or a phone that loses its bearings does not add up. Somebody who has turned right round is not aiming.
  function follow(t) { const dt = t == null || readyAt == null ? 0 : clamp(t - readyAt, 0, 100) / 1000; if (t != null) readyAt = t; faced += dt; if (home == null || abs(body()) > 50) home = heading(face); else home = wrap(home + body() * (1 - Math.exp(-dt / (faced < 2 ? .5 : abs(body()) < 6 ? S.settle : S.settle * 4)))); }
  function wrap(a) { return ((a % 360) + 540) % 360 - 180; }
  function body() { return home == null || !face ? 0 : wrap(heading(face) - home); }
  // What the arm and the wrist did. off: which way the arm swung, in degrees to the right of where the body faced. twist: how far the wrist turned, to the right is plus.
  // The wrist: how far the phone has rolled about its own length, measured against the line that the arm really swung along. Measured against anything else, a swing to the side looks like a turning wrist. Two readings together are steadier than one: from hanging down until the ball leaves, against the line of the forward swing, and from the very back until just after, against the line of the whole swing.
  // An arm that comes forward turns a little by itself, some days more than others, but it is done with that before the ball leaves. Somebody who means to curve the ball is still turning then, so that part counts more.
  function measure(t) {
    const ahead = [face[0], face[1], 0], right = [face[1], -face[0], 0], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], l = trace.filter(a => a.t >= st.from - 150 && a.t <= t).map(a => { const top = turn(a.q, [0, 1, 0]); return { t: a.t, top, edge: turn(a.q, [1, 0, 0]), x: dot(top, right), y: dot(top, ahead) }; });
    let back = 0; l.forEach((a, i) => { if (a.t <= st.gone && a.y < l[back].y) back = i; }); let hang = l.findIndex((a, i) => i > back && a.y > 0); if (hang < 0) hang = back;
    // The straight line that fits a part of the swing best, seen from above, in degrees to the right.
    const line = (lo, hi) => { const f = l.filter((a, i) => i > back && a.t <= st.gone && a.y > lo && a.y < hi), n = f.length, mx = f.reduce((v, a) => v + a.x, 0) / n, my = f.reduce((v, a) => v + a.y, 0) / n, yy = f.reduce((v, a) => v + (a.y - my) ** 2, 0); return n > 3 && yy > .15 ? Math.atan(f.reduce((v, a) => v + (a.x - mx) * (a.y - my), 0) / yy) / D : null; };
    const whole = line(-2, .5) ?? 0, fore = line(-.1, .75) ?? whole;
    const rolled = (i, k, way) => { const c = Math.cos(way * D), s = Math.sin(way * D), N = [right[0] * c - ahead[0] * s, right[1] * c - ahead[1] * s, 0], at = a => { const n = dot(N, a.top), u = [N[0] - n * a.top[0], N[1] - n * a.top[1], -n * a.top[2]], w = [a.top[1] * u[2] - a.top[2] * u[1], a.top[2] * u[0] - a.top[0] * u[2], a.top[0] * u[1] - a.top[1] * u[0]]; return atan2(dot(a.edge, w), dot(a.edge, u)) / D; }; let sum = 0, was = at(l[0]); const all = [0]; for (let n = 1; n < l.length; n++) { const now = at(l[n]), c = 1 - dot(N, l[n].top) ** 2; sum += wrap(now - was) * c / max(.3, c); was = now; all.push(sum); } const when = t => { const n = l.findIndex(a => a.t >= t); return n < 0 ? sum : n ? lerp(all[n - 1], all[n], (t - l[n - 1].t) / max(1, l[n].t - l[n - 1].t)) : 0; }; return [when(k) - when(i), when]; };
    const u = l[hang], v = l[hang - 1], down = hang > back && v ? lerp(v.t, u.t, clamp(-v.y / max(1e-6, u.y - v.y), 0, 1)) : u.t, up = l.find((a, i) => i > back && a.y > .75), go = max(down, st.gone, up ? up.t : 0) /* a ball that left early: the wrist is still judged with the arm well forward */, gone = l[l.length - 1].t >= go + 60, [near, roll] = rolled(down, go, fore), total = (near + S.rest[0] * S.hand + rolled(l[back].t, go + 100, whole)[0] + (gone ? S.rest[1] : S.rest[2]) * S.hand) / 2, way = sign(total), from = min(st.gone, l.find((a, i) => i > back && a.y > .75)?.t ?? st.gone) - 60, extra = [-30, 0, 30, 60, 100].reduce((m, d) => max(m, (roll(go + d) - roll(from)) * way), 0), twist = total + way * extra * S.late + S.mid * S.hand, k = abs(spinOf(twist)), late = fore - S.fore * S.hand, early = whole - S.lean * S.hand; return { twist, off: late + (early - late) * k };
  }
  function done(t) {
    const g = st.gone, off = st.off, tw = measure(t).twist;
    const out = { k: 'throw', t: g, speed: speedOf(st.peak), peak: Math.round(st.peak), rate: Math.round(st.rate || 0), back: Math.round(st.back), forward: Math.round(st.fwd), after: Math.round(g - st.peakAt), took: Math.round(g - st.from), off: Math.round(off * 10) / 10, twist: Math.round(tw), spin: spinOf(tw), angle: angleOf(off + body(), spinOf(tw)), body: Math.round(body()) };
    faced = 9; st = fresh(); blocked = t + 700; return out;
  }
  function spinOf(tw) { return sign(tw) * clamp((abs(tw) - S.wrist) / (S.full - S.wrist), 0, 1); }
};
root.throwMaths = { mul, inv, turn };

// A whole throw as a short piece of text, so that a real one can be pasted into a chat and played back through the reader: how the phone faced the lane, then its position every 20 ms, from 1.2 s before the ball left to .4 s after. Six letters each.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', STEP = 20, BEFORE = 1200, AFTER = 400;
const write = q => { const s = q[3] < 0 ? -1 : 1, n = hypot(...q) || 1; return [0, 1, 2].map(i => { const v = clamp(Math.round((q[i] / n * s + 1) / 2 * 3843), 0, 3843); return ABC[v / 62 | 0] + ABC[v % 62]; }).join(''); }, read = s => { const v = [0, 2, 4].map(i => (ABC.indexOf(s[i]) * 62 + ABC.indexOf(s[i + 1])) / 3843 * 2 - 1); return [...v, Math.sqrt(max(0, 1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2))]; };
root.throwTrace = {
  // raw: [{ t, q }, ...]. at: when the ball left. looked: the phone's position as it faced the lane.
  pack(raw, at, looked) { let out = write(looked), i = 0; for (let t = at - BEFORE; t <= at + AFTER; t += STEP) { while (i < raw.length - 2 && raw[i + 1].t < t) i++; const a = raw[i], b = raw[i + 1] || a, u = clamp((t - a.t) / max(1, b.t - a.t), 0, 1), s = a.q.reduce((m, v, k) => m + v * b.q[k], 0) < 0 ? -1 : 1; out += write(a.q.map((v, k) => v * (1 - u) + b.q[k] * s * u)); } return out; },
  unpack(text) { const q = text.match(/.{6}/g).map(read); return { looked: q[0], raw: q.slice(1).map((q, i) => ({ t: 1000 + i * STEP, q })), at: 1000 + (q.length - 2) * STEP - AFTER }; },
  // (The first recordings began .8 s before the ball left, so the start is worked out from the length.) What the reader makes of it now.
  replay(text, feel) { const { looked, raw } = root.throwTrace.unpack(text), d = root.throwDetector(feel); d.ready(looked); let go = null, th = null; for (const { t, q } of raw) { const g = d.orient(t, q); if (g && g.k === 'go') go = go || g; if (g && g.k === 'throw') th = th || g; } return { go, th }; }
};
})(globalThis);
