// stage.js: draws a game of bowling: one big picture when people take turns, or one column for each person side by side.
(function (root) {
'use strict';
const T = THREE, { min, max, abs, sin, cos, tan, atan, PI, exp, random: R } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rd = SHOW.rd, sc = WORLD.sc, MID = BOWL.PIN.middle, H = BOWL.HEAD, full = BOWLING.full, q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), ax = V(), tmp = V();
let M = null, who = [], cols = 1, cams = [], menu = false, sway = 0;
const cam = () => ({ c: new T.PerspectiveCamera(36, 1, .1, 900), eye: V(0, 2, 5), at: V(0, .3, -9), fov: 36, snap: true, shot: '', shake: 0 });
// Confetti for a strike.
const bits = [...Array(90)].map(() => { const o = new T.Mesh(new T.PlaneGeometry(.045, .07), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false })); o.visible = false; sc.add(o); return { o, v: V(), s: V(), t: 9 }; }); let bi = 0;
const party = (x, z, color) => { const pal = ['#ffd24a', '#ffffff', color, '#5fd0ff']; for (let i = 0; i < 45; i++) { const b = bits[bi++ % bits.length]; b.o.position.set(x + (R() - .5) * .9, 1.5 + R() * .7, z + (R() - .5) * .5); b.o.material.color.set(pal[i % 4]); b.v.set((R() - .5) * 2.6, 1.6 + R() * 2.2, (R() - .5) * 1.6); b.s.set(R() * 9, R() * 9, R() * 9); b.t = 0; } };

const S = root.BOWLSTAGE = {
  // people: [{ o: what they look like, left, color }], in the order of the match's players.
  set(m, people) { for (const w of who) { sc.remove(w.b.g); w.b.free(); } M = m; cols = m.how === 'lanes' ? m.players.length : 1; ALLEY.lanes(cols); who = people.map((p, i) => { const b = bowlerFor({ ...p.o, left: p.left }); sc.add(b.g); return { ...p, b, k: cols > 1 ? i : 0, rack: 1, turns: null, way: null, last: null, hand: V(), mood: '', ball: V() }; }); cams = Array.from({ length: cols }, cam); if (cols > 1) who.forEach(w => ALLEY.tint(w.k, w.color)); },
  clear() { for (const w of who) { sc.remove(w.b.g); w.b.free(); } who = []; M = null; for (const b of bits) b.o.visible = false; },
  get cols() { return cols; }, who: () => who,
  rails(i, on) { ALLEY.rails(on, who[i].k); },
  // Called for things that happen in the match.
  tell(k, d) { const w = d.p && who[d.p.i]; if (!w) return;
    if (k === 'aim') { w.b.reset(); w.mood = ''; w.turns = w.way = null; if (cols === 1) ALLEY.tint(0, w.color); ALLEY.rails(!!d.p.rails, w.k); if (!d.p.standing) w.rack = 0; const c = cams[w.k]; c.snap = true; c.shot = 'aim'; }
    if (k === 'release') { w.b.release(); w.b.palm(w.hand); w.hand.x -= ALLEY.x(w.k); }
    if (k === 'crash' && d.r && !d.r.gutter) cams[w.k].shake = min(1, .25 + d.r.down.length * .06);
    if (k === 'result') { w.mood = d.kind === 'strike' || d.kind === 'spare' ? 'win' : d.kind === 'gutter' ? 'sad' : ''; if (d.kind === 'strike') w.cheer = .95; } },
  // A throw, kept so that it can be shown again. film: the same as a picture of its own, for the whole TV. again: only in that player's own column, while the others carry on.
  clip(i) { const p = M.players[i]; return { i, way: p.way, r: p.r, rails: !!p.rails }; },
  film(q, sound) {
    const A = BOWLAGAIN(q.way.path, q.r), c = cams[0], w = who[q.i], p = { way: q.way, r: q.r, at: 0 }; let told = false;
    return { len: A.len, begin() { told = false; quiet(w.k); if (cols === 1) ALLEY.tint(0, w.color); ALLEY.rails(q.rails, w.k); }, end() { if (cols === 1) { ALLEY.tint(0, who[M.turn].color); ALLEY.rails(!!M.players[M.turn].rails, 0); } for (const v of cams) v.snap = true; },
      draw(u, dt, o) { const W = innerWidth, Hh = innerHeight, X = ALLEY.x(w.k); p.at = A.at(u); if (!told && p.at >= A.hit) { told = true; sound && sound(A.sound()); } ALLEY.step(o.t, dt); roll(w, p); look(c.c, A.view(u, W / Hh), W / Hh, X); ALLEY.light(-H, w.k); ALLEY.only(w.k); rd.shadowMap.needsUpdate = true; rd.autoClear = false; rd.setScissorTest(false); rd.toneMappingExposure = (root.EXPOSURE || 1) * .92; o.shift ? c.c.setViewOffset(W, Hh, W * o.shift / 2, 0, W, Hh) : c.c.clearViewOffset(); c.c.updateProjectionMatrix(); rd.setViewport(0, 0, W, Hh); rd.clear(); rd.render(sc, c.c); } };
  },
  again(i, q, sound, done) { const A = BOWLAGAIN(q.way.path, q.r); who[i].re = { A, u: 0, p: { way: q.way, r: q.r, at: 0 }, sound, done }; quiet(who[i].k); }, skip(i) { const e = who[i] && who[i].re; if (e && e.u > .35) e.u = e.A.len; }, showing: i => !!(who[i] && who[i].re),
  // f: { menu, shift, guide(p): how solid that player's line is, 0 to 1 }
  draw(t, dt, f) {
    ALLEY.step(t, dt); for (const b of bits) { b.t += dt; b.o.visible = b.t < 2.2; if (b.o.visible) { b.v.y -= 5 * dt; b.v.multiplyScalar(1 - dt * 1.4); b.o.position.addScaledVector(b.v, dt); b.o.rotation.set(b.s.x * b.t, b.s.y * b.t, b.s.z); if (b.o.position.y < .02) b.t = 9; } }
    const lead = M.players[M.turn]; let wait = 0;
    who.forEach((w, i) => {
      const p = M.players[i], mine = cols > 1 || i === M.turn, X = ALLEY.x(w.k); w.focus = 0;
      if (!mine) { const s = [-1, 1, -1, 1][wait % 4], far = wait > 1 ? .95 : 0; wait++; w.b.step(dt, t + i, { doing: 'stand', mood: who[M.turn].mood === 'win' && lead.state === 'show' ? 'win' : '', face: s * .18, look: 0 }, { x: s * (1.72 + far * .5), z: 1.05 + far, stand: true }); return; }
      lane(w, p, t, dt, f, X);
    });
    const W = innerWidth, Hh = innerHeight, vw = W / cols; rd.autoClear = false; rd.setScissorTest(cols > 1); rd.toneMappingExposure = (root.EXPOSURE || 1) * .92; for (let k = 0; k < cols; k++) {
      const c = cams[k], w = cols > 1 ? who[k] : who[M.turn], p = M.players[cols > 1 ? k : M.turn], X = ALLEY.x(k); shoot(c, w, p, vw / Hh, dt, f, X, t); ALLEY.light(max(w.focus, -H), k); ALLEY.only(k); rd.shadowMap.needsUpdate = true;
      if (f.menu && f.shift) c.c.setViewOffset(W, Hh, W * f.shift / 2, 0, W, Hh); else c.c.clearViewOffset(); c.c.updateProjectionMatrix(); if (cols > 1) { rd.setViewport(k * vw, 0, vw, Hh); rd.setScissor(k * vw, 0, vw, Hh); } else rd.setViewport(0, 0, W, Hh); rd.clear(); rd.render(sc, c.c);
    }
  }
};

// One bowler and their lane: the arm, the ball and the pins.
function lane(w, p, t, dt, f, X) {
  if (w.re) { const e = w.re; e.u += dt; e.p.at = e.A.at(e.u); if (!e.told && e.p.at >= e.A.hit) { e.told = true; e.sound(e.A.sound()); } if (e.u < e.A.len) { roll(w, e.p); return; } w.re = null; cams[w.k].snap = true; e.done(); }
  const aiming = p.state === 'aim', b = w.b, done = p.state === 'done'; w.rack = min(1, w.rack + dt * 1.7); if (w.cheer > 0 && p.state === 'show' && (w.cheer -= dt) <= 0) party(X + p.x - b.off * b.side, LINEZ, w.color);
  b.step(dt, t, { doing: aiming ? p.arm < -8 || p.swing >= 0 ? 'swing' : 'aim' : 'gone', arm: p.arm, mood: done ? !M.over || score(p) === M.best ? 'win' : '' : p.state === 'show' ? w.mood : '', face: 0, look: aiming ? 0 : b.side * -.1 }, { x: X + (aiming || p.state === 'roll' || p.state === 'show' ? p.x : 0) });
  if (aiming || !p.way) { stand(w.k, p.standing || full(), (1 - w.rack) ** 2 * .55); b.palm(tmp); w.ball.set(tmp.x - X, tmp.y, tmp.z); ALLEY.setBall(done ? null : [w.ball.x, w.ball.y, w.ball.z], [0, 0, 0, 1], w.k); w.focus = .2; }
  else roll(w, p);
  ALLEY.aim(aiming && p.human && !done && p.arm > -8, p.x, t, w.k, p.turn); ALLEY.line(aiming && p.human ? f.guide(p) : 0, p.x, w.k, p.turn); ALLEY.goal(aiming && p.human && !done && (f.guide(p) > 0 || abs(p.turn) > .003), p.x, t, w.k, p.turn);
}
const LINEZ = .5, score = p => p.total;
function stand(k, list, drop = 0) { for (let i = 0; i < 10; i++) { const q = list.find(p => p.i === i); ALLEY.setPin(i, q ? [q.x, MID + drop, q.z] : null, null, k); } }
function roll(w, p) {
  const r = p.r, path = p.way.path, n = path.length, i = p.at * 60, pins = r ? r.spots : p.standing || full(); if (w.way !== p.way) { w.way = p.way; q0.identity(); w.turns = path.map(s => { ax.set(s[3], s[4], s[5]); const l = ax.length(); if (l > 1e-4) q0.premultiply(q1.setFromAxisAngle(ax.divideScalar(l), l / 60)); return q0.toArray(); }); w.last = q0.clone(); }
  if (i < n - 1 || p.way.gutter || !r || !r.frames.length) {
    const a = min(i | 0, n - 1), b = min(a + 1, n - 1), u = clamp(i - a, 0, 1), s = path[a], e = path[b]; let x = lerp(s[0], e[0], u), y = lerp(s[1], e[1], u), z = lerp(s[2], e[2], u); const h = clamp(p.at / .24, 0, 1); if (h < 1) { const k = 1 - (1 - h) ** 2; x = lerp(w.hand.x, x, h); y = lerp(w.hand.y, y, h * h); z = lerp(w.hand.z, z, k); } // from the hand down to the lane
    ALLEY.setBall(p.way.gutter && i > n ? null : [x, y, z], w.turns[a], w.k); w.focus = z; stand(w.k, pins);
  } else {
    const g = min(i - n + 1, r.frames.length - 1), a = g | 0, b = min(a + 1, r.frames.length - 1), u = g - a, B = r.ball[a], C = r.ball[b]; q2.set(B[3], B[4], B[5], B[6]).multiply(w.last); ALLEY.setBall([lerp(B[0], C[0], u), lerp(B[1], C[1], u), lerp(B[2], C[2], u)], q2.toArray(), w.k); w.focus = -H;
    const F = r.frames[a], G = r.frames[b]; for (let k = 0; k < 10; k++) { const j = pins.findIndex(q => q.i === k); if (j < 0) { ALLEY.setPin(k, null, null, w.k); continue; } const o = j * 7; q0.set(F[o + 3], F[o + 4], F[o + 5], F[o + 6]); q1.set(G[o + 3], G[o + 4], G[o + 5], G[o + 6]); q0.slerp(q1, u); ALLEY.setPin(k, [lerp(F[o], G[o], u), lerp(F[o + 1], G[o + 1], u), lerp(F[o + 2], G[o + 2], u)], q0.toArray(), w.k); }
  }
}
/* The camera: behind the bowler, after the ball, close to the pins, and for a strike or a spare back to the bowler's face. */
function look(c, v, aspect, X) { c.fov = v.fov; c.aspect = aspect; c.position.set(X + v.eye[0], v.eye[1], v.eye[2]); c.lookAt(X + v.at[0], v.at[1], v.at[2]); c.updateMatrixWorld(); }
function quiet(k) { ALLEY.aim(false, 0, 0, k); ALLEY.line(0, 0, k); ALLEY.goal(false, 0, 0, k); }
function shoot(c, w, p, aspect, dt, f, X, t) {
  if (w.re) { look(c.c, w.re.A.view(w.re.u, aspect), aspect, X); return; }
  let E, A, fov, s = 1 - exp(-dt * 9); const wide = v => 2 * atan(tan(v * PI / 360) * max(1, 1.5 / aspect)) * 180 / PI, across = v => 2 * atan(v / aspect) * 180 / PI; // across: half the picture's width at one metre
  if (f.menu) { sway += dt; E = [2.3 + sin(sway * .16) * .45, 1.75, 4.9]; A = [-.5, .5, -8]; fov = max(34, across(.5)); s = 1; }
  else if (p.state === 'show' && (p.kind === 'strike' || p.kind === 'spare') && p.t > (p.kind === 'strike' ? .95 : .85) || p.state === 'done') { if (c.shot !== 'face') { c.shot = 'face'; c.snap = true; } const x = p.state === 'done' ? -w.b.off * w.b.side : p.x - w.b.off * w.b.side, u = min(1, p.t * .3); E = [x - .85 * w.b.side + u * .25, 1.85, -2.35 - u * .2]; A = [x + (aspect > 1.3 ? .1 : 0), aspect > 1.3 ? .72 + min(.5, M.players.length * .1) : .72, .55]; fov = max(33, across(.29)); }
  else if (p.state === 'aim' || p.state === 'wait') { E = [p.x * .7 + (aspect > 1 ? .12 * w.b.side : 0), 2.05, 4.9]; A = [p.x * .35, .3, -7]; fov = max(32, across(.25)); c.shot = 'aim'; }
  else { c.shot = 'roll'; const z = max(-H, w.focus ?? 0), near = clamp((-z - 11.5) / 3.6, 0, 1), k = near * near * (3 - 2 * near), slim = aspect < 1.1; E = [lerp(p.x * .55, 0, k), lerp(1.5, slim ? 1.1 : 1.18, k), lerp(z + 3.7, -H + (slim ? 3.7 : 3.2), k)]; A = [lerp(p.x * .3, 0, k), lerp(0, .17, k), lerp(z - 7, -H - .45, k)]; fov = max(lerp(36, 32, k), across(lerp(.26, .215, k))); if (z > -2) s = 1 - exp(-dt * 4.5); }
  if (c.snap) { c.snap = false; s = 1; } c.eye.set(lerp(c.eye.x, E[0], s), lerp(c.eye.y, E[1], s), lerp(c.eye.z, E[2], s)); c.at.set(lerp(c.at.x, A[0], s), lerp(c.at.y, A[1], s), lerp(c.at.z, A[2], s)); c.fov = lerp(c.fov, fov, s); c.shake = max(0, c.shake - dt * 2.4); const k = calm ? 0 : c.shake * .035;
  c.c.fov = c.fov; c.c.aspect = aspect; c.c.position.set(X + c.eye.x + (R() - .5) * k, c.eye.y + (R() - .5) * k, c.eye.z); c.c.lookAt(X + c.at.x, c.at.y, c.at.z); c.c.updateMatrixWorld();
}
})(globalThis);
