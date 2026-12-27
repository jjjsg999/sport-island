// throw.js: turns a phone's motion into a bowling throw. No page, no network, so it can be tested on its own.
// The arm swings back, then forward and up. It moves fastest at the bottom, and that is where the ball leaves the hand, by itself.
// Only the turning of the arm counts, not how the phone sits in the hand, so any firm grip works.
// The phone is held along the arm, like a remote control. So its top shows where the arm points, and turning the wrist turns the phone about its own length.
// Real throws on an iPhone (tests/real, thirty so far, one right-handed person) set the numbers: the arm hangs straight down about .2 s before the ball leaves, and from there, with the arm's own sideways swing taken off, the wrist turns up to 12 degrees in a straight throw and 30 to 104 in a curved one.
// Which way the arm swings shows in two ways. Without a turn of the wrist, the forward swing alone tells it, from hanging down to pointing ahead. With one, the arm crosses the body there, and the whole swing from the back tells it better.
(function (root) {
'use strict';
const D = Math.PI / 180, { abs, min, max, hypot, acos, atan2, sign } = Math, clamp = (v, a, b) => max(a, min(b, v));
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3);
// How a swing becomes a ball. slow and fast: the arm's top speed, in degrees a second, for the slowest and the fastest ball.
const FEEL = { least: 230, slow: 260, fast: 900, low: 5, high: 11, back: 20, arm: .075, sway: 1.6, wrist: 15, full: 40, later: 200, lean: 8, fore: 1.6, calm: 4, hand: 1 };
// sway: an arm that swings outwards seems to turn the wrist inwards, by this many degrees for each of its own, up to 16 of them; that is taken off first. wrist, full: how far the wrist must turn after that before the ball curves at all, and for the most curve. later: how long after the ball has left the wrist still counts, in ms.
// lean, fore: how many degrees across, away from the body, the whole swing and the forward swing of a straight throw go. calm: how far off straight still counts as straight. hand: 1 right, -1 left.

root.throwDetector = function (o = {}) {
  const S = { ...FEEL, ...o }; let trace = [], face = null, last = null, hist = [], st = null, rate = 0, log = [], blocked = 0;
  const fresh = () => ({ back: 0, backAt: 0, fwd: 0, peak: 0, peakAt: 0, gone: 0, from: 0 }); st = fresh();
  // Which way the player faces: while they look at the screen, its back and its top both point ahead.
  function look(q) { const v = turn(q, [0, 1, -1]), n = hypot(v[0], v[1]); if (n > .35) face = [v[0] / n, v[1] / n]; return face; }
  return {
    set: k => Object.assign(S, k), get feel() { return S; }, get face() { return face; },
    // Call this while the screen is being touched or looked at, and before every throw.
    ready(q) { look(q); st = fresh(); log = []; trace = []; },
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
        const swungBack = st.back >= S.back && st.from - st.backAt < 1500; if (st.peak >= S.least && swungBack && st.fwd > 22 && (v < st.peak * .93 && t - st.peakAt > 8 || st.fwd > 130)) { st.gone = t; const m = measure(t); st.off = m.off; return { k: 'go', t, speed: speedOf(st.peak), spin: spinOf(m.twist), angle: angleOf(m.off, spinOf(m.twist)) }; }
      } else if (st.fwd > 0) { const soft = st.peak > 110 && st.back >= S.back; const p = st.peak; st = fresh(); if (soft && p < S.least) return { k: 'soft', t, peak: Math.round(p) }; }
      else if (st.back && t - st.backAt > 1500) st = fresh();
      return null;
    },
    get log() { return log; }, get arm() { return st.fwd - st.back; } // where the arm is now, in degrees: minus is behind where it started
  };
  function speedOf(p) { return S.low + (S.high - S.low) * clamp((p - S.slow) / (S.fast - S.slow), 0, 1) ** .85; }
  // Which way the ball sets off, in radians. A small swing to the side already shows, and a wide one doesn't throw the ball away. When the wrist turns one way and the arm swings out the other, that is a hook, and the arm counts for more.
  function angleOf(off, spin) { const n = Math.max(0, abs(off) - S.calm), h = off * spin < 0 ? abs(spin) : 0, plain = 1.4 * (1 - Math.exp(-n / 8)) + .05 * Math.max(0, n - 14), hook = clamp(abs(off) - 2, 0, 26) * (S.arm + .03); return Math.sign(off) * (plain + (hook - plain) * h) * D; }
  // From the moment the arm hangs straight down: how far the wrist has turned (to the right is plus), and which way the arm swung, in degrees to the right.
  function measure(t) {
    const ahead = [face[0], face[1], 0], right = [face[1], -face[0], 0], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], l = trace.filter(a => a.t >= st.from - 150 && a.t <= t).map(a => { const top = turn(a.q, [0, 1, 0]); return { t: a.t, q: a.q, top, x: dot(top, right), y: dot(top, ahead) }; });
    let back = 0, front = 0, hang = 0, sum = 0, twist = 0; l.forEach((a, i) => { if (a.t <= st.gone && a.y < l[back].y) back = i; }); front = l.findIndex((a, i) => i > back && a.y > .5); if (front < 0) { front = back; l.forEach((a, i) => { if (i > back && a.y > l[front].y) front = i; }); } /* the way the arm sets out, before it crosses the body */ hang = l.findIndex((a, i) => i > back && a.y > 0); if (hang < 0) hang = back;
    // Every small turn is split in two: the swing, about a level line across the body, and the wrist, about the length of the phone. So a phone held at a slant does not look like a turning wrist.
    for (let i = hang + 1; i < l.length; i++) { const d = mul(l[i].q, inv(l[i - 1].q)), g = (d[3] < 0 ? -2 : 2) / D, w = [d[0] * g, d[1] * g, d[2] * g], c = dot(l[i].top, right); sum += (dot(w, l[i].top) - dot(w, right) * c) / max(.25, 1 - c * c); if (abs(sum) > abs(twist)) twist = sum; }
    const across = atan2(l[front].x - l[back].x, l[front].y - l[back].y) / D; const turned = twist + S.sway * clamp(across, -16, 16), k = abs(spinOf(turned)); let late = null;
    { // the straight line that fits the forward swing best, seen from above
      const f = l.filter((a, i) => i > back && a.t <= st.gone && a.y > -.1 && a.y < .75), n = f.length, mx = f.reduce((v, a) => v + a.x, 0) / n, my = f.reduce((v, a) => v + a.y, 0) / n, yy = f.reduce((v, a) => v + (a.y - my) ** 2, 0); if (n > 3 && yy > .15) late = Math.atan(f.reduce((v, a) => v + (a.x - mx) * (a.y - my), 0) / yy) / D - S.fore * S.hand; }
    return { twist: turned, off: late == null ? across - S.lean * S.hand : late + (across - S.lean * S.hand - late) * k };
  }
  function done(t) {
    const g = st.gone, off = st.off, tw = measure(t).twist;
    const out = { k: 'throw', t: g, speed: speedOf(st.peak), peak: Math.round(st.peak), rate: Math.round(st.rate || 0), back: Math.round(st.back), forward: Math.round(st.fwd), after: Math.round(g - st.peakAt), took: Math.round(g - st.from), off: Math.round(off * 10) / 10, twist: Math.round(tw), spin: spinOf(tw), angle: angleOf(off, spinOf(tw)) };
    st = fresh(); blocked = t + 700; return out;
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
  replay(text, feel) { const { looked, raw } = root.throwTrace.unpack(text), d = root.throwDetector(feel); d.ready(looked); let go = null, th = null; for (const { t, q } of raw) { const g = d.orient(t, q); if (g && g.k === 'go') go ||= g; if (g && g.k === 'throw') th ||= g; } return { go, th }; }
};
})(globalThis);
