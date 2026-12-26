// detect.js: turns a phone's motion readings into swings. No page, no network, so it can be tested on its own.
(function (root) {
'use strict';
const D = Math.PI / 180, { sin, cos, abs, max, min, exp, hypot } = Math;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Which way is up, seen from the phone: x to its right edge, y to its top edge, z out of its screen.
const upFrom = (beta, gamma) => { const b = beta * D, g = gamma * D; return [-cos(b) * sin(g), sin(b), cos(b) * cos(g)]; };
// The phone's orientation as a quaternion [x, y, z, w], from the phone to the room (x east, y north, z up).
function quat(alpha, beta, gamma) {
  const x = beta * D / 2, y = gamma * D / 2, z = alpha * D / 2, cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z);
  return [sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz];
}
// Browsers disagree on the order of the three turning speeds, and some old ones on the unit.
// 'Up' moves exactly opposite to the phone, so the right reading is the one that predicts how 'up' moved.
const WAYS = [['order zxy', r => [r.beta, r.gamma, r.alpha], 1], ['order xyz', r => [r.alpha, r.beta, r.gamma], 1], ['order zxy, radians', r => [r.beta, r.gamma, r.alpha], 1 / D], ['order xyz, radians', r => [r.alpha, r.beta, r.gamma], 1 / D]];

root.swingDetector = function (o = {}) {
  // on: turning speed, in degrees a second, that counts as a swing. snap: how suddenly it must build up, in degrees a second per millisecond.
  // A take-back and the arm coming home can be as fast as a gentle swing, but they build up slowly.
  const S = { on: 380, snap: 3.4, left: false, ...o };
  const err = WAYS.map(() => 0); let way = 0, seen = 0, sure = false, up = null, upT = 0, acc = null;
  let burst = null, last = null, prev = 0, prev2 = 0, quiet = 0, rate = 0, lastT = 0, before = 0, count = 0;
  function learn(t, u) { // called for every orientation reading
    if (up && acc && acc.n) {
      const dt = (t - upT) / 1000, du = [u[0] - up[0], u[1] - up[1], u[2] - up[2]], size = hypot(...du);
      if (dt > .004 && dt < .12 && size > .02) {
        WAYS.forEach((w, i) => { const v = w[1](acc).map(a => a / acc.n * w[2] * D), p = cross(up, v); err[i] = err[i] * .995 + min(1, hypot(p[0] * dt - du[0], p[1] * dt - du[1], p[2] * dt - du[2]) / size); });
        if (++seen > 8) { way = err.reduce((b, e, i) => e < err[b] * .8 ? i : b, way); const rest = err.filter((e, i) => i !== way); sure = seen > 14 && err[way] < min(...rest) * .7; }
      }
    }
    up = u; upT = t; acc = { alpha: 0, beta: 0, gamma: 0, n: 0 };
  }
  const side = b => { const share = abs(b.round) / max(1, b.all); return share < .35 ? 'overhead' : (b.round > 0) !== S.left ? 'forehand' : 'backhand'; };
  // Real swings on an iPhone 17 Pro peaked between 960 and 1710.
  const power = v => max(.1, min(1, (v - 400) / 1400));
  return {
    set: k => Object.assign(S, k),
    // A phone that has been here before already knows how its readings are ordered.
    knows(name) { const i = WAYS.findIndex(w => w[0] === name); if (i >= 0) { way = i; sure = true; } return i >= 0; },
    info: () => ({ way: WAYS[way][0], sure, rate: Math.round(rate), count }),
    orient(t, alpha, beta, gamma) { learn(t, upFrom(beta, gamma)); return quat(alpha, beta, gamma); },
    // One motion reading. Returns nothing, or { k: 'swing' } as a swing starts, or { k: 'peak' } once it is past its fastest.
    motion(t, r) {
      if (!r || r.alpha == null) return null;
      if (acc) { acc.alpha += r.alpha; acc.beta += r.beta; acc.gamma += r.gamma; acc.n++; }
      const dt = lastT ? min(.05, max(.001, (t - lastT) / 1000)) : .016; if (lastT) rate = rate ? rate * .98 + .02 / dt : 1 / dt; lastT = t;
      const w = WAYS[way][1](r).map(a => a * WAYS[way][2]), u = up || [0, 1, 0], yaw = w[0] * u[0] + w[1] * u[1] + w[2] * u[2];
      const head = hypot(w[0], w[2]), v = max(S.roll ? hypot(...w) : head, abs(yaw)); // rolling the wrist does not move the racket, so it is left out, except for a toss
      // Coming back from a swing is also fast, so the bar is raised for a moment after each one.
      const bar = last ? max(S.on, .6 * last.peak * exp(-max(0, t - last.end) / 260)) : S.on;
      let out = null;
      if (!burst) { if (v > 120) burst = { t, turn: 0, yaw: 0, round: 0, all: 0, peak: 0, at: t, fired: false }; }
      if (burst) {
        const b = burst; if (!b.fired && b.sign && Math.sign(yaw) !== b.sign && abs(yaw) > 100) { before = b.peak; b.t = t; b.turn = b.yaw = b.peak = b.snap = b.round = b.all = 0; } // turned round: that was the take-back
        b.snap = max((b.snap || 0) * .8, (v - prev2) / (dt * 2000)); if (abs(yaw) > 60) b.sign = Math.sign(yaw);
        b.turn += v * dt; b.yaw += yaw * dt; b.round += yaw * v * dt; b.all += v * v * dt; if (v > b.peak) { b.peak = v; b.at = t; }
        if (!b.fired && v > bar && prev > bar * .6 && b.turn > 4 && (b.snap > S.snap || v > bar * 2.2)) { b.fired = true; b.start = t; count++; out = { k: 'swing', t, side: side(b), power: power(v + max(0, v - prev) / dt * .05) }; }
        else if (b.fired && !b.told && (v < b.peak * .6 || t - b.start > 400)) { b.told = true; last = { peak: b.peak, end: t }; out = { k: 'peak', t: b.at, side: side(b), power: power(b.peak), top: Math.round(b.peak), before: Math.round(before) }; before = 0; }
        // Slowing right down ends a movement, even if the hand never stops. So a real swing can follow a false one, or a toss, at once.
        if (b.told && v < max(170, b.peak * .5) && t - b.start > 100) { burst = null; quiet = 0; prev2 = prev; prev = v; return out; }
        quiet = v < (b.told ? max(140, b.peak * .35) : 120) ? quiet + dt : 0;
        if (quiet > .05 && (!b.fired || b.told && t - b.start > 300)) { if (!b.fired) before = max(b.peak, before * .5); burst = null; quiet = 0; }
      }
      prev2 = prev; prev = v; return out;
    }
  };
};
// Which way the top of the phone points, seen from above, in degrees to the left. Null when it points nearly straight up or down.
const heading = ([x, y, z, w]) => { const a = 2 * (x * y - w * z), b = 1 - 2 * (x * x + z * z); return hypot(a, b) < .3 ? null : Math.round(Math.atan2(-a, b) / D); };
// The middle of the arc from one heading to another. A hard swing starts further back and ends further round, so its middle still shows which way it went.
const middle = (a, b) => a == null || b == null ? null : Math.round(a + (((b - a) % 360 + 540) % 360 - 180) / 2);
root.swingMaths = { quat, upFrom, heading, middle };
})(globalThis);
