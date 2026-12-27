// holes.js: the shape of every hole. No page and no pictures, so the ball, the computer's players and the drawing all use exactly the same land.
// x is right, y is up, and the hole is played towards -z from a tee at 0, 0. Metres.
(function (root) {
'use strict';
const { sin, cos, PI, abs, min, max, hypot, exp, floor, atan2, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (v, w) => exp(-v * v / (w * w));
const hash = (i, j) => { let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
// Soft random hills between -1 and 1.
const noise = (x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }, hills = (x, z) => noise(x, z) * .58 + noise(x * 2.1 + 7, z * 2.1 + 3) * .28 + noise(x * 4.3 + 1, z * 4.3 + 9) * .14, join = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
// How far outside a rounded shape a spot is; below nothing is inside.
const blob = (x, z, b) => { const c = cos(b.turn || 0), s = sin(b.turn || 0), X = x - b.x, Z = z - b.z, p = (X * c + Z * s), q = (-X * s + Z * c), r = hypot(p, q), e = hypot(p / b.rx, q / b.rz); if (e < 1e-3) return -min(b.rx, b.rz); const a = atan2(q, p), k = b.seed || 0; return r * (1 - (1 + (b.wave ?? .07) * (sin(2 * a + k) + .6 * sin(3 * a + 2.3 * k))) / e); };
// A smooth way through some points: [x, z, half as wide as it is there].
const curve = pts => { const out = [], P = i => pts[clamp(i, 0, pts.length - 1)]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push([0, 1, 2].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); } out.push([...pts.at(-1)]); let s = 0; out.forEach((p, i) => { if (i) s += hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); p[3] = s; }); return out; };
// The nearest place on such a way: how far off it, how far along, and how far outside its edge.
const along = (x, z, c) => { let best = 1e9, s = 0, edge = 1e9; for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = hypot(x - a[0] - dx * t, z - a[1] - dz * t), e = d - lerp(a[2], b[2], t); if (d < best) { best = d; s = lerp(a[3], b[3], t); } edge = min(edge, e); } return { off: best, s, edge }; };

// Two edges meeting in a rounded corner.
const round2 = (a, b, r) => hypot(max(0, a + r), max(0, b + r)) + min(0, max(a, b) + r) - r;

/* ---- the three holes ---- */
const HOLES = [
{ id: 'cove', name: 'Fisherman’s Cove', where: 'Outlying island', par: 3, wind: [1.6, .6], look: 'day', box: [-138, 96, -222, 66], level: 0, beach: 1.25, depth: .85,
  // Two headlands and the arm of land that joins them on the left, around a cove.
  tee: { x: 0, z: 1, rx: 5.5, rz: 6.5, wave: 0, y: 17 }, way: [[0, 0, 1], [0, -146, 1]], cup: [5, -149],
  fair: [{ x: 0, z: -141, rx: 21, rz: 17, seed: 1, wave: .08 }, { x: -30, z: -128, rx: 17, rz: 10, turn: -.5, seed: 2 }],
  green: { x: 2, z: -146, rx: 13.5, rz: 10, turn: .15, seed: 2.2, wave: .08, y: 8.2, tilt: [-.012, .024], bumps: [[-7, -4, .32, 5], [7, 5, -.2, 5]] },
  sand: [{ x: -9, z: -130, rx: 5.4, rz: 3.4, turn: .3, seed: 1, wave: .16 }, { x: 12, z: -131.5, rx: 4.2, rz: 3.2, turn: -.4, seed: 3, wave: .16 }, { x: 20.5, z: -147, rx: 3, rz: 5, turn: .2, seed: 5, wave: .14 }, { x: -3, z: -162, rx: 6.5, rz: 2.6, turn: -.08, seed: 2, wave: .14 }],
  land(x, z) {
    const a = blob(x, z, { x: -10, z: 24, rx: 50, rz: 37, seed: 1.2, wave: .05 }), b = along(x, z, this.arm ||= curve([[-60, 34, 30], [-98, -12, 30], [-100, -76, 30], [-62, -128, 26], [-30, -146, 20]])).edge, c = blob(x, z, { x: -2, z: -150, rx: 41, rz: 33, seed: 2.1, wave: .06 });
    const L = join(join(a, b, 16), c, 14) + noise(x * .07, z * .07) * 3.4 + noise(x * .19, z * .19) * 1.5, bay = 1 - smooth(.35, 1.15, hypot((x + 66) / 44, (z + 58) / 44)), inland = smooth(-34, -92, x), top = lerp(lerp(17, 8.2, smooth(6, -96, z)), 11, bay) + inland * (11 + 8 * noise(x * .021 + 4, z * .021)) + hills(x * .04, z * .04) * 1.6;
    const sea = -1.1 - clamp(L * .28, 0, 9), cliff = lerp(sea, top, smooth(1.5, -5.5, L)), shore = clamp(-L * .085, -4, 1.7) + (top - 1.7) * smooth(-13, -48, L); return lerp(cliff, shore, smooth(0, .8, bay));
  } },
{ id: 'valley', name: 'Reservoir Bend', where: 'Country park', par: 5, wind: [-1.2, -1.4], look: 'morning', box: [-108, 198, -480, 48], level: -1.6, depth: .8,
  tee: { x: 0, z: 1, rx: 5.5, rz: 6.5, wave: 0, y: 7 }, way: [[0, 0, 3], [-5, -60, 13], [-13, -130, 19], [-6, -215, 21], [38, -305, 18], [88, -368, 16], [110, -398, 12]], cup: [115, -404], from: 48,
  fair: [{ x: 110, z: -398, rx: 20, rz: 19, seed: 2 }], lake: { x: 92, z: -186, rx: 50, rz: 84, turn: .12, seed: 1.4, wave: .09 },
  green: { x: 111, z: -401, rx: 12.5, rz: 14.5, turn: .4, seed: 1, wave: .09, y: 3.4, tilt: [.012, .017], bumps: [[-5, 5, .3, 6], [-3, -9, .3, 6]] },
  sand: [{ x: -36, z: -196, rx: 7, rz: 4.6, turn: 1.1, seed: 1, wave: .17 }, { x: 21, z: -222, rx: 4.4, rz: 6.4, turn: .4, seed: 4, wave: .16 }, { x: 25, z: -330, rx: 6.6, rz: 4, turn: -.7, seed: 2, wave: .16 }, { x: 95, z: -389, rx: 4, rz: 6, turn: .6, seed: 3, wave: .16 }, { x: 126, z: -391, rx: 3.6, rz: 5.4, turn: -.5, seed: 6, wave: .15 }, { x: 113, z: -421, rx: 7, rz: 2.8, turn: .2, seed: 5, wave: .14 }],
  land(x, z, w) { const l = blob(x, z, this.lake), up = smooth(34, 170, w.off - 40 * smooth(60, 8, l)), wall = min(up, smooth(8, 120, l)); let y = 2.4 + hills(x * .022, z * .022) * 2.4 + 5 * smooth(-70, 10, z) + wall * (34 + 26 * noise(x * .013 + 2, z * .013)) + wall * hills(x * .05, z * .05) * 7; return lerp(y, this.level - 3.4, smooth(5, -9, l)) - .7 * bell(l - 3, 5); } },
{ id: 'peak', name: 'Lamplighter’s Ridge', where: 'The Peak at sunset', par: 4, wind: [3.4, -1], look: 'sunset', box: [-120, 108, -402, 48], level: -1e4, depth: .85,
  tee: { x: 0, z: 1, rx: 5.5, rz: 6.5, wave: 0, y: 47.4 }, way: [[0, 0, 3], [6, -58, 11], [13, -120, 17], [4, -195, 19], [-10, -262, 16], [-8, -318, 13]], cup: [-13, -329], from: 36, keep: (x, z) => abs(x + 59) < 6.5 && z < -14,
  fair: [{ x: -9, z: -322, rx: 19, rz: 20, seed: 1 }],
  green: { x: -9, z: -326, rx: 14, rz: 12, turn: .1, seed: 3, wave: .09, y: 9, tilt: [-.02, .018], bumps: [[6, 4, .34, 6], [-9, 6, -.22, 5]] },
  sand: [{ x: 37, z: -188, rx: 5, rz: 7.6, turn: -.2, seed: 1, wave: .17 }, { x: -22, z: -214, rx: 4.6, rz: 7, turn: .3, seed: 2, wave: .16 }, { x: 8, z: -309, rx: 4.4, rz: 3.6, turn: .6, seed: 3, wave: .16 }, { x: -25, z: -312, rx: 4.6, rz: 4, turn: -.5, seed: 5, wave: .16 }, { x: -8, z: -345, rx: 7, rz: 2.8, turn: .05, seed: 4, wave: .14 }],
  land(x, z, w) { const s = w.s, step = 45.5 - 13 * smooth(1, 58, s) - 12 * smooth(120, 190, s) - 12 * smooth(222, 292, s), left = smooth(26, 96, -(x - 2)), right = smooth(28, 150, x), end = smooth(-352, -560, z); return step + hills(x * .024 + 3, z * .024) * 2 * (1 - end) + left * (19 + 10 * noise(x * .02, z * .02)) * (1 - smooth(-300, -420, z)) - right * (54 + 12 * noise(x * .03, z * .03)) - end * 128; } }
];

/* ---- worked out once for each hole ---- */
const STEP = 1.5;
function make(d) {
  const [x0, x1, z0, z1] = d.box, nx = round((x1 - x0) / STEP) + 1, nz = round((z1 - z0) / STEP) + 1, N = nx * nz, h = new Float32Array(N), fa = new Float32Array(N), gr = new Float32Array(N), sa = new Float32Array(N), way = curve(d.way), G = d.green, mown = d.from != null;
  const greenY = (x, z) => { const X = x - G.x, Z = z - G.z; return G.y + X * G.tilt[0] + Z * G.tilt[1] + G.bumps.reduce((s, [a, b, k, w]) => s + k * exp(-((X - a) ** 2 + (Z - b) ** 2) / (w * w)), 0); };
  const spot = (x, z) => {
    const w = along(x, z, way), g = blob(x, z, G), t = blob(x, z, d.tee), s = d.sand.reduce((m, b) => min(m, blob(x, z, b)), 1e3), f = min(mown ? round2(w.edge, d.from - w.s, 7) : 1e3, d.fair.reduce((m, b) => min(m, blob(x, z, b)), 1e3)); let y = d.land(x, z, w);
    y += (noise(x * .11, z * .11) * .3 + noise(x * .31, z * .31) * .08) * smooth(0, 9, min(f, g, t - 2)); y = lerp(y, greenY(x, z), smooth(11, 2, g)); y = lerp(y, d.tee.y, smooth(5, 0, t)); if (s < 3) y += -d.depth * smooth(.3, -2.6, s) + .26 * bell(s - 1, 1); return { y, f, g, s, t, off: w.off, along: w.s };
  };
  for (let j = 0, n = 0; j < nz; j++) for (let i = 0; i < nx; i++, n++) { const p = spot(x0 + i * STEP, z0 + j * STEP); h[n] = p.y; fa[n] = min(p.f, p.t); gr[n] = p.g; sa[n] = p.s; }
  const mix4 = (a, n, u, v) => (a[n] * (1 - u) + a[n + 1] * u) * (1 - v) + (a[n + nx] * (1 - u) + a[n + nx + 1] * u) * v;
  const name = (y, sx, sz, f, g, s) => y < d.level ? 'water' : s < 0 ? 'sand' : g < 0 ? 'green' : f < 0 || g < 1.3 ? 'fairway' : d.beach && y < d.level + d.beach ? 'sand' : sx * sx + sz * sz > 1 ? 'rock' : 'rough';
  // What is underfoot: how high, how steeply it rises to the right and towards the player, and what it is.
  const ground = (x, z) => { const a = (x - x0) / STEP, b = (z - z0) / STEP, i = floor(a), j = floor(b); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) { const p = spot(x, z), y = p.y, sx = spot(x + 1, z).y - y, sz = spot(x, z + 1).y - y; return { y: max(y, d.level), sx, sz, kind: name(y, sx, sz, p.f, p.g, p.s) }; } const u = a - i, v = b - j, n = j * nx + i, y = mix4(h, n, u, v), sx = ((h[n + 1] - h[n]) * (1 - v) + (h[n + nx + 1] - h[n + nx]) * v) / STEP, sz = ((h[n + nx] - h[n]) * (1 - u) + (h[n + nx + 1] - h[n + 1]) * u) / STEP, kind = name(y, sx, sz, mix4(fa, n, u, v), mix4(gr, n, u, v), mix4(sa, n, u, v)); return kind === 'water' ? { y: d.level, sx: 0, sz: 0, kind } : { y, sx, sz, kind }; };
  const total = way.at(-1)[3], toGo = (x, z) => { const w = along(x, z, way), near = hypot(d.cup[0] - x, d.cup[1] - z); return max(near, near < 60 ? 0 : total - w.s + w.off * .35); };
  const along0 = z => { let b = way[0]; for (const p of way) if (abs(p[1] - z) < abs(b[1] - z)) b = p; return b[0]; };
  // Trees stand back from the mown grass, and never between the tee and the hole.
  const trees = []; { const dense = { cove: .16, valley: .62, peak: .42 }[d.id], gap = 6.2; for (let j = 0, z = z0 + 4; z < z1 - 2; z += gap, j++) for (let i = 0, x = x0 + 4; x < x1 - 2; x += gap, i++) { const X = x + (hash(i + 91, j) - .5) * gap * .9, Z = z + (hash(i, j + 77) - .5) * gap * .9, p = spot(X, Z), e = min(p.f, p.g - 4, p.t - 6, p.s - 2), thick = clamp(.5 + noise(X * .045 + 9, Z * .045) * .9, 0, 1), g = ground(X, Z); if (e < 9 || g.kind !== 'rough' || g.sx ** 2 + g.sz ** 2 > .6 || g.y < d.level + 1.8 || hash(i + 5, j + 11) > dense * (.25 + 1.35 * thick) * (e < 16 ? .5 : 1)) continue; if (d.keep && d.keep(X, Z)) continue; const m = hypot(X, Z - 6), open = Z > -(d.from || 34) - 34 && Z < 14 && abs(X - along0(Z)) < 14 + max(0, -Z) * .16; if (open || m < 13) continue; if (d.lake) { const l = blob(X, Z, d.lake); if (X < d.lake.x + 6 && l < 34 && Z > -262 && Z < -84 && hash(i + 61, j) < .86) continue; } if (d.id === 'peak' && Z < -346 && X > -58) continue; const k = 1.5 + hash(i + 3, j + 29) * 1.5; trees.push({ x: X, z: Z, y: g.y, k, kind: hash(i + 41, j + 2), top: g.y + k * 2.9, mid: g.y + k * 1.75, r: k * 1.12, seed: i * 71 + j }); } }
  const cell = 12, bins = new Map(); trees.forEach((t, i) => { const k = floor(t.x / cell) + ',' + floor(t.z / cell); bins.has(k) ? bins.get(k).push(i) : bins.set(k, [i]); });
  // The tree whose leaves a ball is in, or -1.
  const inTree = (x, y, z) => { const a = floor(x / cell), b = floor(z / cell); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const n of bins.get(i + ',' + j) || []) { const t = trees[n]; if (y < t.top && (x - t.x) ** 2 + (z - t.z) ** 2 + (y - t.mid) ** 2 < t.r * t.r) return n; } return -1; };
  return { ...d, way, total, spot, ground, toGo, trees, inTree, grid: { STEP, x0, z0, nx, nz, h, fa, gr, sa }, length: round(hypot(d.cup[0], d.cup[1]) < total ? (mown ? total : hypot(d.cup[0], d.cup[1])) : hypot(d.cup[0], d.cup[1])), tee0: [0, 0] };
}
const made = {};
root.HOLES = HOLES; root.holeFor = i => made[i] ||= make(HOLES[i]); root.LANDMATHS = { noise, hills, hash, smooth, blob, along, curve, lerp, clamp };
})(globalThis);
