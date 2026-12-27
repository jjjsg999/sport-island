// people.js: the players. Original toy athletes, drawn and moved in code.
(function (root) {
'use strict';
const T = THREE, { sin, cos, PI, min, max, abs, asin, atan2, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
const std = (c, r = .6) => new T.MeshStandardMaterial({ color: c, roughness: r }), sph = new T.SphereGeometry(1, 28, 20), box = new T.BoxGeometry(1, 1, 1), SIZE = 1.25;
const add = (p, g, m, x = 0, y = 0, z = 0, s) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); p.add(o); return o; }, lathe = a => new T.LatheGeometry(a.map(p => new T.Vector2(...p)), 28);
function build(o) {
  const g = new T.Group(), bob = new T.Group(); g.add(bob); const K = SIZE * (o.size || 1), wide = o.wide || 1, has = k => (o.extra || []).includes(k); bob.scale.set(K * wide, K, K * wide); const sk = std(o.skin, .55), sh = std(o.shirt), so = std(o.shorts), wh = std(0xffffff, .5), hr = std(o.hair, .7), dk = std(0x1b1b22, .3), ac = std(o.accent, .5);
  const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .125, .58, 0); add(l, new T.CapsuleGeometry(.078, .3, 4, 12), sk, 0, -.22, 0); add(l, new T.CylinderGeometry(.088, .084, .1, 14), wh, 0, -.42, 0); add(l, sph, ac, 0, -.51, -.05, [.1, .075, .165]); add(l, sph, wh, 0, -.555, -.05, [.106, .035, .172]); bob.add(l); return l; });
  const up = new T.Group(); up.position.y = .56; bob.add(up); add(up, lathe([[0, -.09], [.2, -.09], [.245, 0], [.235, .13], [.2, .17]]), so); add(up, lathe([[0, .06], [.225, .07], [.24, .18], [.225, .36], [.2, .5], [.14, .6], [.07, .63], [0, .63]]), sh); add(up, new T.TorusGeometry(.233, .022, 8, 32), ac, 0, .3, 0).rotation.x = PI / 2; add(up, new T.CylinderGeometry(.07, .08, .12, 12), sk, 0, .65, 0);
  const hd = new T.Group(); hd.position.y = .93; hd.scale.set((o.size < .9 ? 1.16 : 1) / wide, o.size < .9 ? 1.16 : 1, (o.size < .9 ? 1.16 : 1) / wide); up.add(hd); add(hd, sph, sk, 0, 0, 0, [.3, .31, .29]);
  for (const s of [-1, 1]) { add(hd, sph, sk, s * .3, -.02, .01, [.05, .075, .05]); add(hd, sph, wh, s * .105, .03, -.262, [.062, .078, .03]); add(hd, sph, dk, s * .1, .028, -.285, [.034, .05, .02]); add(hd, new T.CapsuleGeometry(.014, .075, 3, 8), hr, s * .11, .145, -.275).rotation.z = PI / 2 + s * .18; add(hd, sph, std(o.cheek, .8), s * .175, -.07, -.225, [.045, .028, .02]); }
  add(hd, sph, sk, 0, -.035, -.3, [.036, .034, .04]); const mo = add(hd, new T.TorusGeometry(.06, .012, 6, 16, PI), dk, 0, -.105, -.275); mo.rotation.z = PI; if (o.style !== 'bald') add(hd, new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI * .5), hr, 0, .03, .03, [.325, .315, .315]).rotation.x = .42;
  if (o.style === 'pony') { add(hd, sph, ac, .08, .3, .16, .065); add(hd, sph, hr, .2, .37, .2, [.17, .1, .1]).rotation.z = .35; add(hd, sph, hr, .34, .24, .24, [.085, .2, .085]).rotation.z = .25; for (const s of [-1, 1]) add(hd, sph, hr, s * .16, .2, -.17, [.13, .07, .1]).rotation.z = -s * .5; }
  if (o.style === 'spike') { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(hd, new T.ConeGeometry(.1, .24, 10), hr, cos(a) * .13, .31, sin(a) * .13 + .02).rotation.set(sin(a) * .5, 0, -cos(a) * .5); } add(hd, new T.ConeGeometry(.11, .27, 10), hr, 0, .37, .02); }
  if (o.style === 'bun') { add(hd, sph, hr, 0, .34, .06, .15); add(hd, new T.TorusGeometry(.1, .025, 8, 20), ac, 0, .25, .05).rotation.x = PI / 2; }
  if (o.style === 'curls') for (let i = 0; i < 26; i++) { const y = 1 - i / 26 * 1.05, q = Math.sqrt(max(0, 1 - y * y)), a = i * 2.4, z = sin(a) * q; if (z < -.55 && y < .55) continue; add(hd, sph, hr, cos(a) * q * .3, y * .29 + .06, z * .29 + .04, .105); }
  if (o.style === 'perm') for (let i = 0; i < 44; i++) { const y = 1 - i / 44 * 1.35, q = Math.sqrt(max(0, 1 - y * y)), a = i * 2.4, z = sin(a) * q; if (z < -.45 && y < .5) continue; add(hd, sph, hr, cos(a) * q * .315, y * .3 + .05, z * .3 + .03, .078); }
  if (o.style === 'braids') for (const s of [-1, 1]) { add(hd, sph, hr, s * .17, .2, -.17, [.14, .07, .1]).rotation.z = -s * .5; for (let i = 0; i < 5; i++) add(hd, sph, hr, s * (.27 + i * .012), -.06 - i * .095, .1, .07 - i * .006); add(hd, sph, ac, s * .33, -.53, .1, .045); }
  if (o.style === 'pigtails') for (const s of [-1, 1]) { add(hd, sph, hr, s * .17, .2, -.17, [.14, .07, .1]).rotation.z = -s * .5; add(hd, sph, ac, s * .29, .17, .08, .05); add(hd, sph, hr, s * .4, .1, .09, [.11, .16, .11]).rotation.z = s * .5; }
  if (o.style === 'bowl') { add(hd, new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI * .52), hr, 0, .07, .04, [.35, .31, .33]).rotation.x = .3; for (let i = -4; i <= 4; i++) add(hd, sph, hr, sin(i * .27) * .285, .17 - abs(i) * .012, -cos(i * .27) * .27, [.055, .06, .04]); }
  if (o.style === 'bald') { for (const s of [-1, 1]) for (const [y, z, r] of [[.02, .1, .1], [-.07, .16, .09], [.06, .2, .1]]) add(hd, sph, hr, s * .25, y, z, r); add(hd, sph, hr, 0, -.02, .25, [.2, .12, .08]); for (const s of [-1, 1]) add(hd, sph, wh, s * .1, .16, -.262, [.055, .018, .02]).material = hr; }
  if (o.style === 'cap') { add(hd, new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI * .5), ac, 0, .13, .02, [.325, .25, .325]).rotation.x = .1; add(hd, new T.CylinderGeometry(.22, .235, .028, 28), ac, 0, .165, -.29, [1, 1, .95]).rotation.x = -.16; add(hd, new T.TorusGeometry(.315, .02, 8, 36), wh, 0, .135, .02).rotation.x = PI / 2 + .1; add(hd, sph, wh, 0, .38, 0, .035); }
  else if (has('visor')) { add(hd, new T.TorusGeometry(.316, .04, 8, 36), ac, 0, .13, -.005).rotation.x = PI / 2 + .1; add(hd, new T.CylinderGeometry(.23, .25, .025, 24), ac, 0, .135, -.27, [1, 1, .85]).rotation.x = -.12; }
  else if (o.style !== 'bald' && o.style !== 'bowl' && o.style !== 'curls') add(hd, new T.TorusGeometry(.306, .032, 8, 36), ac, 0, .13, -.005).rotation.x = PI / 2 + .1;
  if (has('glasses')) { for (const s of [-1, 1]) { add(hd, new T.TorusGeometry(.083, .013, 8, 28), dk, s * .108, .03, -.305); add(hd, new T.CylinderGeometry(.009, .009, .3, 6), dk, s * .25, .045, -.15).rotation.set(PI / 2, 0, -s * .36); } add(hd, box, dk, 0, .04, -.312, [.05, .014, .014]); }
  if (has('moustache')) for (const s of [-1, 1]) add(hd, sph, hr, s * .05, -.082, -.292, [.062, .024, .025]).rotation.z = s * -.3;
  if (has('beard')) { add(hd, new T.SphereGeometry(1, 28, 14, 0, PI * 2, PI * .6, PI * .4), hr, 0, .035, -.012, [.312, .33, .302]); for (const s of [-1, 1]) add(hd, sph, hr, s * .05, -.072, -.29, [.058, .02, .024]).rotation.z = s * -.2; }
  if (has('freckles')) for (const s of [-1, 1]) for (const [x, y] of [[.12, -.035], [.165, -.02], [.145, -.065]]) add(hd, sph, std(o.cheek, .9), s * x, y, -.272 + abs(x - .1) * .35, .011);
  const arm = s => { const a = new T.Group(); a.rotation.order = 'YZX'; a.position.set(s * .225, .51, 0); a.scale.x = s; add(a, sph, sh, .03, 0, 0, [.115, .1, .1]); add(a, new T.CapsuleGeometry(.06, .24, 4, 12), sk, .2, 0, 0).rotation.z = PI / 2; add(a, new T.CylinderGeometry(.068, .068, .07, 14), ac, .33, 0, 0).rotation.z = PI / 2; add(a, sph, sk, .42, 0, 0, .08); up.add(a); return a; }, ra = arm(1), la = arm(-1), rk = new T.Group(); rk.position.x = .42; ra.add(rk);
  add(rk, new T.CylinderGeometry(.026, .03, .26, 10), dk, .09, 0, 0).rotation.z = PI / 2; for (const s of [-1, 1]) add(rk, new T.CylinderGeometry(.014, .014, .16, 8), ac, .27, s * .045, 0).rotation.z = -PI / 2 + s * .55; add(rk, new T.TorusGeometry(.17, .021, 10, 36), ac, .5, 0, 0, [1.2, 1, 1]); const st = add(rk, new T.CircleGeometry(.165, 28), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }), .5, 0, 0, [1.2, 1, 1]);
  const sweet = new T.Object3D(); sweet.position.x = .5; rk.add(sweet); g.traverse(m => { if (m.isMesh && m !== st) m.castShadow = true; }); return { g, bob, legs, up, hd, ra, la, mo, sweet, rk };
}
root.buildPerson = build; // the same people play every sport
/* A pose is: body turn, arm turn, arm lift, crouch, other arm's turn and lift. */
const P = { ready: [.15, 1.05, -.45, .07, 1.25, -.5], Fb: [-.85, -.55, .05, .08, .9, -.1], Fh: [.15, .05, -.25, .1, .4, -.6], Ff: [.85, 1.75, .7, .03, -.4, -.7], Bb: [.95, 2, -.05, .08, 1.5, -.2], Bh: [.75, 2.05, -.25, .1, .7, -.5], Bf: [-.35, .45, .65, .03, -.3, -.4], Sr: [-.25, .7, -.6, .02, .95, -.35], Sb: [-.75, -.9, .75, .1, 1, 1.25], Sh: [.2, .35, 1.42, -.06, .6, .1], Sf: [.8, 1.95, -.75, .08, .2, -.7], win: [0, .4, 1.35, 0, .4, 1.35], sad: [0, .75, -1.15, .09, .75, -1.15] };
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), v3 = new T.Vector3();
root.person = function (o) {
  const c = build(o), k0 = o.size || 1, S = { c, o, pose: [...P.ready], ph: Math.random() * 6, dx: 0, dy: 0, dz: 0, w: 0, seen: null };
  const put = (pose, a) => { const [by, th, r, cr, lt, lr] = pose; c.up.rotation.set(-.12 - cr * .9, by, 0); c.ra.rotation.set(0, th, r); c.la.rotation.set(0, -lt, -lr); c.bob.position.y = -cr * .6; };
  // a: the player in the match. m: the match. ball: where the ball is. mood: 'win', 'sad' or nothing.
  S.step = function (a, m, ball, dt, mood) {
    const s = a.sw, T0 = m.T, g = c.g; g.scale.x = a.left ? -1 : 1; g.rotation.y = a.side > 0 ? 0 : PI;
    let fixed = false;
    if (s && T0 < s.th + .42) {
      const hit = [...P[s.kind + 'h']]; fixed = true;
      if (S.seen !== s) { // work out once where the strings will be, and slide the player so that they meet the ball exactly there
        S.seen = s; S.from = [...S.pose]; S.hit = hit; S.dx = S.dz = 0;
        if (!s.whiff && m.shot && m.shot.to === a) { const b = m.at(s.th), y = 1.33 * k0; if (s.kind !== 'S') hit[2] = asin(clamp((b.y - y) / (1.05 * k0), -.8, .8)); c.bob.rotation.z = 0; g.position.set(0, 0, 0); for (let k = 0; k < 10; k++) { put(hit, a); g.updateMatrixWorld(true); c.sweet.getWorldPosition(v3); if (s.kind !== 'S' || v3.y < b.y + .03) break; hit[2] -= .13; } // a tall player reaches less high to serve, a small one jumps
          S.hit = hit; S.dx = b.x - v3.x; S.dz = b.z - v3.z; S.dy = clamp(b.y - v3.y, -.1, .9); } else { S.dx = null; S.dy = 0; } }
      const n = s.th - s.t0, u = T0 < s.th ? clamp((T0 - s.t0) / max(.03, n), 0, 1) : 1, back = P[s.kind + 'b'];
      if (T0 < s.th) { const k = n > .14 ? .4 : 0; S.pose = u < k ? mix(S.from, back, ease(u / k)) : mix(k ? back : mix(S.from, back, .6), S.hit, ((u - k) / (1 - k)) ** 1.6); } else S.pose = mix(S.hit, P[s.kind + 'f'], out(clamp((T0 - s.th) / .22, 0, 1)));
      S.w = T0 < s.th ? ease(u) : 1 - ease(clamp((T0 - s.th - .04) / .36, 0, 1));
    } else { let to = P.ready; if (mood) to = P[mood]; else if (m.server === a && m.state === 'serve') to = P.Sr; else if (m.server === a && m.state === 'toss') to = P.Sb; else if (m.state === 'rally' && m.shot && m.shot.to === a && T0 > m.shot.tc - .7) to = P[a.kind + 'b']; const k = 1 - exp(-(m.state === 'toss' ? 7 : 13) * dt); S.pose = mix(S.pose, to, k); S.w = 0; }
    put(S.pose, a); const cr = S.pose[3], vx = a.vx || 0, run = fixed ? 0 : min(1, abs(vx) / 3.4 + min(1, abs(a.tz - a.z) * .4) * (T0 > a.from)); S.ph += dt * (4 + run * 13);
    const hop = mood === 'win' ? abs(sin(T0 * 7 + a.i)) * .32 : 0, meet = s && S.dx != null ? S.w : 0; g.position.set(lerp(a.x, S.dx ?? 0, meet), (S.dy || 0) * meet, lerp(a.z, S.dz ?? 0, meet));
    c.bob.position.y = hop + (run > .1 ? abs(sin(S.ph)) * .07 * run : sin(T0 * 4 + S.ph * .1) * .012) - cr * .6; c.bob.rotation.z = fixed ? 0 : clamp(-vx * a.side * .035 * (a.left ? -1 : 1), -.22, .22);
    c.legs.forEach((l, i) => { l.rotation.x = sin(S.ph + i * PI) * run * .85; l.rotation.z = (i ? 1 : -1) * (.1 + cr * 1.3); }); c.mo.rotation.z = mood === 'sad' ? 0 : PI;
    const yaw = clamp(atan2((ball.x - a.x) * a.side * (a.left ? -1 : 1), abs(ball.z - a.z) + 1.5), -.7, .7); c.hd.rotation.y = lerp(c.hd.rotation.y, -yaw - S.pose[0] * .8, .2); c.hd.rotation.x = .08 - clamp((ball.y - 2) * .12, -.1, .35);
  };
  S.sweet = v => { c.g.updateMatrixWorld(true); return c.sweet.getWorldPosition(v); }; return S;
};
})(globalThis);
