// show.js: draws a match. One picture, or two side by side when people play against each other.
(function (root) {
'use strict';
const T = THREE, { min, max, abs, sin, cos, tan, atan, PI, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// Bright spots ease towards white and never burn out, while every other colour stays as chosen. (Khronos PBR Neutral.)
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float p = max( color.r, max( color.g, color.b ) ); if ( p < 0.76 ) return color; float d = 0.24; float n = 1. - d * d / ( p + d - 0.76 ); color *= n / p; float g = 1. - 1. / ( 0.15 * ( p - n ) + 1. ); return mix( color, vec3( n ), g ); }');
const cv = document.getElementById('stage'), sc = WORLD.sc, rd = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.shadowMap.autoUpdate = false; rd.autoClear = false; rd.toneMapping = THREE.CustomToneMapping;
const mesh = (g, m, layer) => { const o = new T.Mesh(g, m); o.visible = false; if (layer) o.layers.set(layer); sc.add(o); return o; }, flat = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false, ...o });
/* Things only one team may see are put on that team's own layer: 1 or 2. */
const TN = 22, white = new T.Color(0xffffff);
const balls = [...Array(4)].map(() => { const b = mesh(new T.SphereGeometry(.115, 24, 18), new T.MeshStandardMaterial({ color: 0xe9f542, roughness: .7, emissive: 0xc3d614, emissiveIntensity: .75 })); b.castShadow = true; const s = mesh(new T.CircleGeometry(.17, 20), flat(0x0b2036, { opacity: .5 })); s.rotation.x = -PI / 2;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(TN * 8), 4)); const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const t = mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); t.frustumCulled = false; return { b, s, t, hist: [], col: white.clone(), w: .1 }; });
const guides = [...Array(4)].map(() => { const g = mesh(new T.RingGeometry(.3, .37, 44), flat(0xffffff, { depthTest: false })); g.renderOrder = 5; return g; });
// The three targets each side can aim at, and an arrow over the one that would be hit now.
const spots = [...Array(2)].map((_, i) => { const put = (p, q, k, y) => { const o = new T.Mesh(q, k); o.position.y = y; o.layers.set(i + 1); p.add(o); return o; }, group = () => { const g = new T.Group(); g.visible = false; sc.add(g); return g; }, rim = new T.RingGeometry(.92, 1.2, 44), in_ = new T.CircleGeometry(.92, 36);
  const pads = [0, 1, 2].map(() => { const g = group(), m = flat(0xffffff), d = flat(0xffffff); put(g, rim, m, 0).rotation.x = -PI / 2; put(g, in_, d, 0).rotation.x = -PI / 2; return { g, m, d, on: 0 }; }), arrow = group(), a = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }); put(arrow, new T.ConeGeometry(.66, 1.2, 20), a, 1.95).rotation.x = PI; put(arrow, new T.CylinderGeometry(.25, .25, .9, 14), a, 2.9); return { pads, arrow, a }; });
const rings = [...Array(12)].map(() => ({ o: mesh(new T.RingGeometry(.72, 1, 36), flat(0xffffff, { side: T.DoubleSide })), t: 9, s: 1, floor: false })), bits = [...Array(30)].map(() => ({ o: mesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: root.THEME.ui.hi, toneMapped: false })), v: V(), t: 9 })); let ri = 0, bi = 0;
const cams = [0, 1].map(i => { const c = new T.PerspectiveCamera(33, 1, .5, 900); c.layers.enable(i + 1); return c; }), cx = [0, 0], cz = [0, 0]; let pr = min(2, devicePixelRatio || 1), punch = [0, 0], shake = 0, people = [], orbit = 0, wide = 0;
const size = () => { rd.setPixelRatio(pr); rd.setSize(innerWidth, innerHeight, false); }; addEventListener('resize', size); size();
const tmp = V(), dir = V(), sd = V();
function ribbon(q, cam) { const p = q.t.geometry.attributes.position, c = q.t.geometry.attributes.color, H = q.hist, end = q.b.position; for (let i = 0; i < TN; i++) { const h = H[min(i, H.length - 1)] || end, n = H[min(i + 1, H.length - 1)] || end; dir.subVectors(h, n); tmp.subVectors(cam.position, h); sd.crossVectors(dir, tmp); sd.lengthSq() > 1e-9 ? sd.normalize() : sd.set(0, 1, 0); const w = q.w * (1 - i / TN), a = .75 * (1 - i / (TN - 1)) ** 1.5; p.setXYZ(i * 2, h.x + sd.x * w, h.y + sd.y * w, h.z + sd.z * w); p.setXYZ(i * 2 + 1, h.x - sd.x * w, h.y - sd.y * w, h.z - sd.z * w); c.setXYZW(i * 2, q.col.r, q.col.g, q.col.b, a); c.setXYZW(i * 2 + 1, q.col.r, q.col.g, q.col.b, a); } p.needsUpdate = c.needsUpdate = true; }
root.SHOW = {
  cast(list) { for (const p of people) { p.c.g.traverse(m => m.geometry && m.geometry.dispose()); sc.remove(p.c.g); } people = list.map(o => { const p = person(o); sc.add(p.c.g); return p; }); for (const q of balls) q.hist.length = 0; return people; },
  people: () => people, balls, cams, rd,
  ring(p, s, c, floor) { const r = rings[ri++ % rings.length]; r.o.position.set(p.x, floor ? .05 : p.y, p.z); r.s = s; r.t = 0; r.floor = !!floor; r.o.material.color.set(c); },
  burst(p, n) { for (let i = 0; i < n; i++) { const b = bits[bi++ % bits.length]; b.o.position.set(p.x, p.y, p.z); b.o.material.color.set(root.THEME.ui.hi); b.v.set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(9); b.t = 0; } },
  kick(view) { if (!calm) { punch[view] = 1; shake = .1; } },
  heat(i, c, w) { balls[i].col.set(c); balls[i].w = w; }, cool(i) { balls[i].hist.length = 0; balls[i].col.copy(white); balls[i].w = .1; },
  slower() { if (pr > 1) { pr = max(1, pr - .5); size(); return true; } return false; }, wideFor(dbl) { wide = dbl ? 1 : 0; }, size,
  // f: { views, menu, balls: [{x,y,z} or null], guides: [{p, left, color, best, team}], spot: [team 0's, team 1's] as { pads: [{x, z}], lit, best, held, color, size }, follow: [x, x], deep: [how far back each team is] }
  draw(t, dt, f) {
    WORLD.step(t, dt); rd.toneMappingExposure = (root.EXPOSURE || 1) * (root.EXTRA || .78); shake = max(0, shake - dt * .6);
    balls.forEach((q, i) => { const p = f.balls[i]; q.b.visible = q.s.visible = q.t.visible = !!p; if (!p) { q.hist.length = 0; return; } q.b.position.set(p.x, p.y, p.z); q.s.position.set(p.x, .035, p.z); q.s.scale.setScalar(clamp(1.25 - p.y * .12, .5, 1.3)); if (p.still) q.hist.length = 0; else { q.hist.unshift(q.b.position.clone()); if (q.hist.length > TN) q.hist.pop(); } });
    guides.forEach((g, i) => { const q = f.guides[i]; g.visible = !!q; if (q) { g.layers.set(q.team + 1); g.position.set(q.p.x, q.p.y, q.p.z); g.scale.setScalar(1 + max(0, q.left) * 4.2); g.material.opacity = clamp((.85 - q.left) * 2.5, 0, .95); g.material.color.set(abs(q.left) < q.best ? root.THEME.ui.hi : q.color); } });
    // Unlit targets are quiet white rings. The lit one fills with colour, and glows most at its best moment.
    spots.forEach((s, i) => { const f0 = f.spot[i]; s.pads.forEach((p, k) => { const q = f0 && f0.pads[k]; p.g.visible = !!q; if (!q) { p.on = 0; return; } const lit = k === f0.lit; p.on = lit ? 1 : max(0, p.on - dt * 7); p.g.position.set(q.x, .05, q.z); p.g.scale.setScalar((f0.size || 1.08) * (1 + p.on * (.12 + .16 * (f0.best || 0)))); p.m.color.set(lit ? f0.color : 0xffffff); p.d.color.copy(p.m.color); p.m.opacity = lit ? 1 : .8; p.d.opacity = lit ? .5 + .4 * (f0.best || 0) : .14; });
      const q = f0 && f0.pads[f0.lit]; s.arrow.visible = !!q; if (q) { s.arrow.position.set(q.x, f0.held ? .1 : .1 + .14 * (1 - (f0.best || 0)), q.z); s.a.color.set(f0.color); } });
    for (const r of rings) { r.t += dt; const u = r.t / .34; r.o.visible = u < 1; if (u < 1) { r.o.scale.setScalar(r.s * (.25 + 1 - (1 - u) ** 3)); r.o.material.opacity = 1 - u; } } for (const b of bits) { b.t += dt; b.o.visible = b.t < .6; if (b.t < .6) { b.v.y -= 14 * dt; b.o.position.addScaledVector(b.v, dt); b.o.scale.setScalar(max(.001, .075 * (1 - b.t / .6))); } }
    const w = innerWidth, h = innerHeight, n = f.views; rd.setScissorTest(n > 1); rd.shadowMap.needsUpdate = true;
    for (let i = 0; i < n; i++) {
      const c = cams[i], vw = n > 1 ? w / 2 : w, s = i ? -1 : 1; c.aspect = vw / h; punch[i] = max(0, punch[i] - dt * 5); cx[i] = lerp(cx[i], f.follow[i] || 0, 1 - exp(-4 * dt)); cz[i] = lerp(cz[i], max(0, (f.deep && f.deep[i] || 0) - 12.7) * 1.25, 1 - exp(-5 * dt)); c.clearViewOffset();
      if (f.menu) { orbit += dt; const a = sin(orbit * .07) * .5; c.position.set(sin(a) * 24, 6.4, cos(a) * 25); c.fov = max(36, 2 * atan(.42 / c.aspect) * 180 / PI); c.lookAt(0, 3.1, -6); if (f.shift) c.setViewOffset(w, h, w * f.shift / 2, 0, w, h); }
      else { c.fov = max(33 + wide * 3, 2 * atan((wide ? .43 : .335) / c.aspect) * 180 / PI) * (1 - punch[i] * .045); c.position.set(cx[i] + sin(t * 70) * shake, 6.3 + cos(t * 83) * shake, s * (27 + cz[i])); c.lookAt(cx[i] * .75, c.aspect > 1.2 ? 1.1 : 1.9, -6 * s); }
      c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const g of guides) g.quaternion.copy(c.quaternion); for (const r of rings) r.floor ? r.o.rotation.set(-PI / 2, 0, 0) : r.o.quaternion.copy(c.quaternion); for (const q of balls) if (q.t.visible) ribbon(q, c);
      if (n > 1) { rd.setViewport(i * vw, 0, vw, h); rd.setScissor(i * vw, 0, vw, h); } else rd.setViewport(0, 0, w, h); rd.clear(); rd.render(sc, c);
    }
  }
};
})(globalThis);
