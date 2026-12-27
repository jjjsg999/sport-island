// pins.js: the lane, the ball and ten pins. No page and no pictures, so thousands of throws can be tested on their own.
// Real measurements, in metres and seconds. x is to the right, y is up, and the pins stand towards minus z. The foul line is z = 0 and the lane's surface is y = 0.
(function (root) {
'use strict';
const { abs, min, max, hypot, sqrt, sign, cos, sin, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const HALF = .527, GUT = .235, HEAD = 18.29, GAP = .3048, ROW = GAP * sqrt(3) / 2, RB = .108, G = 9.81, IN = .0254;
// Where the ten pins stand, numbered the usual way: 1 in front, then left to right row by row.
const SPOTS = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOTS.push({ x: (i - r / 2) * GAP, z: -(HEAD + r * ROW) });
// Half a pin's outline: height and width, in inches, from the rule book.
const OUTLINE = [[0, 2.03], [.75, 2.83], [2.25, 3.91], [3.375, 4.51], [4.5, 4.77], [5.875, 4.56], [7.25, 3.7], [8.625, 2.47], [9.375, 1.97], [10, 1.8], [10.875, 1.87], [11.75, 2.09], [12.625, 2.41], [13.5, 2.55], [14.3, 2.1], [14.8, 1.2], [15, 0]].map(([y, d]) => [y * IN, d * IN / 2]);
const PIN = { mass: 1.55, middle: 5.75 * IN, tall: 15 * IN }, BALL = { mass: 6 };
// The front of the lane is oiled, so the ball slides and keeps its line. The second half is dry, so the spin bites and the ball curves.
const grip = d => lerp(.036, .25, clamp((d - 8.6) / 3.4, 0, 1)), SPIN = 38, HZ = 240, KEEP = 4; // KEEP: every fourth step is kept, for 60 pictures a second

let R3 = null;
const load = async rapier => { await rapier.init(); R3 = rapier; };

// The ball's way down the lane. o: { x, speed, angle, spin, rails }. x: where it is set down. angle: radians to the right. spin: -1 curves left, 1 curves right. A slow ball has longer to curve, so it is given less, and a full curve crosses about half the lane at any speed.
function lane(o) {
  const p = { x: clamp(o.x, -HALF + .06, HALF - .06), y: RB, z: -.1 }, v = { x: sin(o.angle || 0) * o.speed, z: -cos(o.angle || 0) * o.speed }, w = { x: -o.speed / RB * .35, y: 0, z: -(o.spin || 0) * SPIN * min(1.7, (o.speed / 9.2) ** 2) }, path = [], dt = 1 / HZ, end = -(HEAD - RB - .16); let t = 0, n = 0, gutter = 0, bumps = [];
  while (p.z > (gutter ? -(HEAD + 1.9) : end) && t < 9) {
    if (n++ % KEEP === 0) path.push([p.x, p.y, p.z, w.x, w.y, w.z]);
    if (!gutter) {
      const ux = v.x + w.z * RB, uz = v.z - w.x * RB, u = hypot(ux, uz); if (u > .03) { const a = grip(-p.z) * G, ax = -a * ux / u, az = -a * uz / u, k = 2.5 / RB; v.x += ax * dt; v.z += az * dt; w.x -= k * az * dt; w.z += k * ax * dt; }
      if (abs(p.x) > HALF - (o.rails ? RB : 0)) { const s = sign(p.x); if (o.rails) { if (v.x * s > 0) { v.x *= -.62; w.z *= .5; bumps.push(t); } p.x = s * (HALF - RB); } else { gutter = s; w.z = 0; } }
    } else { const c = gutter * (HALF + GUT / 2); v.x = lerp(v.x, (c - p.x) * 9, min(1, dt * 14)); p.y = max(RB - .085, p.y - dt * 1.1); v.z *= 1 - dt * .12; w.x = v.z / RB; }
    p.x += v.x * dt; p.z += v.z * dt; t += dt;
  }
  return { path, p, v, w, t, gutter, bumps };
}

// A curved ball: it sets off where the arm sent it, and bends to the side the wrist turned to. o: { x, speed, angle, spin, to, rails }. to: where the pins are that it is meant for, across the lane.
// Two small kindnesses. A turned wrist always bends the ball by at least HELP of what it asked for, and enough to see, but no more than is useful: within that, it bends just enough to reach the pins. And an arm that swings out for a hook does not send the ball off the lane before it can bend.
const ROOM = HALF - .06, HELP = .26;
function curve(o) {
  if (abs(o.spin || 0) < .03) return { ...o, spin: 0 }; const out = -sign(o.spin), want = (o.to || 0) + out * .055, way = (angle, spin) => lane({ ...o, angle, spin, rails: false }); let angle = o.angle || 0, spin = o.spin;
  for (let n = 0; n < 12 && angle * out > 0 && way(angle, o.spin).path.some(p => p[0] * out > ROOM); n++) angle *= .85;
  const low = Math.max(HELP, min(1, .22 / abs(o.spin))); let best = 9; for (let k = 0; k <= 11; k++) { const s = o.spin * (1 - (1 - low) * k / 11), w = way(angle, s), e = abs(w.p.x + w.gutter * .3 - want); if (e < best - .004) { best = e; spin = s; } }
  return { ...o, angle, spin };
}

// Where to send a curved ball: the pin that stands nearest to the bowler, and of several the one nearest to the middle.
const facing = pins => { if (!pins || !pins.length || pins.length === 10) return 0; const z = max(...pins.map(p => p.z)); return pins.filter(p => p.z > z - .05).reduce((a, p) => abs(p.x) < abs(a) ? p.x : a, 9); };

// One pin's shape for the physics: two solid pieces, body and head, that meet at the neck.
let shapes = null;
function pinShapes() {
  if (shapes) return shapes; const ring = (y, r, n) => Array.from({ length: n }, (_, i) => [cos(i / n * 2 * PI) * r, y - PIN.middle, sin(i / n * 2 * PI) * r]).flat(), at = i => OUTLINE[i];
  return shapes = [new Float32Array([0, 1, 2, 3, 4, 5, 6, 8].flatMap(i => ring(...at(i), 12))), new Float32Array([[at(8)[0], at(8)[1]], at(10), at(12), at(13), at(14), at(15)].flatMap(([y, r]) => ring(y, r, 10)))];
}

// Rolls one ball. pins: what stands now, as [{ i, x, z }], or nothing for a fresh ten.
// Returns { t, path, frames, ball, from, down, left, gutter, hits, bumps }. hits: every knock, as [seconds, how hard, against what, which pin, where across the lane]. frames holds 7 numbers a pin (place and turn) for every picture from 'from' seconds on.
function roll(o, pins = SPOTS.map((s, i) => ({ i, ...s }))) {
  const way = lane(o), from = way.path.length, W = new R3.World({ x: 0, y: -G, z: 0 }); W.timestep = 1 / HZ; W.numSolverIterations = 6;
  const wall = (x, y, z, hx, hy, hz, e, f) => W.createCollider(R3.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRestitution(e).setFriction(f));
  const deck = HEAD + 3 * ROW + .27; wall(0, -.1, -(HEAD + deck - 1.4) / 2, HALF, .1, (deck - HEAD + 1.4) / 2, .3, .28); // the deck the pins stand on
  for (const s of [-1, 1]) { wall(s * (HALF + GUT / 2), -.185, -HEAD - .4, GUT / 2, .1, 1.6, .2, .3); wall(s * (HALF + GUT + .05), .3, -HEAD - .55, .05, .7, 1.75, .5, .3); } // the gutters, and the side walls that send pins back across
  wall(0, -.36, -(deck + .62), HALF + GUT + .1, .1, .62, .1, .6); wall(0, .4, -(deck + 1.18), HALF + GUT + .1, .9, .06, .12, .6); // the pit, and the curtain at the back
  const body = pins.map(q => { const b = W.createRigidBody(R3.RigidBodyDesc.dynamic().setTranslation(q.x, PIN.middle, q.z).setAngularDamping(.25).setCcdEnabled(true).setAdditionalMassProperties(PIN.mass, { x: 0, y: 0, z: 0 }, { x: .0148, y: .0019, z: .0148 }, { x: 0, y: 0, z: 0, w: 1 })); for (const s of pinShapes()) W.createCollider(R3.ColliderDesc.convexHull(s).setDensity(0).setRestitution(.5).setFriction(.3), b); return b; });
  const B = W.createRigidBody(R3.RigidBodyDesc.dynamic().setTranslation(way.p.x, way.gutter ? way.p.y : RB + .001, way.p.z).setLinvel(way.v.x, 0, way.v.z).setAngvel(way.w).setCcdEnabled(true)); W.createCollider(R3.ColliderDesc.ball(RB).setMass(BALL.mass).setRestitution(.22).setFriction(.14), B);
  const frames = [], ball = [], hits = [], was = body.map(() => 0); let quiet = 0, steps = 0;
  if (!way.gutter) for (; steps < HZ * 5.2; steps++) {
    if (steps % KEEP === 0) {
      const f = new Float32Array(body.length * 7), b = B.translation(), c = B.rotation(); let moving = 0; ball.push([b.x, b.y, b.z, c.x, c.y, c.z, c.w]);
      body.forEach((q, i) => { const a = q.translation(), r = q.rotation(), v = q.linvel(), s = hypot(v.x, v.y, v.z); f.set([a.x, a.y, a.z, r.x, r.y, r.z, r.w], i * 7); const dv = abs(s - was[i]); if (dv > .32) hits.push([steps / HZ, dv, hypot(a.x - b.x, a.z - b.z) < RB + .085 && b.y > 0 ? 'ball' : a.y < -.08 ? 'pit' : abs(a.x) > HALF + GUT - .12 || a.z < -(deck + .98) ? 'wall' : 'pin', pins[i].i, a.x]); was[i] = s; const w = q.angvel(); if (a.y > -.2 && s + hypot(w.x, w.y, w.z) * .1 > .06) moving++; });
      frames.push(f); quiet = moving || steps < HZ * .8 ? 0 : quiet + 1; if (quiet > 16) break;
    }
    W.step();
  }
  const down = [], left = []; body.forEach((q, i) => { const a = q.translation(), r = q.rotation(), up = 1 - 2 * (r.x * r.x + r.z * r.z); up > .9 && a.y > PIN.middle - .03 && !way.gutter || way.gutter ? left.push({ i: pins[i].i, x: way.gutter ? pins[i].x : a.x, z: way.gutter ? pins[i].z : a.z }) : down.push(pins[i].i); });
  W.free(); return { t: way.t, path: way.path, from: from / 60, frames, ball, down, left, gutter: way.gutter, hits, bumps: way.bumps, spots: pins, entry: Math.atan2(way.v.x, -way.v.z) * 180 / PI, at: way.p.x, speed: hypot(way.v.x, way.v.z) };
}

// Ten-pin scoring. balls: pins down for every ball so far. Returns { frames: [{ balls, total }], frame, ball, over }: frame and ball are whose turn is next, from 0.
function score(balls, N = 10) {
  const frames = []; let i = 0, sum = 0, open = false;
  for (let f = 0; f < N; f++) {
    const a = balls[i], b = balls[i + 1], c = balls[i + 2], last = f === N - 1, q = { balls: [], total: null }; frames.push(q); if (a == null) { i++; open = true; continue; }
    if (last) { const n = a === 10 || a + (b ?? 0) === 10 && b != null ? 3 : 2; q.balls = [a, b, c].slice(0, n).filter(x => x != null); if (q.balls.length === n && !open) { sum += q.balls.reduce((x, y) => x + y, 0); q.total = sum; } q.done = q.balls.length === n; }
    else if (a === 10) { q.balls = [10]; q.done = true; if (b != null && c != null && !open) { sum += 10 + b + c; q.total = sum; } else open = true; i++; }
    else { q.balls = b == null ? [a] : [a, b]; q.done = b != null; if (b != null && (a + b < 10 || c != null) && !open) { sum += a + b + (a + b === 10 ? c : 0); q.total = sum; } else open = true; i += 2; }
  }
  const at = frames.findIndex(q => !q.done); return { frames, frame: at < 0 ? N : at, ball: at < 0 ? 0 : frames[at].balls.length, over: at < 0, total: frames.reduce((a, q) => q.total ?? a, 0) };
}
root.BOWL = { HALF, GUT, HEAD, GAP, ROW, RB, SPOTS, OUTLINE, PIN, load, lane, curve, facing, roll, score, get ready() { return !!R3; } };
})(globalThis);
