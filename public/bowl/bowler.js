// bowler.js: the same toy people as in tennis, bowling. The arm that holds the ball goes wherever the player's real arm goes.
(function (root) {
'use strict';
const T = THREE, { sin, cos, PI, min, max, abs, exp } = Math, D = PI / 180, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1, 0, 0), NX = V(-1, 0, 0), BIG = .64;
// The way an arm points, as [out to its own side, up, ahead].
const HOLD = [[.24, -.44, .8], [-.8, -.34, .6]], HANG = [.2, -.97, .05], OUT = [.86, -.42, -.28], CHEER = [.42, .9, .1], CLASP = [-.35, -.62, .7], START = 1.62, LINE = .5, SIDE = .26;
root.bowlerFor = function (o) {
  const c = buildPerson(o), g = new T.Group(); c.rk.visible = false; g.add(c.g); const side = o.left ? -1 : 1, K = BIG; g.scale.set(K * side, K, K); const palm = new T.Object3D(); palm.position.x = .42 + .15; c.ra.add(palm);
  const S = { c, g, o, z: START, go: 0, low: 0, phi: 0, ph: Math.random() * 6, let: 9, r: V(...HOLD[0]), l: V(...HOLD[1]), lean: .05, cr: .04, yaw: 0, hop: 0, side, off: SIDE * (o.size || 1) * (o.wide || 1), mood: '' }, a = V(), b = V(), q = new T.Quaternion(), want = [V(), V()];
  const arm = (m, d, s) => { a.set(d.x * s, d.y, -d.z).normalize(); m.quaternion.setFromUnitVectors(s > 0 ? X : NX, a); };
  // p: { doing: 'aim' | 'swing' | 'gone' | 'stand', arm: degrees, x: where the ball is lined up, mood: 'win', 'sad' or '' }
  S.release = () => { S.let = 0; S.from = S.phi; }; S.reset = () => { S.z = START; S.go = S.low = S.phi = 0; S.let = 9; S.mood = ''; S.r.set(...HOLD[0]); S.l.set(...HOLD[1]); };
  S.step = (dt, T0, p, at) => {
    const k = 1 - exp(-dt * 14), k2 = 1 - exp(-dt * 7); S.let += dt; let lean = .06, cr = .03, step = 0, fwdL = 0, fwdR = 0;
    if (p.doing === 'aim' || p.doing === 'swing') {
      const m = p.arm; S.low = min(S.low, m); if (m > -6) S.low = min(0, S.low * exp(-dt * 6)); const back = clamp(-S.low / 115, 0, 1), come = S.low < -18 ? clamp((m - S.low) / 80, 0, 1) : 0, w = clamp(-S.low / 26, 0, 1); S.go = lerp(S.go, back * .55 + come * .45, 1 - exp(-dt * 10));
      S.phi = lerp(S.phi, clamp(62 + m * 1.12, -78, 75), 1 - exp(-dt * 30)); const f = (S.phi + lean / D) * D; want[0].set(.13, -cos(f), sin(f)).lerp(a.set(...HOLD[0]), 1 - w); want[1].set(...HOLD[1]).lerp(a.set(...OUT), w); S.r.lerp(want[0], w > .4 ? 1 : k); S.l.lerp(want[1], k2); lean = .06 + .42 * S.go; cr = .03 + .17 * S.go; const z = lerp(START, LINE, S.go); step = abs(z - S.z) / max(dt, .001); S.z = z; fwdL = max(0, S.go - .7) * 2; fwdR = -fwdL * 1.4;
    } else if (S.let < 1.5) { // the ball has gone: the arm swings on up, the front leg takes the weight
      S.phi = lerp(S.from, 138, 1 - (1 - clamp(S.let / .34, 0, 1)) ** 2); const f = S.phi * D, e = clamp((S.let - .75) / .6, 0, 1); S.z = lerp(S.z, LINE - .08, k); want[0].set(.13, -cos(f), sin(f)).lerp(a.set(...HANG), e); S.r.lerp(want[0], S.let < .4 ? 1 : k2); S.l.lerp(a.set(...OUT).lerp(b.set(...HANG), e), k2); lean = .48 * (1 - e) + .02; cr = .2 * (1 - e); fwdL = .62 * (1 - e); fwdR = -.85 * (1 - e);
    } else { const m = p.mood; S.r.lerp(a.set(...(m === 'win' ? CHEER : m === 'sad' ? CLASP : HANG)), k2); S.l.lerp(a.set(...(m === 'win' ? CHEER : m === 'sad' ? CLASP : HANG)), k2); lean = m === 'sad' ? .22 : 0; }
    S.lean = lerp(S.lean, lean, k2); S.cr = lerp(S.cr, cr, k2); S.yaw = lerp(S.yaw, p.face || 0, k2); S.hop = p.mood === 'win' && S.let > 1.5 ? abs(sin(T0 * 7.5 + S.ph * 0)) * .2 : max(0, S.hop - dt); S.ph += dt * (3 + min(4, step) * 5.5); const run = min(1, step / 1.4) * (S.let > 1.5 ? 1 : 0);
    g.position.set(at.x - (at.stand ? 0 : S.off * side), 0, at.z == null ? S.z : at.z); g.rotation.y = S.yaw; c.up.rotation.set(-S.lean, 0, 0); arm(c.ra, S.r, 1); arm(c.la, S.l, -1); c.bob.position.y = S.hop - S.cr * .62 + abs(sin(S.ph)) * .05 * run + sin(T0 * 2.3 + S.off * 40) * .006;
    c.legs.forEach((l, i) => { l.rotation.x = sin(S.ph + i * PI) * run * .6 * (1 - S.go * .6) + (i ? fwdR : fwdL); l.rotation.z = (i ? 1 : -1) * (.08 + S.cr * .8); }); c.mo.rotation.z = p.mood === 'sad' ? 0 : PI; c.hd.rotation.set(S.lean * .75 + (p.mood === 'sad' ? -.25 : .02), clamp(p.look || 0, -.9, .9), 0);
  };
  S.palm = v => { g.updateMatrixWorld(true); return palm.getWorldPosition(v); };
  S.free = () => { g.traverse(m => m.geometry && m.geometry.dispose()); }; return S;
};
})(globalThis);
