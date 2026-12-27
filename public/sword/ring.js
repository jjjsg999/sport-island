// ring.js: draws a duel through the player's own eyes: one picture, or two side by side when people fight each other. A fall is shown to everybody in one picture from outside, since whoever falls would see nothing of it.
(function (root) {
'use strict';
const T = THREE, { min, max, abs, sin, cos, tan, atan, PI, exp, random: Q } = Math, lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, rd = SHOW.rd, sc = WORLD.sc;
const cams = [0, 1].map(() => ({ c: new T.PerspectiveCamera(40, 1, .1, 1100), eye: V(0, 2, 5), at: V(0, 1, 0), fov: 40, shake: 0, shot: '' })); let M = null, looks = [], who = [], views = 1, spin = 0; const drops = [...Array(46)].map(() => { const o = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xe9fffb, toneMapped: false })); o.visible = false; sc.add(o); return { o, v: V(), t: 9 }; });
const rings = [0, 1].map(i => { const o = new T.Mesh(new T.RingGeometry(.82, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); o.rotation.x = -PI / 2; o.visible = false; sc.add(o); return { o, t: 9, w: i * .16 }; });
const splash = (x, y, z, wet) => { if (wet) for (const r of rings) { r.t = -r.w; r.o.position.set(x, y + .04, z); } for (const d of drops) { d.t = Q() * .08; d.wet = wet; const a = Q() * 7, r = 1 + Q() * 1.8; d.o.position.set(x + cos(a) * .2, y + .1, z + sin(a) * .2); d.v.set(cos(a) * r, wet ? 3 + Q() * 4.6 : .4 + Q() * 1.2, sin(a) * r); d.o.material.color.set(wet ? 0xe9fffb : 0xe9dcc4); d.r = wet ? .04 + Q() * .12 : .05 + Q() * .09; } };
const free = () => { for (const w of who) if (w) w.free(); who = []; }, mine = k => views > 1 ? M.f[k] : M.f.find(f => f.p.was) || M.f[0];
const FACE = 1.55; // seconds after a fall when the picture goes from whoever fell to the winner
root.DUELSTAGE = {
  FACE,
  // people: what each player looks like and their colour, in the match's order. The fighters are made afresh for every round.
  set(m, people) { M = m; looks = people; free(); for (const d of drops) d.o.visible = false; }, clear() { free(); M = null; for (const d of [...drops, ...rings]) d.o.visible = false; }, get views() { return this.lost ? 1 : views; }, mine,
  pair() { views = M.f.every(f => f.p.was) ? 2 : 1; for (const c of cams) c.shot = ''; },
  tell(k, d) {
    if (k === 'intro') { free(); who = M.f.map(f => { const w = fighterFor(looks[f.i]); w.f = f; return w; }); this.pair(); } const of = f => who.find(w => w.f === f), at = (f, g) => V().copy(of(g).chest).lerp(of(f).chest, .28).setY(1.18);
    if (k === 'tell') of(d.f).glint(); if (k === 'hit') { const p = at(d.f, d.g); ARENA.pop(p, .62); ARENA.spark(p, looks[d.f.i].blade, 16); jolt(.35 + d.power * .45); } if (k === 'block' || k === 'clash') { const p = V().copy(of(d.f).tip).lerp(of(d.g).tip, .5), m = V((d.f.x + d.g.x) / 2, p.y, (d.f.z + d.g.z) / 2); p.lerp(m, .6); p.y = Math.min(1.7, Math.max(.9, p.y)); ARENA.spark(p, looks[d.g.i].blade, 22, 1.15); jolt(.3); } if (k === 'fall') this.lost = d.lost; if (k === 'intro') this.lost = null; },
  // f: { menu, shift, paused, guide(player): should the line that stops a slash be shown }
  draw(t, dt, f) {
    ARENA.step(t, dt); for (const w of who) { const g = M.other(w.f), won = M.state === 'fall' && this.lost !== w.f ? M.t : 0, fall = M.state === 'fall' && this.lost === w.f ? M.t + .001 : 0, help = w.f.p.human && !g.p.human && g.ai.do === 'tell' && M.state === 'fight' && f.guide && f.guide(w.f) ? ((DUEL.mirror(g.ai.angle) + 90) % 180 + 180) % 180 : null; const was = w.landed; w.step(f.paused ? 0 : dt, t, w.f, { win: M.over && !fall && M.winner === w.f.i ? 1 : won, fall: M.over && this.lost === w.f ? 9 : fall, help, walk: M.state === 'intro' ? max(0, 1 - M.t / .9) : 0, turn: !fall && (M.over || M.state === 'fall' && M.t >= FACE) }); if (w.landed && !was) { const [y, wet] = ARENA.below; splash(w.R.position.x, y, w.R.position.z, wet); f.land && f.land(wet); jolt(.5); } }
    for (const d of drops) { d.t += dt; d.o.visible = d.t > 0 && d.t < (d.wet ? 1.2 : .6); if (d.o.visible) { d.v.y -= (d.wet ? 9 : 2) * dt; d.o.position.addScaledVector(d.v, dt); d.o.scale.setScalar(d.r * (1 - d.t / 1.25)); } }
    for (const r of rings) { r.t += dt; const u = r.t / 1.1; r.o.visible = u > 0 && u < 1; if (r.o.visible) { r.o.scale.setScalar(.3 + 1.9 * (1 - (1 - u) ** 2)); r.o.material.opacity = .8 * (1 - u); } }
    const W = innerWidth, H = innerHeight, n = f.menu ? 1 : this.views, vw = W / n; rd.autoClear = false; rd.setScissorTest(n > 1); rd.toneMappingExposure = (root.EXPOSURE || 1) * .86; rd.shadowMap.needsUpdate = true;
    for (let k = 0; k < n; k++) { const c = cams[k]; shoot(c, k, vw / H, dt, f, t); { const eyes = c.shot === 'eyes' ? mine(k) : null; for (const w of who) w.first(w.f === eyes, c.eye, c.yaw); ARENA.half(!!eyes && eyes.side < 0); { const n = Math.hypot(c.at.x - c.eye.x, c.at.z - c.eye.z) || 1; ARENA.ahead((c.at.x - c.eye.x) / n, (c.at.z - c.eye.z) / n); } if (n > 1) rd.shadowMap.needsUpdate = true; } for (const w of who) w.face(c.c); if (f.menu && f.shift) c.c.setViewOffset(W, H, W * f.shift / 2, 0, W, H); else c.c.clearViewOffset(); c.c.updateProjectionMatrix(); if (n > 1) { rd.setViewport(k * vw, 0, vw, H); rd.setScissor(k * vw, 0, vw, H); } else rd.setViewport(0, 0, W, H); rd.clear(); rd.render(sc, c.c); }
    for (const w of who) w.first(false); ARENA.half(false); // everything back in its place, whoever draws next
  }
};
const jolt = v => { for (const c of cams) c.shake = max(c.shake, v); };
// The camera: the player's own eyes in the fight, from the side when somebody falls, then the winner's face.
// The eyes stand a little behind the fighter, as in the sword check, so that a blade held straight out just reaches the rival.
const BACK = .78, EYES = 1.62;
function shoot(c, k, aspect, dt, f, t) {
  const me = mine(k), g = M.other(me), lost = DUELSTAGE.lost, across = v => 2 * atan(v / aspect) * 180 / PI, up = ARENA.rise * .5, turned = ([x, y, z], a) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)]; let E, A, fov, shot = 'eyes', q = 1 - exp(-dt * 7);
  if (f.menu) { spin += dt; const a = .5 + sin(spin * .13) * .55; E = [sin(a) * 5.4, 2.35 + up, cos(a) * 5.4]; A = [-.2, .95, 0]; fov = max(38, across(.5)); q = 1; }
  else if (lost) { const w = M.other(lost); if (M.t < FACE && !M.over) { shot = 'side'; const [ox, oz] = lost.fell || [0, lost.side], away = oz < 0, a = away ? Math.atan2(-ox, -oz) : Math.atan2(ox, oz); E = turned(away ? [2.7, 2.35 + up, -1.1] : [2.3, 1.75 + up, 6.4], a); A = turned(away ? [0, -.25, -3.25] : [0, .1, 2.6], a); fov = max(46, across(.44)); } else { shot = 'face'; E = [w.x + .95, 1.62, w.z + (M.over ? 3.7 : 2.95)]; A = [w.x, M.over ? .74 : .92, w.z]; fov = max(40, across(.34)); } }
  else {
    const w = who.find(w => w.f === me), into = w && w.push || 0; const b = BACK - into * .55, bob = me.foot && !calm ? sin(min(1, me.foot.t / DUEL.FOOT.takes) * PI) * .035 : 0; E = [me.x - me.hx * b, EYES + up * .35 - (me.guard ? .05 : 0) - into * .1 + bob, me.z - me.hz * b]; A = [g.x + me.hx * .1, 1.06 + up * .15, g.z + me.hz * .1]; fov = aspect > 1.2 ? 50 : 58; // leans in with a slash, sinks a little on guard
    const o = c.sway ||= { roll: 0, dip: 0 }; o.roll = lerp(o.roll, calm ? 0 : me.stun > 0 ? sin(t * 5) * .05 : me.foot ? me.foot.way * -.018 : 0, 1 - exp(-dt * 8)); o.dip = lerp(o.dip, me.flinch > .1 && !calm ? .07 : 0, 1 - exp(-dt * 18));
  }
  if (shot === 'eyes') q = c.shot === shot ? 1 - exp(-dt * 16) : 1; if (c.shot !== shot) { c.shot = shot; q = 1; } c.eye.set(lerp(c.eye.x, E[0], q), lerp(c.eye.y, E[1], q), lerp(c.eye.z, E[2], q)); c.at.set(lerp(c.at.x, A[0], q), lerp(c.at.y, A[1], q), lerp(c.at.z, A[2], q)); c.fov = lerp(c.fov, fov, q); c.shake = max(0, c.shake - dt * 2.4); const j = calm ? 0 : c.shake * .05;
  c.yaw = Math.atan2(c.eye.x - c.at.x, c.eye.z - c.at.z); c.c.fov = c.fov; c.c.aspect = aspect; c.c.position.set(c.eye.x + (Q() - .5) * j, c.eye.y + (Q() - .5) * j, c.eye.z); c.c.lookAt(c.at); if (shot === 'eyes' && c.sway) { c.c.rotateX(c.sway.dip); c.c.rotateZ(c.sway.roll + (Q() - .5) * j * .4); } c.c.updateMatrixWorld();
}
})(globalThis);
