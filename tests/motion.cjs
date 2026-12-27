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
// parts: [{ at, ms, turn: [x, y, z] degrees a second at the fastest, in room directions (z up), wrist: the same about the length of the phone, to the right is plus }]
exports.play = function (parts, { ms, hz = 60, order = 'zxy', unit = 1, start = axis(1, 0, 0, 35), noise = 12, seed = 1 }, each) {
  let q = start, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 - .5, step = 1000 / hz;
  for (let t = 0; t < ms; t += step) {
    const w = [0, 0, 0]; for (const p of parts) { const h = hump((t - p.at) / p.ms), y = p.wrist ? rot(q, [0, 1, 0]) : null; for (let i = 0; i < 3; i++) w[i] += (p.turn[i] + (y ? y[i] * p.wrist : 0)) * h; } for (let i = 0; i < 3; i++) w[i] += rnd() * noise;
    q = mul(axis(...w, Math.hypot(...w) * step / 1000), q); const d = rot([-q[0], -q[1], -q[2], q[3]], w).map(v => v * unit);
    each(t, order === 'zxy' ? { alpha: d[2], beta: d[0], gamma: d[1] } : { alpha: d[0], beta: d[1], gamma: d[2] }, euler(q), q);
  }
};
// A tennis stroke: take-back, swing, and the arm coming home. s: how hard, 1 is normal.
const yaw = (a, tilt = .15) => [a * tilt, 0, a];
exports.stroke = (at, kind, s = 1) => kind === 'overhead'
  ? [{ at: at - 620, ms: 420, turn: [220 * s, 0, 0] }, { at: at - 60, ms: 260, turn: [-1000 * s, 0, 90 * s] }, { at: at + 420, ms: 600, turn: [180, 0, 0] }]
  : (k => [{ at: at - 640, ms: 460, turn: yaw(-230 * s * k) }, { at: at - 60, ms: 280, turn: yaw(820 * s * k) }, { at: at + 400, ms: 700, turn: yaw(-300 * s * k) }])(kind === 'forehand' ? 1 : -1);
exports.axis = axis; exports.mul = mul; exports.euler = euler;
// Plays recorded movements, a reading at a time. looked: where the phone rests between them. R.play(raw): raw is [{ t, q }, ...] in ms.
exports.recorded = function (looked) { let run = null, was = looked, last = 0; const R = { looked, play(raw) { run = { raw, from: null }; }, read(t) { let q = R.looked; if (run) { run.from ??= t; const u = t - run.from - 500, l = run.raw, a = l[0].t; // half a second to swing back, before the recording begins
    const mix = (p, n, k) => { const s = p.reduce((m, v, i) => m + v * n[i], 0) < 0 ? -1 : 1, o = p.map((v, i) => v * (1 - k) + n[i] * s * k), z = Math.hypot(...o); return o.map(v => v / z); }; if (u < 0) q = mix(R.looked, l[0].q, Math.max(0, (u + 500) / 500)); else { const i = l.findIndex(p => p.t - a > u); if (i > 0) q = mix(l[i - 1].q, l[i].q, (u - (l[i - 1].t - a)) / (l[i].t - l[i - 1].t)); else { const k = (u - (l.at(-1).t - a)) / 600; if (k < 1) q = mix(l.at(-1).q, R.looked, k); else run = null; } } }
  const d = mul(q, [-was[0], -was[1], -was[2], was[3]]), v = 2 * Math.hypot(d[0], d[1], d[2]) / D / Math.max(.008, (t - last) / 1000); was = q; last = t; return [{ alpha: run ? Math.max(v, 130) : v, beta: 0, gamma: 0 }, euler(q)]; } }; return R; }; // While it plays it never seems to rest: a page that saw a rest would take a new idea of where straight ahead is, and the recording already has the real one.
// The same arm, moved a reading at a time, so that it can answer what happens in a match.
exports.arm = function ({ order = 'xyz', start = axis(1, 0, 0, 35), noise = 40, seed = 5, home = 110 } = {}) { // A.face: which way the person stands, in degrees to the left
  let q = start, r = seed, last = null; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 - .5, A = { parts: [], add: (...p) => A.parts.push(...p.flat()) };
  A.read = t => { const dt = last == null ? .0167 : (t - last) / 1000; last = t; A.parts = A.parts.filter(p => t < p.at + p.ms + 60); const w = [0, 0, 0]; for (const p of A.parts) { const h = hump((t - p.at) / p.ms), y = p.wrist ? rot(q, [0, 1, 0]) : null; for (let i = 0; i < 3; i++) w[i] += (p.turn[i] + (y ? y[i] * p.wrist : 0)) * h; } if (!A.parts.length) { const c = mul(A.pose || (A.face ? mul(axis(0, 0, 1, A.face), start) : start), [-q[0], -q[1], -q[2], q[3]]), g = c[3] < 0 ? -1 : 1, n = Math.hypot(c[0], c[1], c[2]), sp = Math.min(home, Math.acos(Math.min(1, Math.abs(c[3]))) * 2 / D * (home > 110 ? 6 : 3)); if (n > .01) for (let i = 0; i < 3; i++) w[i] += c[i] * g / n * sp; } // between shots the hand drifts back to where it started
    for (let i = 0; i < 3; i++) w[i] += rnd() * noise; q = mul(axis(...w, Math.hypot(...w) * dt), q); const d = rot([-q[0], -q[1], -q[2], q[3]], w); return [order === 'zxy' ? { alpha: d[2], beta: d[0], gamma: d[1] } : { alpha: d[0], beta: d[1], gamma: d[2] }, euler(q)]; };
  return A;
};
// A bowling throw at time 'at', the bottom of the swing. s: how hard. twist: degrees the wrist turns to the right. off: degrees the arm swings to the right of straight ahead. lower: does the arm first come down from looking at the screen?
exports.bowl = function (at, { s = 1, twist = 0, off = 0, lower = true, pause = 0, back = 60, half = 200 } = {}) {
  const c = Math.cos(off * D), n = -Math.sin(off * D), way = v => [v * c, v * n, 0], area = (deg, ms) => deg / (ms / 2000), out = [], down = lower ? 120 : 0;
  out.push({ at: at - half - pause - 900, ms: 850, turn: way(-area(down + back, 850)) }, { at: at - half, ms: half * 2, turn: way(area(back + 75, half * 2) * s) }, { at: at + half + 250, ms: 700, turn: way(area(30, 700)) });
  out.push({ at: at - half * 1.5, ms: half * 2.2, turn: [0, 0, 0], wrist: area(-30, half * 2.2) }); if (twist) out.push({ at: at - 130, ms: 260, turn: [0, 0, 0], wrist: area(twist, 260) }); return out; // the first is the turn that a real arm makes by itself as it comes forward, measured on real throws
};
// A sword cut, fastest at time 'at'. angle: where the tip goes, 0 is to the right and 90 is up. From a guard pointing ahead and 'lift' degrees up.
exports.cut = function (at, angle, { s = 1, half = 110, lift = 35, wind = 45, arc = 110, home = true } = {}) {
  const r = Math.cos(angle * D), u = Math.sin(angle * D), b = [0, Math.cos(lift * D), Math.sin(lift * D)], v = [r, -u * b[2], u * b[1]], w = [b[1] * v[2] - b[2] * v[1], b[2] * v[0] - b[0] * v[2], b[0] * v[1] - b[1] * v[0]], way = (deg, ms) => w.map(k => k * deg / (ms / 2000)), out = [];
  if (wind) out.push({ at: at - half - 420, ms: 420, turn: way(-wind, 420) }); out.push({ at: at - half, ms: half * 2, turn: way(arc * s, half * 2) }); if (home) out.push({ at: at + half + 60, ms: 620, turn: way(-(arc * s - wind), 620) }); return out;
};
