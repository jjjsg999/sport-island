// throw.js: turns a phone's motion into a bowling throw. No page, no network, so it can be tested on its own.
// The arm swings back, then forward and up. It moves fastest at the bottom, and that is where the ball leaves the hand, by itself.
// Only the turning of the arm counts, not how the phone sits in the hand, so any firm grip works.
(function (root) {
'use strict';
const D = Math.PI / 180, { abs, min, max, hypot, acos, atan2, sign } = Math, clamp = (v, a, b) => max(a, min(b, v));
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3);
// How a swing becomes a ball. slow and fast: the arm's top speed, in degrees a second, for the slowest and the fastest ball.
const FEEL = { least: 230, slow: 260, fast: 900, low: 5, high: 11, back: 20, arm: .075, wrist: 14, full: 75 };

root.throwDetector = function (o = {}) {
  const S = { ...FEEL, ...o }; let face = null, last = null, hist = [], st = null, rate = 0, log = [], blocked = 0;
  const fresh = () => ({ back: 0, backAt: 0, fwd: 0, peak: 0, peakAt: 0, ax: [0, 0], gone: 0, from: 0 }); st = fresh();
  // Which way the player faces: while they look at the screen, its back and its top both point ahead.
  function look(q) { const v = turn(q, [0, 1, -1]), n = hypot(v[0], v[1]); if (n > .35) face = [v[0] / n, v[1] / n]; return face; }
  return {
    set: k => Object.assign(S, k), get feel() { return S; }, get face() { return face; },
    // Call this while the screen is being touched or looked at, and before every throw.
    ready(q) { look(q); st = fresh(); log = []; },
    // The phone's own turning speed, in any order of axes: only its size is used, to double-check.
    motion(t, r) { if (r && r.alpha != null) { const v = hypot(r.alpha, r.beta, r.gamma); rate = v; if (st.fwd > 0 && !st.gone) st.rate = max(st.rate || 0, v); } },
    // One orientation reading. Returns nothing, { k: 'go', speed } as the ball leaves the hand, or a moment later { k: 'throw', ... } with everything known about it.
    orient(t, q) {
      hist.push({ t, q }); while (hist.length > 2 && t - hist[0].t > 60) hist.shift(); const a = hist[0]; if (!face) look(q); if (t - a.t < 12) return null;
      const dt = (t - a.t) / 1000, d = mul(q, inv(a.q)), g = d[3] < 0 ? -1 : 1, s = hypot(d[0], d[1], d[2]), k = s > 1e-6 ? 2 * acos(clamp(abs(d[3]), 0, 1)) / D / dt / s * g : 0, w = [d[0] * k, d[1] * k, d[2] * k]; // turning speed in the room, over the last few readings
      const v = w[0] * face[1] - w[1] * face[0], twist = turn(inv(q), w)[1], step = last ? min(.05, (t - last) / 1000) : 0; last = t; // v: forward and up is plus. twist: about the arm, to the right is plus
      if (log.length < 400) log.push([Math.round(t), Math.round(v), Math.round(twist)]);
      if (st.gone) { if (t - st.gone >= 110) { const z = done(t); return z; } return null; }
      if (v < -45) { if (st.fwd > 0) { const f = st.fwd; st = fresh(); if (f > 60) st.back = 0; } st.back += -v * step; st.backAt = t; }
      else if (v > 45 && t < blocked) return null;
      else if (v > 45) {
        if (!st.fwd) st.from = t; st.fwd += v * step; st.ax[0] += w[0] * step; st.ax[1] += w[1] * step; if (v > st.peak) { st.peak = v; st.peakAt = t; st.q = q; }
        const swungBack = st.back >= S.back && st.from - st.backAt < 1500; if (st.peak >= S.least && swungBack && st.fwd > 22 && (v < st.peak * .93 && t - st.peakAt > 8 || st.fwd > 130)) { st.gone = t; return { k: 'go', t, speed: speedOf(st.peak) }; }
      } else if (st.fwd > 0) { const soft = st.peak > 110 && st.back >= S.back; const p = st.peak; st = fresh(); if (soft && p < S.least) return { k: 'soft', t, peak: Math.round(p) }; }
      else if (st.back && t - st.backAt > 1500) st = fresh();
      return null;
    },
    get log() { return log; }, get arm() { return st.fwd - st.back; } // where the arm is now, in degrees: minus is behind where it started
  };
  function speedOf(p) { return S.low + (S.high - S.low) * clamp((p - S.slow) / (S.fast - S.slow), 0, 1) ** .85; }
  function done(t) {
    const g = st.gone, near = log.filter(l => l[0] >= st.peakAt - 170 && l[0] <= g + 110); let tw = 0; for (let i = 1; i < near.length; i++) tw += near[i][2] * min(50, near[i][0] - near[i - 1][0]) / 1000;
    const n = hypot(...st.ax) || 1, dir = [-st.ax[1] / n, st.ax[0] / n], off = atan2(dir[0] * face[1] - dir[1] * face[0], dir[0] * face[0] + dir[1] * face[1]) / D; // off: how far to the right of straight ahead the arm swung, in degrees
    const out = { k: 'throw', t: g, speed: speedOf(st.peak), peak: Math.round(st.peak), rate: Math.round(st.rate || 0), back: Math.round(st.back), forward: Math.round(st.fwd), after: Math.round(g - st.peakAt), took: Math.round(g - st.from), off: Math.round(off * 10) / 10, twist: Math.round(tw), spin: spinOf(tw), angle: clamp(off, -28, 28) * S.arm * D };
    st = fresh(); blocked = t + 700; return out;
  }
  function spinOf(tw) { return sign(tw) * clamp((abs(tw) - S.wrist) / (S.full - S.wrist), 0, 1); }
};
root.throwMaths = { mul, inv, turn };
})(globalThis);
