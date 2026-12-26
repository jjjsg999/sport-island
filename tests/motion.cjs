// A pretend arm. It turns a phone through made-up movements and gives the readings a real phone would.
const D = Math.PI / 180;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const rot = (q, v) => { const p = mul(mul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]); return [p[0], p[1], p[2]]; };
const axis = (x, y, z, deg) => { const n = Math.hypot(x, y, z) || 1, s = Math.sin(deg * D / 2); return [x / n * s, y / n * s, z / n * s, Math.cos(deg * D / 2)]; };
// Quaternion back to the browser's alpha, beta and gamma.
function euler(q) {
  const x = rot(q, [1, 0, 0]), y = rot(q, [0, 1, 0]), z = rot(q, [0, 0, 1]); let a, b, g; // columns of the turn
  if (z[2] > 0) { a = Math.atan2(-y[0], y[1]); b = Math.asin(y[2]); g = Math.atan2(-x[2], z[2]); }
  else { a = Math.atan2(y[0], -y[1]); b = -Math.asin(y[2]); b += b >= 0 ? -Math.PI : Math.PI; g = Math.atan2(x[2], -z[2]); }
  return [((a / D) % 360 + 360) % 360, b / D, g / D];
}
const hump = (u) => u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2;
// parts: [{ at, ms, turn: [x, y, z] degrees a second at the fastest, in room directions (z up) }]
exports.play = function (parts, { ms, hz = 60, order = 'zxy', unit = 1, start = axis(1, 0, 0, 35), noise = 12, seed = 1 }, each) {
  let q = start, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 - .5, step = 1000 / hz;
  for (let t = 0; t < ms; t += step) {
    const w = [0, 0, 0]; for (const p of parts) { const h = hump((t - p.at) / p.ms); for (let i = 0; i < 3; i++) w[i] += p.turn[i] * h; } for (let i = 0; i < 3; i++) w[i] += rnd() * noise;
    q = mul(axis(...w, Math.hypot(...w) * step / 1000), q); const d = rot([-q[0], -q[1], -q[2], q[3]], w).map(v => v * unit);
    each(t, order === 'zxy' ? { alpha: d[2], beta: d[0], gamma: d[1] } : { alpha: d[0], beta: d[1], gamma: d[2] }, euler(q), q);
  }
};
// A tennis stroke: take-back, swing, and the arm coming home. s: how hard, 1 is normal.
const yaw = (a, tilt = .15) => [a * tilt, 0, a];
exports.stroke = (at, kind, s = 1) => kind === 'overhead'
  ? [{ at: at - 620, ms: 420, turn: [220 * s, 0, 0] }, { at: at - 60, ms: 260, turn: [-1000 * s, 0, 90 * s] }, { at: at + 420, ms: 600, turn: [180, 0, 0] }]
  : (k => [{ at: at - 640, ms: 460, turn: yaw(-230 * s * k) }, { at: at - 60, ms: 280, turn: yaw(820 * s * k) }, { at: at + 400, ms: 700, turn: yaw(-300 * s * k) }])(kind === 'forehand' ? 1 : -1);
exports.axis = axis; exports.mul = mul;
// The same arm, moved a reading at a time, so that it can answer what happens in a match.
exports.arm = function ({ order = 'xyz', start = axis(1, 0, 0, 35), noise = 40, seed = 5, home = 110 } = {}) { // A.face: which way the person stands, in degrees to the left
  let q = start, r = seed, last = null; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 - .5, A = { parts: [], add: (...p) => A.parts.push(...p.flat()) };
  A.read = t => { const dt = last == null ? .0167 : (t - last) / 1000; last = t; A.parts = A.parts.filter(p => t < p.at + p.ms + 60); const w = [0, 0, 0]; for (const p of A.parts) { const h = hump((t - p.at) / p.ms); for (let i = 0; i < 3; i++) w[i] += p.turn[i] * h; } if (!A.parts.length) { const c = mul(A.face ? mul(axis(0, 0, 1, A.face), start) : start, [-q[0], -q[1], -q[2], q[3]]), g = c[3] < 0 ? -1 : 1, n = Math.hypot(c[0], c[1], c[2]), sp = Math.min(home, Math.acos(Math.min(1, Math.abs(c[3]))) * 2 / D * (home > 110 ? 6 : 3)); if (n > .01) for (let i = 0; i < 3; i++) w[i] += c[i] * g / n * sp; } // between shots the hand drifts back to where it started
    for (let i = 0; i < 3; i++) w[i] += rnd() * noise; q = mul(axis(...w, Math.hypot(...w) * dt), q); const d = rot([-q[0], -q[1], -q[2], q[3]], w); return [order === 'zxy' ? { alpha: d[2], beta: d[0], gamma: d[1] } : { alpha: d[0], beta: d[1], gamma: d[2] }, euler(q)]; };
  return A;
};
