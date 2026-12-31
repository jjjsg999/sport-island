// flight.js: where a golf ball goes. No page and no pictures, so it can be tested on its own. x is right, y is up, and the shot goes towards -z. Metres and seconds.
(function (root) {
'use strict';
const D = Math.PI / 180, G = 9.81, { abs, min, max, hypot, sin, cos, sqrt, exp, sign } = Math, clamp = (v, a, b) => max(a, min(b, v));
// v: how fast a full swing sends the ball off. loft: how steeply, in degrees. The distances that come out are close to a good amateur's.
const CLUBS = { driver: { name: 'Driver', v: 66, loft: 13 }, wood: { name: '3 wood', v: 59, loft: 15 }, iron: { name: '5 iron', v: 51, loft: 18 }, iron7: { name: '7 iron', v: 45.5, loft: 23 }, iron9: { name: '9 iron', v: 40, loft: 29 }, wedge: { name: 'Wedge', v: 35, loft: 34 }, putter: { name: 'Putter' } };
// spring: how much of its fall a ball keeps when it bounces. slip: how much of its way forward. drag: how quickly it stops rolling, as a share of its weight.
const LAND = { fairway: { spring: .36, slip: .68, drag: .16 }, rough: { spring: .22, slip: .45, drag: .42 }, green: { spring: .3, slip: .6, drag: .066 }, sand: { spring: .05, slip: .2, drag: .9 }, rock: { spring: .5, slip: .75, drag: .3 } };
const AIR = .0045, LIFT = .0034, SIDE = .0024, HOLE = .054, STEP = 1 / 240, flat = () => ({ y: 0, sx: 0, sz: 0, kind: 'fairway' });

// A shot through the air. o: { club, power, start: degrees to the right, bend: -1 left to 1 right, wind: [x, z], x, z, ground(x, z): { y, sx, sz: how steeply it rises that way, kind },
// inTree(x, y, z): the tree it is in or -1, hole: [x, z], step: a longer one is quicker and rougher }
function fly(o) {
  const c = CLUBS[o.club || 'iron'], DT = o.step || STEP, ground = o.ground || flat, w = o.wind || [0, 0], a = (o.start || 0) * D, l = (o.loft ?? c.loft) * D, v0 = c.v * o.power; let x = o.x || 0, z = o.z || 0, g = ground(x, z), y = g.y + .02, vx = sin(a) * cos(l) * v0, vy = sin(l) * v0, vz = -cos(a) * cos(l) * v0, t = 0, down = false, carry = 0, top = 0, n = 0; const x0 = x, z0 = z, path = [[x, y, z]], hits = []; let landed = null, wet = false, holed = false, leaf = -1;
  while (t < 30) {
    t += DT; n++; g = ground(x, z);
    if (!down) {
      const rx = vx - w[0], rz = vz - w[1], v = hypot(rx, vy, rz), h = hypot(rx, rz) || 1, lift = LIFT * v * exp(-t / 7), side = SIDE * v * (o.bend || 0);
      const ax = -AIR * v * rx - lift * vy * rx / h - side * rz, ay = -G - AIR * v * vy + lift * h, az = -AIR * v * rz - lift * vy * rz / h + side * rx; vx += ax * DT; vy += ay * DT; vz += az * DT; x += vx * DT; y += vy * DT; z += vz * DT; top = max(top, y); g = ground(x, z);
      if (o.inTree && y > g.y) { const k = o.inTree(x, y, z); if (k >= 0 && k !== leaf) { const q = Math.sin(k * 12.9 + t * 7) * .9, X = vx; vx = (vx * cos(q) - vz * sin(q)) * .24; vz = (X * sin(q) + vz * cos(q)) * .24; vy *= .3; hits.push([t, 9, 'leaf']); leaf = k; } }
      if (y <= g.y && g.kind === 'water') { y = g.y; hits.push([t, abs(vy), 'water']); landed ||= [x, z]; wet = true; break; }
      if (y <= g.y && vy < 0) { const m = LAND[g.kind] || LAND.fairway, s = 1 / hypot(g.sx, 1, g.sz), nx = -g.sx * s, ny = s, nz = -g.sz * s, vn = vx * nx + vy * ny + vz * nz; if (!landed) { landed = [x, z]; carry = hypot(x - x0, z - z0); } hits.push([t, abs(vn), g.kind]); const k = m.slip; vx = (vx - vn * nx) * k - vn * m.spring * nx; vy = (vy - vn * ny) * k - vn * m.spring * ny; vz = (vz - vn * nz) * k - vn * m.spring * nz; y = g.y; if (abs(vn) * m.spring < .7) { down = true; } }
    } else { if (g.kind === 'water') { hits.push([t, 1, 'water']); wet = true; break; } if (o.hole) { const d = hypot(o.hole[0] - x, o.hole[1] - z), v = hypot(vx, vz); if (d < HOLE + .03 && v < 2.4) { holed = true; hits.push([t, v, 'hole']); [x, z] = o.hole; y = ground(x, z).y - .08; break; } } const r = roll(vx, vz, g, LAND[g.kind] || LAND.fairway, DT); if (!r) break; [vx, vz] = r; x += vx * DT; z += vz * DT; y = ground(x, z).y; }
    if (n % 4 === 0) path.push([x, y, z]);
  }
  path.push([x, y, z]); return { path, hits, wet, holed, carry, landed: landed || [x, z], top, x, z, total: hypot(x - x0, z - z0), time: t, side: x - x0 };
}
// Rolling on a slope: the hill pulls and the grass holds. Nothing once the ball has stopped.
function roll(vx, vz, g, m, STEP = 1 / 240) { const v = hypot(vx, vz), pull = hypot(g.sx, g.sz) * G, hold = m.drag * G; if (v < hold * STEP * 1.5 && pull <= hold) return null; const k = v > 1e-6 ? hold * STEP / v : 0; return [vx * max(0, 1 - k) - g.sx * G * STEP, vz * max(0, 1 - k) - g.sz * G * STEP]; }

// A putt. o: { speed: metres a second, aim, start: degrees to the right of the aim, x, z, hole: [x, z], ground, help: how much wider the hole catches, given: how near counts as in }
function putt(o) {
  const ground = o.ground || (() => ({ y: 0, sx: 0, sz: 0, kind: 'green' })), a = ((o.aim || 0) + (o.start || 0)) * D, hole = o.hole, wide = HOLE + (o.help || 0); const DT = o.step || STEP; let x = o.x || 0, z = o.z || 0, vx = sin(a) * o.speed, vz = -cos(a) * o.speed, t = 0, n = 0, holed = false, near = 1e9; const x0 = x, z0 = z, path = [[x, ground(x, z).y, z]], hits = [];
  while (t < 30) {
    t += DT; n++; const g = ground(x, z), r = roll(vx, vz, g, LAND[g.kind] || LAND.green, DT); if (!r) break; [vx, vz] = r; x += vx * DT; z += vz * DT;
    if (hole) { const dx = hole[0] - x, dz = hole[1] - z, d = hypot(dx, dz), v = hypot(vx, vz); near = min(near, d); if (d < wide && v < 1.65 + (o.help || 0) * 9 - d * 6) { holed = true; hits.push([t, v, 'hole']); path.push([hole[0], ground(...hole).y - .08, hole[1]]); x = hole[0]; z = hole[1]; break; } }
    if (n % 4 === 0) path.push([x, ground(x, z).y, z]);
  }
  const left = hole ? hypot(hole[0] - x, hole[1] - z) : 0; if (!holed) path.push([x, ground(x, z).y, z]); return { path, hits, holed, given: !holed && !!hole && left < (o.given || 0), left, near, x, z, total: hypot(x - x0, z - z0), time: t };
}
// How fast a putt must start to roll so far on a level green.
const pace = d => sqrt(2 * LAND.green.drag * G * d);
// How a putt is caught: for people who play the easy way, and for real.
const EASY = { help: .07, given: .6 }, REAL = { help: .012, given: .45 };
root.GOLF = { EASY, REAL, CLUBS, LAND, HOLE, fly, putt, pace };
})(globalThis);
