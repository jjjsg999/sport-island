// golfer.js: the same toy people as in the other sports, playing golf with both hands on the club.
// Inside here the player faces -z with the ball in front, and the ball leaves towards -x. A left-hander is the mirror image.
(function (root) {
'use strict';
const T = THREE, { sin, cos, PI, min, max, abs, exp, sqrt, atan2, sign } = Math, D = PI / 180, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1, 0, 0), NX = V(-1, 0, 0), BIG = .72, ARM = .42;
const std = (c, r = .5, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), add = (p, g, m, x = 0, y = 0, z = 0, s) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = true; p.add(o); return o; };
// How long each club is, in the toy's own measure. Woods are the longest and stand flattest.
const LOOK = { wood: 'driver', iron7: 'iron', iron9: 'iron' }, LONG = { driver: 1.02, iron: .88, wedge: .82, putter: .78 };
const steel = std(0xdfe5ea, .28, .35), dark = std(0x20242c, .45), white = std(0xffffff, .45), grip = std(0x2b2f38, .85), sph = new T.SphereGeometry(1, 24, 18), box = new T.BoxGeometry(1, 1, 1);
// The clubs. In a head: -x is where the ball goes, y is up, -z is the toe.
function clubs(col) {
  const out = {}, trim = std(col, .4); for (const [id, L] of Object.entries(LONG)) {
    const g = new T.Group(), head = new T.Group(), shaft = new T.CylinderGeometry(.009, .0068, L - .2, 8); add(g, shaft, steel, 0, -(L + .2) / 2 + .06, 0); add(g, new T.CylinderGeometry(.021, .015, .27, 12), grip, 0, -.075, 0); add(g, sph, trim, 0, .062, 0, .021); add(g, new T.CylinderGeometry(.013, .013, .045, 10), trim, 0, -L + .1, 0); head.position.y = -L + .06; g.add(head);
    if (id === 'driver') { add(head, sph, trim, .062, .04, -.062, [.088, .052, .098]); add(head, sph, dark, .064, .024, -.062, [.09, .034, .1]); add(head, box, steel, -.018, .036, -.06, [.012, .06, .12]).rotation.z = .16; add(head, sph, white, .07, .09, -.062, [.03, .006, .012]); }
    else if (id === 'putter') { add(head, box, dark, .035, .026, -.045, [.072, .04, .15]); add(head, box, trim, -.004, .026, -.045, [.012, .042, .15]); add(head, box, white, .036, .048, -.045, [.07, .006, .012]); }
    else { const w = id === 'wedge', s = new T.Shape(); s.moveTo(.012, .004); s.lineTo(-.092, 0); s.quadraticCurveTo(-.118, .05, -.1, w ? .095 : .084); s.lineTo(.012, .034); const e = new T.ExtrudeGeometry(s, { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 10 }); e.rotateY(-PI / 2); const b = add(head, e, steel, .012, .006, 0); b.rotation.z = -(w ? .62 : .36); add(head, box, trim, .024, .03, -.05, [.012, .012, .05]).rotation.z = -(w ? .62 : .36); }
    out[id] = { g, head, L }; }
  return out;
}
root.golferFor = function (o) {
  const c = buildPerson(o), g = new T.Group(), side = o.left ? -1 : 1, bob = c.bob, set = clubs(o.shirt), ph = Math.random() * 6; c.rk.visible = false; g.add(c.g); g.scale.set(BIG * side, BIG, BIG);
  { const glove = c.la.children.at(-1); glove.material = white; const col = add(c.up, new T.TorusGeometry(.1, .026, 8, 24), white, 0, .6, 0); col.rotation.x = PI / 2; } // a glove on the leading hand, and a collar
  for (const k in set) { bob.add(set[k].g); set[k].g.visible = false; } const tip = new T.Object3D(); bob.add(tip);
  const S = { c, g, o, side, club: 'iron', phi: 0, mood: '', mode: 'address', since: 0, power: 1, look: 0, set };
  // Every pose is one list of numbers. h: where the hands meet, seen from the chest: how far round, how high, how far out. to: where the club points from the hands.
  const ZERO = () => ({ lean: .4, turn: 0, sway: 0, down: .05, legs: [0, 0, 0, 0], head: [-.34, 0], round: 0, high: -.27, out: .31, to: V(), apart: 0, free: V(), one: 0, hop: 0 }), P = ZERO(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), a = V(), b = V(), e = V(), hand = V(), hand2 = V(), spine = new T.Euler();
  const chest = (p, round, high, out, v) => { const r = round * D; v.set(sin(r) * out, high, -cos(r) * out).applyAxisAngle(X, -p.lean); return v.add(a.set(0, .51, 0).applyAxisAngle(X, -p.lean)).add(e.set(p.sway, .56, 0)); };
  // Where the ball lies for this club when the player stands ready, and the line from the hands to it.
  const stand = {}; for (const k in LONG) { const p = ZERO(); if (k === 'putter') { p.lean = .5; p.high = -.28; p.out = .27; } chest(p, 0, p.high, p.out, hand); const y = hand.y - p.down * .62, L = LONG[k] - .02, away = sqrt(max(.01, L * L - y * y)); stand[k] = { down: V(0, -y, -away).normalize(), ball: V(0, 0, hand.z - away - .052), tilt: atan2(away, y), lean: p.lean, high: p.high, out: p.out }; }
  S.ball = v => { g.updateMatrixWorld(true); const s = stand[S.club].ball; v.copy(s); return c.g.localToWorld(v.multiply(bob.scale)); };
  // Stands the player so that the ball is where it should be. face: which way the shot goes, in degrees to the right of -z.
  S.place = (x, y, z, face) => { S.face = face; g.rotation.y = (side > 0 ? -90 : 90) * D - face * D; g.position.set(0, 0, 0); S.ball(b); g.position.set(x - b.x, y, z - b.z); };
  // One moment of a swing. f: how far the arms have gone, in degrees: back is above nothing, through is below. held: 1 while the wrists still trail, on the way down.
  const swing = (f, p, held, big, putt) => {
    const u = abs(f) / 150, back = f > 0, s = stand[S.club]; p.apart = p.one = p.hop = 0;
    if (putt) { p.lean = s.lean; p.turn = f * .5; p.round = f * .62; p.high = s.high + u * .06; p.out = s.out; p.sway = 0; p.down = .05; p.legs = [.1, 0, -.1, 0]; p.head = [-.36, -f * .3]; p.to.copy(s.down).multiplyScalar(cos(f * D)); p.to.x += sin(f * D); return; }
    p.turn = back ? f * .54 : f * .66; p.round = back ? f * .7 : f * .74; p.high = lerp(s.high, back ? .33 : .36, smooth(.12, 1, u)); p.out = lerp(s.out, .46, smooth(0, .45, u)); const wrist = back ? lerp(0, 88, held ? smooth(.04, .42, u) : smooth(.18, .85, u)) : lerp(0, 82, smooth(.22, 1, u)), t = (f + sign(f) * wrist) * D;
    p.to.copy(s.down).multiplyScalar(cos(t)); p.to.x += sin(t); p.to.normalize(); p.lean = back ? lerp(s.lean, .3, u) : lerp(s.lean, -.04, smooth(.2, 1, u)); p.sway = back ? .035 * u : -.12 * smooth(0, .8, u) - (held ? .02 : 0); p.down = back ? .05 + .03 * u : lerp(.05, 0, u);
    const thr = back ? 0 : smooth(.15, 1, u); p.legs = [.15 + .05 * thr, back ? .1 * u : -.1 * thr, -.15 - .2 * thr, thr]; p.head = [lerp(-.34, .04, back ? 0 : smooth(.35, 1, u)), back ? p.turn * .92 : p.turn * lerp(-.0, .05, u) - (1 - smooth(.25, .75, u)) * f * -.6];
  };
  // Standing about: watching the ball, pleased, or not.
  const idle = (p, T0) => { const w = S.mood === 'win', s = S.mood === 'sad', br = sin(T0 * 2.1 + ph) * .012; p.apart = 1; p.legs = [.1, 0, -.1, 0]; p.sway = 0; p.down = .02; p.hop = w ? abs(sin(T0 * 7)) * .17 : 0; p.turn = S.watch ? -78 : 0; p.lean = s ? .3 : w ? -.06 : .02 + br; p.head = s ? [-.38, 0] : [w ? .12 : S.watch ? .1 : 0, 0];
    // the club hangs from one hand, or goes up in the air
    if (w) { hand2.set(.36, .92, -.1); p.to.set(.25, .95, -.18); p.free.set(-.42, .72, -.22 + br * 4); } else { hand2.set(.3, .16, -.13); p.to.set(.1, -.94, -.33); s ? p.free.set(-.3, .14, -.1) : S.watch ? p.free.set(-.13, .99, -.41) : p.free.set(-.3, .15, -.08); } p.to.normalize(); p.hold = hand2; };
  const cur = ZERO(), curHold = V(.3, .16, -.13), mix = (k, full) => { for (const n of ['lean', 'turn', 'sway', 'down', 'round', 'high', 'out', 'hop']) cur[n] = lerp(cur[n], P[n], k); cur.legs = cur.legs.map((v, i) => lerp(v, P.legs[i], k)); cur.head = cur.head.map((v, i) => lerp(v, P.head[i], k)); cur.apart = full ? P.apart : cur.apart + clamp(P.apart - cur.apart, -.09 * k * 8, .09 * k * 8); cur.to.lerp(P.to, k).normalize(); cur.free.lerp(P.free, k); if (P.hold) curHold.lerp(P.hold, k); };
  const limb = (m, sh, to, s) => { a.copy(to).sub(b.set(sh, .51, 0)); const n = a.length(); m.quaternion.setFromUnitVectors(s > 0 ? X : NX, a.normalize()); m.scale.set(s * clamp(n / ARM, .7, 1.42), 1, 1); };
  function show(p) {
    bob.position.set(p.sway * 0, p.hop - p.down * .62 * bob.scale.y, 0); spine.set(-p.lean, -p.turn * D, 0); c.up.position.x = p.sway; c.up.rotation.copy(spine); const inv = q1.setFromEuler(spine).invert();
    chest(p, p.round, p.high, p.out, hand); const k = p.apart, both = V().copy(hand), dir = V().copy(p.to), one = V().copy(curHold).applyQuaternion(q2.setFromEuler(spine)).add(e.set(p.sway, .56, 0)), grab = both.clone().lerp(one, k), cl = set[S.club];
    // the leading hand is at the top of the grip, the other just below it
    const top = grab.clone().addScaledVector(dir, -.05 * (1 - k)), low = grab.clone().addScaledVector(dir, .06 * (1 - k)), toUp = v => v.sub(e.set(p.sway, .56, 0)).applyQuaternion(inv), L = toUp(top.clone()).lerp(p.free, k), R = toUp(low.clone()); limb(c.la, -.225, L, -1); limb(c.ra, .225, R, 1);
    // the club: its shaft along dir, its face square to the way it travels
    const s = stand[S.club], Y = dir.clone().negate(), Xx = V(1, 0, 0).addScaledVector(Y, -Y.x), roundT = atan2(dir.x, dir.dot(s.down)); Xx.copy(X).multiplyScalar(cos(roundT)).addScaledVector(s.down, -sin(roundT)); Xx.addScaledVector(Y, -Xx.dot(Y)).normalize(); if (k > .5) Xx.set(0, 0, 1).cross(Y).normalize(); const Z = V().crossVectors(Xx, Y); m4.makeBasis(Xx, Y, Z); cl.g.quaternion.setFromRotationMatrix(m4); cl.g.position.copy(top).addScaledVector(dir, .012); cl.head.rotation.x = -s.tilt; const len = cl.L - .02; tip.position.copy(top).addScaledVector(dir, len);
    for (const n in set) set[n].g.visible = n === S.club; const [l0, l1, r0, r1] = p.legs; c.legs[0].rotation.set(l1 * .4, 0, -l0); c.legs[1].rotation.set(0, r1 * 1.15, -r0); c.legs[1].position.set(.125 + p.sway * .6, .58 + r1 * .035, 0); c.legs[0].position.x = -.125 + p.sway * .6; c.hd.rotation.set(p.head[0] + p.lean * .1, p.head[1] * D, 0); c.mo.rotation.z = S.mood === 'sad' ? 0 : PI;
  }
  /* A whole swing. power: 0 to 1. onHit is called when the club meets the ball. */
  S.swing = (power, onHit, putt) => { S.mode = 'swing'; S.since = 0; S.power = power; S.putt = !!putt; S.hit = onHit; S.top = putt ? lerp(9, 34, clamp(power, 0, 1)) : lerp(38, 150, clamp((power - .12) / .8, 0, 1)); S.end = putt ? S.top * 1.15 : lerp(46, 150, clamp((power - .12) / .7, 0, 1)); S.times = putt ? [.72, .06, .34, .42] : [.95, .07, .27, .5]; S.mood = ''; S.watch = false; };
  // The rest of a swing that a real player has begun: from wherever the arms are, the last bit down to the ball, and through.
  S.finish = (power, onHit, putt) => { const f = max(0, S.phi); S.swing(power, onHit, putt); S.since = S.times[0] + S.times[1] + S.times[2] * clamp((1 - min(1, f / S.top)) ** (1 / 2.3), .8, .97); };
  S.address = club => { if (club) S.club = LOOK[club] || club; S.mode = 'address'; S.since = 0; S.phi = 0; S.mood = ''; S.watch = false; };
  S.rest = (mood, watch) => { S.mode = 'rest'; S.mood = mood || ''; S.watch = !!watch; };
  // Shown by hand: the arms this far round. down: on the way to the ball.
  S.pose = (f, down, putt) => { S.mode = 'pose'; S.phi = f; swing(f, P, down ? 1 : 0, 1, putt); mix(1, true); show(cur); };
  S.step = (dt, T0) => {
    S.since += dt; S.fast = 0; if (S.mode === 'pose') { show(cur); return; }
    if (S.mode === 'rest') { idle(P, T0); mix(1 - exp(-dt * 6)); show(cur); return; }
    if (S.mode === 'address') { const w = S.since > .8 && S.club !== 'putter' ? max(0, sin((S.since - .8) * 3.4)) * 5 * smooth(2.7, 1.6, S.since) : 0; swing(w, P, 0, 1, S.club === 'putter'); mix(S.since < .02 ? 1 : 1 - exp(-dt * 16), S.since < .02); show(cur); return; }
    const [t1, t2, t3, t4] = S.times, t = S.since; let f, held = 0; if (t < t1) f = S.top * smooth(0, 1, t / t1); else if (t < t1 + t2) f = S.top; else if (t < t1 + t2 + t3) { const u = (t - t1 - t2) / t3; f = S.top * (1 - u ** (S.putt ? 2 : 2.3)); held = 1; S.fast = u; } else { if (S.hit) { const h = S.hit; S.hit = null; h(); } const u = clamp((t - t1 - t2 - t3) / t4, 0, 1); f = -S.end * (1 - (1 - u) ** (S.putt ? 2.2 : 3.2)); held = 1; S.fast = 1 - u; if (t > t1 + t2 + t3 + t4 + (S.putt ? .7 : 1.5)) S.rest('', true); }
    S.phi = f; if (S.mode === 'swing') { swing(f, P, held, 1, S.putt); mix(1, true); show(cur); }
  };
  // Where the head of the club is now.
  S.head = v => { g.updateMatrixWorld(true); return tip.getWorldPosition(v); }; S.free = () => g.traverse(m => m.geometry && m.geometry.dispose()); S.address('iron'); S.step(0, 0); return S;
};
})(globalThis);
