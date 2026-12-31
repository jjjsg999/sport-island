// stage.js: what a round of golf looks like: the course, the player, the cameras, the little map and the shots shown again. The watching page and the real game both draw with this.
(function (root) {
'use strict';
const T = THREE, { sin, cos, PI, abs, min, max, hypot, exp, atan2, round } = Math, D = PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { lerp, clamp, smooth } = LANDMATHS;
// o: { gl, cam, S: the round, map: a canvas, keep: leave the courses standing when moving on }
// S, kept by whoever runs the round: hole: 0 to 2. stage: tour, ready, swing, flight, lie or done. t: seconds in that stage. now: seconds in all. spot: [x, y, z] of the ball before the shot. plan: { club, aim, putt, power or speed, sees }. shot: where the ball goes, from flight.js. near: slow pictures from close by.
root.golfStage = function (o) {
const { gl, cam, S } = o; let c, h, man, eye = V(0, 5, 10), aimAt = V(), eyeTo = V(), lookTo = V(), fov = 40; const ended = () => S.stage === 'done' || S.stage === 'over' || S.stage === 'card', toHole = (x, z) => hypot(h.cup[0] - x, h.cup[1] - z), onGreen = (x, z) => h.ground(x, z).kind === 'green'; /* the flag is out for every shot from the green */
/* ---- the club's trail ---- */
// A pale ribbon behind the head of the club while it is quick.
const ARC = 26, arcP = new Float32Array(ARC * 6), arcC = new Float32Array(ARC * 8), arcG = new T.BufferGeometry(); arcG.setAttribute('position', new T.BufferAttribute(arcP, 3)); arcG.setAttribute('color', new T.BufferAttribute(arcC, 4)); { const ix = []; for (let i = 0; i < ARC - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } arcG.setIndex(ix); } const arc = new T.Mesh(arcG, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); arc.frustumCulled = false; let swept = [];
const sweep = () => { if (man.fast > .12) { const a = man.head(V()), b = man.g.localToWorld(V(0, .95, -.2)); swept.unshift([a, b.lerp(a, .72)]); } else if (swept.length) swept.length = max(0, swept.length - 2); swept.length = min(swept.length, ARC); arc.visible = swept.length > 2; if (!arc.visible) return; for (let i = 0; i < ARC; i++) { const [a, b] = swept[min(i, swept.length - 1)], k = (1 - i / swept.length) * .55; arcP.set([...a, ...b], i * 6); arcC.set([1, 1, 1, max(0, k), 1, 1, 1, 0], i * 8); } arcG.attributes.position.needsUpdate = arcG.attributes.color.needsUpdate = true; };

/* ---- the map ---- */
let mapBase = null; const mapC = o.map;
function drawMap() { const [x0, x1, z0, z1] = h.box, xs = [...h.way.map(p => p[0]), h.cup[0]], pad = h.par === 3 ? 34 : 40, a = max(x0, min(...xs) - pad), b = min(x1, max(...xs) + pad), t = max(z0, h.cup[1] - 34), e = min(z1, 18), k = 460 / (e - t), w = mapC.width = round((b - a) * k), H = mapC.height = 460, g = mapC.getContext('2d'), im = g.createImageData(w, H), col = { water: [74, 160, 205], sand: [244, 226, 172], green: [186, 240, 128], fairway: [134, 204, 80], rough: [84, 142, 58], rock: [176, 160, 140] }; for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const X = a + x / k, Z = t + y / k, q = h.ground(X, Z), s = clamp(1 - q.sx * .35 + q.sz * .2, .7, 1.25), i = (y * w + x) * 4, v = col[q.kind]; for (let n = 0; n < 3; n++) im.data[i + n] = v[n] * (q.kind === 'water' ? 1 : s); im.data[i + 3] = 255; } g.putImageData(im, 0, 0); g.fillStyle = 'rgba(38,84,34,.5)'; for (const q of h.trees) { g.beginPath(); g.arc((q.x - a) * k, (q.z - t) * k, q.r * k, 0, 7); g.fill(); } mapBase = { im: g.getImageData(0, 0, w, H), a, t, k }; }
function markMap(x, z, aim) { const g = mapC.getContext('2d'), { im, a, t, k } = mapBase, P = (X, Z) => [(X - a) * k, (Z - t) * k]; g.putImageData(im, 0, 0); if (aim) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([11, 9]); g.beginPath(); g.moveTo(...P(x, z)); g.lineTo(...P(...aim)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(...P(...aim), 11, 0, 7); g.stroke(); } const [fx, fz] = P(...h.cup); if (onGreen(x, z)) { g.fillStyle = '#16240f'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(fx, fz, 6, 0, 7); g.fill(); g.stroke(); } else { g.fillStyle = '#fff'; g.fillRect(fx - 1.5, fz - 30, 4, 32); g.fillStyle = '#e8412f'; g.beginPath(); g.moveTo(fx + 2, fz - 31); g.lineTo(fx + 25, fz - 22); g.lineTo(fx + 2, fz - 13); g.fill(); } g.fillStyle = '#fff'; g.strokeStyle = '#14361f'; g.lineWidth = 4; g.beginPath(); g.arc(...P(x, z), 9.5, 0, 7); g.fill(); g.stroke(); }

/* ---- water ---- */
// Drops and a ring where a ball falls in. Worked out from how long ago it was, so that a replay shows the same splash.
const wetG = new T.Group(), DROPS = 34; { const g = new T.SphereGeometry(1, 8, 6), m = new T.MeshBasicMaterial({ color: 0xf2fffd, transparent: true, opacity: .92 }); for (let i = 0; i < DROPS; i++) wetG.add(new T.Mesh(g, m)); for (let i = 0; i < 2; i++) { const o = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: T.DoubleSide })); o.rotation.x = -PI / 2; o.renderOrder = 4; wetG.add(o); } }
function splash(r, t) { const on = r && r.wet && t > 0 && t < 1.6; wetG.visible = !!on; if (!on) return; wetG.position.set(...r.path.at(-1)); wetG.children.forEach((o, i) => { if (i < DROPS) { const a = i * 2.4, k = .5 + (i * 37 % 17) / 17, v = 1.4 + k * 2.6, u = t, y = (2.6 + k * 3.4) * u - 6 * u * u; o.visible = y > -.1; o.position.set(cos(a) * v * u * .55, y, sin(a) * v * u * .55); o.scale.setScalar((.045 + .06 * (1 - k)) * max(.1, 1 - u * .5)); } else { const u = clamp((t - (i - DROPS) * .22) / 1.2, 0, 1); o.visible = u > 0; o.scale.setScalar(.3 + 3.2 * u); o.position.y = .05; o.material.opacity = .85 * (1 - u); } }); }


/* ---- marks on the grass ---- */
// The other players' balls, and a dotted line that shows where a putt is aimed. It is straight: the slope is for the player to judge.
const others = new T.Group(); for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ roughness: .4 })); q.visible = false; others.add(q); } let list = [];
const DOTS = 40, dots = new T.InstancedMesh(new T.CircleGeometry(1, 14), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthWrite: false, toneMapped: false, fog: false }), DOTS), dm = new T.Matrix4(), dq = new T.Quaternion(), da = V(), db = V(), dz = V(0, 0, 1); dots.frustumCulled = false; dots.renderOrder = 5; dots.visible = false;
function marks() {
  others.children.forEach((q, i) => { const p = list[i]; q.visible = !!p && !S.re && !/tour|card|over/.test(S.stage); if (!q.visible) return; const y = h.ground(p.x, p.z).y, d = eye.distanceTo(da.set(p.x, y, p.z)), r = max(.024, d * .0036); q.position.set(p.x, y + r, p.z); q.scale.setScalar(r); q.material.color.set(p.color); });
  dots.visible = !!(S.plan && S.plan.putt && S.plan.line && S.stage === 'ready' && !S.re); if (!dots.visible) return; const [x, , z] = S.spot, a = S.plan.aim * D, gap = .24, long = min(S.plan.line, gap * DOTS); for (let i = 0; i < DOTS; i++) { const s = .3 + i * gap, X = x + sin(a) * s, Z = z - cos(a) * s, g = h.ground(X, Z), r = s > long ? 0 : .02 + .0035 * s; dq.setFromUnitVectors(dz, db.set(-g.sx, 1, -g.sz).normalize()); dm.compose(da.set(X, g.y + .022, Z), dq, db.set(r, r, r)); dots.setMatrixAt(i, dm); } dots.instanceMatrix.needsUpdate = true;
}
/* ---- which hole, and who plays ---- */
const things = () => [man && man.g, arc, wetG, others, dots].filter(Boolean);
function use(i, quiet) { const was = c; if (c && S.hole === i) return; if (c) { c.scene.remove(...things()); c.slope(false); c.aim(0, 0, false, cam); c.trail(null); c.hide(); if (!o.keep) COURSE.free(S.hole); } S.hole = i; c = COURSE.at(i); h = c.hole; c.scene.add(...things()); if (o.map && !quiet) drawMap(); if (was !== c) wetG.visible = false; }
function wear(m) { if (man && c) c.scene.remove(man.g); man = m; if (c && man) c.scene.add(man.g); swept = []; }
// Ready to swing, with the ball at the club.
function stance() { man.address(S.plan.club); man.place(...S.spot, S.plan.aim); swept = []; }

/* ---- a shot again ---- */
// A shot again: the swing, slowly, from the front. Then the last part of the ball's way, seen from beyond the hole, or from beyond the place where it fell into the water.
// last: { spot, m, r, man, hole }. after: what to do when it is over.
function again(last, after) {
  const { spot, m, r } = last; let before = null, home = 0;
  const hit = m.putt ? 1.12 : 1.29, A = REPLAY.warp(m.putt ? [[.72, .8], [hit, .55], [hit + .2, .8]] : [[.9, .6], [1.16, .3], [hit + .06, .22], [1.5, .55], [1.72, .9]], m.putt ? .8 : 1.2, m.putt ? 1 : 1.6), end = r.time, land = m.putt ? end : Math.min(end, (r.hits.find(q => q[2] !== 'leaf') || [end])[0]);
  const B = REPLAY.warp(m.putt ? [[max(0, end - 2.6), 1.3], [max(.05, end - .7), .8], [end + .15, r.holed ? .35 : .8]] : r.wet ? [[max(0, end - .9), .8], [end, .4], [end + .9, .55]] : (() => { const a = max(0, land - .8), p = [[a, .85], [max(a + .05, land - .1), .45], [land + .3, .45]]; if (end > land + .9) p.push([land + .9, 1.1], ...(end > land + 2 ? [[end - .6, 2.2]] : []), [end + .1, r.holed ? .5 : 1]); else p.push([land + .5, .7]); return p; })(), 2.1, 3.4);
  const C = r.wet || !r.holed && toHole(r.x, r.z) > 11 ? [r.x, r.z] : h.cup, long = max(.5, hypot(C[0] - spot[0], C[1] - spot[2])), d = [(C[0] - spot[0]) / long, (C[1] - spot[2]) / long], back = m.putt ? 2.5 : 8.5, off = (m.putt ? .8 : 2.8) * man.side, E = V(C[0] + d[0] * back - d[1] * off, 0, C[1] + d[1] * back + d[0] * off), cy = h.ground(...C).y; E.y = max(h.ground(E.x, E.z).y + (m.putt ? .65 : 1.7), cy + (m.putt ? .5 : 1.5)); let was = 0, two = false;
  return { len: A.len + B.len,
    begin() { before = man; home = S.hole; if (last.hole != null && last.hole !== home) use(last.hole, true); if (last.man && last.man !== man) wear(last.man); S.re = { r, m, t: 0, near: true }; man.address(m.club); man.place(...spot, m.aim); man.swing(m.putt ? clamp(m.speed / 6, 0, 1) : m.power * (m.club === 'wedge' ? .9 : 1), null, m.putt); man.step(A.from, S.now); swept = []; was = A.from; two = false; c.slope(false); cut(); },
    draw(u, dt) {
      const P = tall(), a = m.aim * D, dx = sin(a), dz = -cos(a), rx = cos(a), rz = sin(a), [x, y, z] = spot;
      if (u < A.len) { const t = A.at(u); man.step(max(0, t - was), S.now); was = t; sweep(); S.re.t = t - hit; const k = P ? 1.3 : 1, f = 4 * k, e = (m.putt ? 1.4 : 2.1) * k, s = man.side; eyeTo.set(x + rx * f * s + dx * e, y + 1.05, z + rz * f * s + dz * e); eyeTo.y = max(eyeTo.y, h.ground(eyeTo.x, eyeTo.z).y + .6); lookTo.set(x - rx * .35 * s + dx * .25, y + .98, z - rz * .35 * s + dz * .25); fov = P ? 44 : 32; }
      else { const t = B.at(u - A.len); if (!two) { two = true; S.re.near = false; was = t; cut(); } man.step(max(0, t - was), S.now); was = t; swept.length = 0; sweep(); S.re.t = t; const p = r.path[clamp(t * 60, 0, r.path.length - 1) | 0]; eyeTo.copy(E); const k = m.putt ? .55 : .2; lookTo.set(lerp(p[0], C[0], k), lerp(p[1], cy + (m.putt ? .05 : .4), k), lerp(p[2], C[1], k)); fov = P ? (m.putt ? 50 : 56) : m.putt ? 34 : 42; }
      const soft = two && !m.putt ? 7 : 9; if (jump) { eye.copy(eyeTo); aimAt.copy(lookTo); cam.fov = fov; jump = false; } else { const k = 1 - exp(-dt * soft); eye.lerp(eyeTo, k); aimAt.lerp(lookTo, k); cam.fov = lerp(cam.fov, fov, k); }
    },
    end() { S.re = null; if (S.hole !== home) use(home, true); if (before !== man) wear(before); cut(); if (after) after(); if (S.stage === 'ready') { stance(); c.slope(!!S.plan.putt); } }
  };
}

/* ---- the cameras ---- */
let jump = false; const cut = () => { jump = true; }, tall = () => cam.aspect < 1;
function view() {
  const [x, y, z] = S.spot || [0, 0, 0], a = (S.plan ? S.plan.aim : 0) * D, dx = sin(a), dz = -cos(a), rx = cos(a), rz = sin(a), P = tall(); let soft = 5; fov = P ? 52 : 38;
  if (S.stage === 'tour') { // from behind the green back to the tee
    const n = h.way.length - 1, k = smooth(0, 1, S.t / 6.4), i = (1 - k) * n, p = h.way[Math.floor(i)], q = h.way[min(n, Math.floor(i) + 1)], f = i % 1, X = lerp(p[0], q[0], f), Z = lerp(p[1], q[1], f), g = h.ground(X, Z).y, up = lerp(13, 5.4, k) + 17 * sin(k * PI), G = h.ground(...h.cup).y, back = lerp(-24, 11, smooth(.1, 1, k)), side = lerp(22, 1.2, smooth(0, .9, k)); eyeTo.set(X + side, max(g, G * .5) + up, Z + back); const e = h.ground(eyeTo.x, eyeTo.z).y + 2.4; eyeTo.y = max(eyeTo.y, e); lookTo.set(h.cup[0], G + 1, h.cup[1]); if (k > .6) lookTo.lerp(V(X * .5 + h.way[min(n, 10)][0] * .5, lerp(G, h.ground(...h.way[min(n, 10)]).y, .6), h.way[min(n, 10)][1]), smooth(.6, 1, k) * (h.par === 3 ? 0 : .85)); soft = 60; }
  else if (S.near && (S.stage === 'ready' || S.stage === 'swing' || S.stage === 'flight' && S.t < 1.5)) { // close to the player, from the front and a little to the side of where the ball goes
    const k = P ? 1.25 : 1, f = 4.3 * k, e = 2.3 * k, m = man.side; eyeTo.set(x + rx * f * m + dx * e, y + 1.3, z + rz * f * m + dz * e); eyeTo.y = max(eyeTo.y, h.ground(eyeTo.x, eyeTo.z).y + .7); lookTo.set(x - rx * .4 * m, y + 1.02, z - rz * .4 * m); fov = P ? 44 : 32; if (S.stage === 'ready' && S.t < .02) cut(); }
  else if (S.stage === 'ready' || S.stage === 'swing' || S.stage === 'flight' && S.t < (S.plan.putt ? .25 : .5)) {
    if (S.plan.putt) { const d = toHole(x, z), b = P ? 5.4 : 4.7, e = P ? .15 : .35, m = min(d * .5, 4.5) + .6; eyeTo.set(x - dx * b + rx * e, y + 2.35, z - dz * b + rz * e); lookTo.set(x + dx * m - rx * (P ? .2 : 0), y + (P ? -.35 : .25), z + dz * m - rz * (P ? .2 : 0)); fov = P ? 50 : 38; }
    else { const b = P ? 6.6 : 6, r = P ? .1 : .25, far = 40, t = S.plan.sees.landed, ty = h.ground(t[0], t[1]).y, sl = clamp((ty - y) / max(30, hypot(t[0] - x, t[1] - z)), -.2, .03); eyeTo.set(x - dx * b + rx * r, y + 2.55, z - dz * b + rz * r); eyeTo.y = max(eyeTo.y, h.ground(eyeTo.x, eyeTo.z).y + 1.8); lookTo.set(x + dx * far, y - (P ? 6.4 : 2.4) + sl * far * .7, z + dz * far); }
  } else if (S.stage === 'flight' && !S.plan.putt) {
    const path = S.shot.path, i = min(path.length - 1, S.t * 60) | 0, p = path[i], land = S.shot.hits.length ? S.shot.hits[0][0] : S.shot.time, L = S.shot.landed, long = hypot(L[0] - x, L[1] - z); fov = P ? 50 : 40;
    if (S.t > land - 1.25 && long > 34) { if (!S.cutAt) { S.cutAt = 1; cut(); const vx = (L[0] - x) / long, vz = (L[1] - z) / long, b = 17; S.stand = V(L[0] - vx * b - vz * 5, 0, L[1] - vz * b + vx * 5); S.stand.y = max(h.ground(S.stand.x, S.stand.z).y, h.ground(...L).y) + 5.6; } eyeTo.copy(S.stand).lerp(V(p[0], p[1], p[2]), S.t > land ? .28 * smooth(0, 2.6, S.t - land) : 0); eyeTo.y = max(S.stand.y - 1.4 * smooth(0, 2.6, S.t - land), h.ground(eyeTo.x, eyeTo.z).y + 2.2); lookTo.set(lerp(L[0], p[0], S.t > land ? 1 : .35), lerp(h.ground(...L).y + 1, p[1], S.t > land ? 1 : .42), lerp(L[1], p[2], S.t > land ? 1 : .35)); soft = 4; }
    else { const q = path[max(0, i - 40)], b = lerp(5, 13, smooth(.4, 2, S.t)); eyeTo.set(q[0] - dx * b + rx * .6, max(q[1] + 1.5, h.ground(q[0] - dx * b, q[2] - dz * b).y + 2.1), q[2] - dz * b + rz * .6); lookTo.set(...p); soft = 4.5; }
  } else if (S.stage === 'flight') { const i = min(S.shot.path.length - 1, S.t * 60) | 0, p = S.shot.path[i], hy = h.ground(...h.cup).y; eyeTo.set(lerp(p[0], h.cup[0], .2) - dx * 2.9 + rx * 1.5, hy + 1.35, lerp(p[2], h.cup[1], .2) - dz * 2.9 + rz * 1.5); eyeTo.y = max(eyeTo.y, h.ground(eyeTo.x, eyeTo.z).y + 1.1); lookTo.set(lerp(p[0], h.cup[0], .55), hy, lerp(p[2], h.cup[1], .55)); soft = 1.6; }
  else if (ended()) { const g = man.g.position, f = man.g.rotation.y, q = f + (man.side > 0 ? .5 : -.5) + sin(S.t * .3) * .1; eyeTo.set(g.x - sin(q) * (P ? 5.6 : 4.4), g.y + 1.45, g.z - cos(q) * (P ? 5.6 : 4.4)); eyeTo.y = max(eyeTo.y, h.ground(eyeTo.x, eyeTo.z).y + .8); lookTo.set(g.x, g.y + 1.08, g.z); if (S.stage === 'done' && S.t < .02) cut(); soft = 8; }
  return soft;
}
// The camera moves on, and the player.
function move(dt) { if (man) { man.step(dt, S.now); sweep(); } const soft = view(); if (jump) { eye.copy(eyeTo); aimAt.copy(lookTo); cam.fov = fov; jump = false; } else { const k = 1 - exp(-dt * soft); eye.lerp(eyeTo, k); aimAt.lerp(lookTo, min(1, k * 1.5)); cam.fov = lerp(cam.fov, fov, k); } }
function draw() {
  marks();
  cam.position.copy(eye); cam.lookAt(aimAt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let fx = eye.x, fy = 0, fz = eye.z;
  if (S.re) { const { r, t, near } = S.re, n = r.path.length - 1, i = clamp(t * 60, 0, n) | 0, p = r.path[i], G = man.g.position; r.wet && t >= r.time ? c.hide() : c.ball(...p, cam); c.trail(S.re.m.putt ? null : r.path, i, cam); c.aim(0, 0, false, cam); splash(r, near ? 0 : t - r.time); c.flag.visible = !onGreen(r.path[0][0], r.path[0][2]); c.cup(cam, !c.flag.visible); const f = near ? G : { x: p[0], y: p[1], z: p[2] }; c.part(eye, near ? G : { x: h.cup[0], y: h.ground(...h.cup).y + .6, z: h.cup[1] }); c.step(S.now, f.x, f.y, f.z, cam); gl.render(c.scene, cam); return; }
  splash(S.shot, S.stage === 'flight' ? S.t - S.shot.time : 0); const r = S.shot || (S.plan && /ready|swing/.test(S.stage) ? { path: [S.spot] } : null), fly = S.stage === 'flight' || S.stage === 'lie' || ended();
  if (r && S.stage !== 'tour') { const i = fly ? min(r.path.length - 1, (S.stage === 'flight' ? S.t : 1e4) * 60) | 0 : 0, p = r.path[i]; if (S.stage === 'flight' && r.wet && i >= r.path.length - 1 || ended()) c.hide(); else c.ball(p[0], fly ? p[1] : S.spot[1], p[2], cam); [fx, fy, fz] = S.stage === 'flight' && S.t > .5 ? p : S.spot; c.trail(fly && !S.plan.putt && !ended() ? r.path : null, i, cam); c.aim(...(S.plan.sees ? S.plan.sees.landed : [0, 0]), S.stage === 'ready' && !S.plan.putt, cam); if (ended()) [fx, fy, fz] = man.g.position; }
  c.flag.visible = !ended() && !(S.spot && S.stage !== 'tour' && onGreen(S.spot[0], S.spot[2])); c.cup(cam, !c.flag.visible && !ended()); c.part(eye, S.stage === 'tour' ? eye : ended() ? man.g.position : { x: fx, y: fy + .6, z: fz }); c.step(S.now, fx, fy, fz, cam); gl.render(c.scene, cam);
}

const drop = m => { m.g.parent && m.g.parent.remove(m.g); m.free(); };
return { use, wear, drop, stance, cut, tall, move, draw, sweep, again, markMap, toHole, eye, aimAt, get c() { return c; }, get h() { return h; }, get man() { return man; }, get arc() { return arc; }, set others(l) { list = l; }, clear() { if (c) c.scene.remove(...things()); c = h = null; man = null; }, balls: others };
};
})(globalThis);
