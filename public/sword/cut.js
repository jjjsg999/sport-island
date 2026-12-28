// cut.js: turns a phone's motion into sword cuts and blocks. No page, no network, so it can be tested on its own.
// The long side of the phone is the blade, and its top end is the tip. Only where the tip goes counts, so rolling the wrist changes nothing.
(function (root) {
'use strict';
const D = Math.PI / 180, { abs, min, max, hypot, asin, atan2, round } = Math;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], turn = (q, v) => mul(mul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
// Speeds in degrees a second. least: the slowest cut. arc: how far the tip must travel. past: a cut counts once the tip has slowed to this much of its top speed.
// sure and sharp: below 'sure' a movement must also speed up sharply, in degrees a second each second. Pulling the sword back before a slash is fast but not sharp.
// home: for this many milliseconds after a cut, a weaker movement the other way is only the arm coming back. same: how strong it must be to count after all.
// lean: 1 for a right arm, -1 for a left one, 0 for none. A sideways slash is really an arc: a right arm's drops towards the right by nearly 30 degrees, and its slanted cuts come out steeper. Measured with real slashes on an iPhone; tests/cut.test.cjs has the numbers.
const FEEL = { start: 110, least: 330, sure: 430, sharp: 3000, arc: 28, past: .88, home: 520, same: .85, lean: 0 };
// .6: the full tilt fits the one arm it was measured on; at this strength an arm that doesn't tilt is still read within about 16 degrees.
const straighten = (a, lean) => { if (!lean) return a; const b = (lean < 0 ? 180 - a : a) * D, c = b / D + .6 * (12 + 14 * Math.cos(2 * b) - 12 * Math.sin(2 * b)); return round(wrap(lean < 0 ? 180 - c : c)); };
const WAYS = ['right', 'up-right', 'up', 'up-left', 'left', 'down-left', 'down', 'down-right'], wrap = a => ((a + 180) % 360 + 360) % 360 - 180;

root.swordReader = function (o = {}) {
  const S = { ...FEEL, ...o }; let face = [0, 1], hist = [], st = null, cut = null, last = 0, uP = null, now = { p: [0, 0, 1], v: 0 };
  const see = v => [v[0] * face[1] - v[1] * face[0], v[2], v[0] * face[0] + v[1] * face[1]]; // to the player's right, up, and ahead
  const set = v => { const n = hypot(v[0], v[1]); if (n > .35) { const f = [v[0] / n, v[1] / n], c = Math.cos, a = face; face = f; if (hypot(f[0] - a[0], f[1] - a[1]) > .02) { hist = []; st = null; } } };
  const close = () => { const s = st; st = null; const e = s.pts[s.pts.length - 1], z = way(s); return { k: 'stroke', t: s.t, took: round(e.t - s.t), peak: round(s.peak), arc: round(s.arc), angle: z, way: name(z), read: s.read || 'no' }; };
  function way(s) { // where the tip was heading around its fastest moment, before the arm's curve carries it off
    const i = s.pts.findIndex(q => q.v === s.peak), n = s.pts.length; let a = max(0, i - 1), b = i; while (a > 0 && s.pts[a].v > s.peak * .8) a--; while (b < n - 1 && s.pts[b + 1].v > s.peak * .8) b++;
    // Up means the tip rising, and past straight overhead it means going on over the player's head. So a chop from behind the shoulder is 'down' all the way.
    const f = s.pts[a].p, g = s.pts[b].p, m = [f[0] + g[0], f[1] + g[1], f[2] + g[2]], k = hypot(...m) || 1, d = [g[0] - f[0], g[1] - f[1], g[2] - f[2]]; let r = m[0] / k, h = m[2] / k; const u = m[1] / k, l = hypot(r, h);
    if (l < .05 || abs(u) > .8 && h < .15) { r = 0; h = 1; } else { r /= l; h /= l; } const tip = atan2(u, (m[0] * r + m[2] * h) / k), out = d[0] * r + d[2] * h; return round(atan2(d[1] * Math.cos(tip) - out * Math.sin(tip), d[0] * h - d[2] * r) / D);
  }
  return {
    get face() { return face; }, get now() { return now; }, get feel() { return S; }, see, set: k => Object.assign(S, k),
    // Straight ahead is where the blade points, or, while the player looks at the screen, where the back of the phone looks.
    point(q) { set(turn(q, [0, 1, 0])); }, look(q) { set(turn(q, [0, 1, -1])); },
    // Which way the blade points in the room, in degrees. It should not change while the phone stays put, so this shows any drift.
    heading(q) { const b = turn(q, [0, 1, 0]); return atan2(b[0], b[1]) / D; },
    // The line the blade makes in front of the player: 0 is level, 90 is upright. across: 1 when it is held right across, 0 when it points ahead.
    line(q) { const p = see(turn(q, [0, 1, 0])); let a = atan2(p[1], p[0]) / D; if (a < 0) a += 180; return { angle: a % 180, across: hypot(p[0], p[1]) }; },
    // One reading. Returns what it finished: { k: 'cut' } just after the tip's fastest moment, and { k: 'stroke' } for every movement once it is over.
    orient(t, q) {
      const p = see(turn(q, [0, 1, 0])), out = []; hist.push({ t, p }); while (hist.length > 2 && t - hist[1].t >= 26) hist.shift(); const a = hist[0], dt = (t - a.t) / 1000, step = last ? min(.06, (t - last) / 1000) : 0; last = t; if (dt < .012) return out;
      const d = [p[0] - a.p[0], p[1] - a.p[1], p[2] - a.p[2]], n = hypot(...d), v = 2 * asin(min(1, n / 2)) / D / dt, u = n > 1e-4 ? d.map(k => k / n) : uP; now = { p, v };
      if (st && (v < S.start || uP && u[0] * uP[0] + u[1] * uP[1] + u[2] * uP[2] < 0)) out.push(close()); uP = u;
      if (!st && v >= S.start) st = { t: a.t, peak: 0, arc: 0, pts: [{ t: a.t, p: a.p, v }], read: '' };
      if (st) {
        st.pts.push({ t, p, v }); st.arc += v * step; if (v > st.peak) { st.peak = v; st.at = t; }
        if (!st.read && st.peak >= S.least && (st.peak >= S.sure || st.peak * 1000 / max(20, st.at - st.t) >= S.sharp) && st.arc >= S.arc && (v <= st.peak * S.past || st.arc > 115)) {
          const raw = way(st), angle = straighten(raw, S.lean), home = cut && st.t - cut.t < S.home && abs(wrap(angle - cut.angle)) > 115 && st.peak < cut.peak * S.same; if (home) st.read = 'home';
          else { st.read = 'cut'; cut = { k: 'cut', t, angle, raw, way: name(angle), peak: round(st.peak), arc: round(st.arc), took: round(t - st.t), after: round(t - st.at) }; out.push(cut); }
        }
      }
      return out;
    }
  };
};
const name = a => WAYS[(round(a / 45) + 8) % 8];
root.swordMaths = { mul, turn, wrap, WAYS, name, straighten };
})(globalThis);
