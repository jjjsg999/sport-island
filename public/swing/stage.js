// stage.js: what the TV shows. One lane for each player, with a live racket and a ball to hit.
(function (root) {
'use strict';
const T = THREE, { sin, cos, min, max, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, COL = [0xf0705a, 0x12a5b5, 0xffd23c, 0x7f6bd8];
const cv = document.getElementById('stage');
if (!cv.getContext('webgl2')) { document.getElementById('line').textContent = 'This browser cannot draw 3D. Open this page in Chrome or Edge on the PC.'; return; }
const rd = new T.WebGLRenderer({ canvas: cv, antialias: true }), sc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 200);
rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap;
{ const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d'), h = 236, s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2f8fe4'); s.addColorStop(1, '#cdf0fc'); g.fillStyle = s; g.fillRect(0, 0, 4, h); const w = g.createLinearGradient(0, h, 0, 330); w.addColorStop(0, '#1f86c8'); w.addColorStop(1, '#35d3cf'); g.fillStyle = w; g.fillRect(0, h, 4, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; sc.background = t; }
sc.add(new T.HemisphereLight(0xe6f5ff, 0xe3c79a, 1.9)); const sun = new T.DirectionalLight(0xfff2d6, 3); sun.position.set(-5, 11, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -16, near: 1, far: 40 }); sun.shadow.normalBias = .02; sc.add(sun);
const lam = c => new T.MeshLambertMaterial({ color: c }), add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const flat = (w, d, c, y, z, x = 0) => { const o = add(sc, new T.PlaneGeometry(w, d), lam(c), x, y, z); o.rotation.x = -PI / 2; o.receiveShadow = true; return o; };
flat(60, 7, 0xf7e2b2, -.02, -25); flat(60, 30, 0xf0917a, 0, -7); flat(15, 24, 0x2c6fd2, .01, -6); for (const x of [-7.4, 7.4]) flat(.12, 24, 0xffffff, .02, -6, x); flat(15, .12, 0xffffff, .02, -17.9); flat(15, .1, 0xffffff, .02, -7);
const lanes = [];
function racket(c) {
  const g = new T.Group(), dk = new T.MeshStandardMaterial({ color: 0x1b1b22, roughness: .4 }), fr = new T.MeshStandardMaterial({ color: c, roughness: .4 });
  add(g, new T.CylinderGeometry(.034, .04, .34, 14), dk, 0, .02, 0); for (const s of [-1, 1]) add(g, new T.CylinderGeometry(.017, .017, .25, 8), fr, s * .062, .29, 0).rotation.z = -s * .5;
  const h = add(g, new T.TorusGeometry(.24, .028, 12, 44), fr, 0, .66, 0); h.scale.y = 1.22;
  const t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 3; for (let i = 4; i < 128; i += 12) { x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); } x.stroke();
  const st = add(g, new T.CircleGeometry(.235, 36), new T.MeshBasicMaterial({ map: new T.CanvasTexture(t), transparent: true, side: T.DoubleSide, depthWrite: false }), 0, .66, 0); st.scale.y = 1.22;
  g.traverse(m => { if (m.isMesh && m !== st) m.castShadow = true; }); return g;
}
const TURN = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0)); // from the room's 'z is up' to the picture's 'y is up'
function lane() {
  const i = lanes.length, g = new T.Group(); sc.add(g); const r = racket(COL[i % 4]); r.position.set(0, .95, .7); g.add(r);
  const ball = add(g, new T.SphereGeometry(.105, 24, 18), new T.MeshStandardMaterial({ color: 0xe4f53a, roughness: .7, emissive: 0x9fb312, emissiveIntensity: .45 })); ball.castShadow = true; ball.visible = false;
  const ring = add(g, new T.RingGeometry(.2, .235, 44), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }), 0, 1.45, .3); ring.visible = false; ring.renderOrder = 5;
  const pop = add(g, new T.RingGeometry(.7, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }), 0, 1.45, .3); pop.visible = false; pop.renderOrder = 6;
  return { g, r, ball, ring, pop, to: new T.Quaternion(), yaw: 0, beats: [], hit: null, popT: -1e9 };
}
let count = 0;
const size = () => { const w = innerWidth, h = innerHeight, side = w > 820 ? .265 : 0; rd.setPixelRatio(min(2, devicePixelRatio)); rd.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, w * side / 2, w > 820 ? 0 : h * .22, w, h); }; addEventListener('resize', size); size();
const FLY = 1250, DROP = 430, AT = new T.Vector3(0, 1.45, .3);
function path(left, p) { // where the ball is, that many ms before it should be hit
  if (left > DROP) { const u = 1 - (left - DROP) / (FLY - DROP); p.set(0, .1 + 1.5 * (1 - u) + 4 * 1.05 * u * (1 - u), lerp(-16, -3.4, u)); }
  else { const u = 1 - left / DROP; p.set(0, .1 + (AT.y - .1) * (1.75 * u - .75 * u * u), lerp(-3.4, AT.z, u)); }
  return p;
}
const head = new T.Vector3(), tmp = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
root.STAGE = {
  players(n) { count = n; while (lanes.length < n) lanes.push(lane()); lanes.forEach((l, i) => { l.g.visible = i < n; l.g.position.x = (i - (n - 1) / 2) * (n > 2 ? 1.75 : 2.6); }); },
  turn(i, q) { const l = lanes[i]; if (l) l.to.copy(tmp.setFromAxisAngle(UP, -l.yaw)).multiply(TURN).multiply(tmp.set(q[0], q[1], q[2], q[3])); },
  // Which way the racket points, in degrees round to the left from north. aim() makes that way 'at the TV'.
  heading(q) { const v = new T.Vector3(0, 1, 0).applyQuaternion(tmp.set(q[0], q[1], q[2], q[3])); return Math.atan2(-v.x, v.y) * 180 / PI; },
  aim(i, q) { if (lanes[i]) lanes[i].yaw = this.heading(q) * PI / 180; },
  serve(beats) { for (const l of lanes) { l.beats = beats; l.hit = null; } },
  // aim: -1 to the left, 1 to the right. Left out, the ball goes anywhere.
  hit(i, beat, power, best, aim) { const l = lanes[i]; if (!l) return; l.hit = { beat, t: performance.now(), power, x: aim == null ? (Math.random() - .5) * 5 : aim * 4.6, from: l.ball.visible ? l.ball.position.clone() : AT.clone() }; l.popT = performance.now(); l.pop.material.color.set(best ? 0xffd23c : 0xffffff); },
  stop() { for (const l of lanes) { l.beats = []; l.hit = null; } }
};
function draw() {
  requestAnimationFrame(draw); const t = performance.now(), n = max(1, count);
  cam.position.set(0, 2.15, 5.6 + max(0, n - 2) * 1.15); cam.lookAt(0, 1.35, -3); cam.updateProjectionMatrix();
  lanes.forEach((l, i) => {
    if (i >= count) return; l.r.quaternion.slerp(l.to, .75);
    const next = l.beats.find(b => t < b + 260 && !(l.hit && l.hit.beat === b)), gone = l.hit && t - l.hit.t < 800 ? l.hit : null; l.ball.visible = false; l.ring.visible = false;
    if (gone) { const u = (t - gone.t) / 800; l.ball.visible = true; l.ball.position.set(lerp(gone.from.x, gone.x, u), gone.from.y + 4 * (1 + gone.power) * u * (1 - u) - u * .9, lerp(gone.from.z, -17, u)); }
    else if (next != null && next - t < FLY) { const left = next - t; l.ball.visible = true; if (left >= 0) path(left, l.ball.position); else l.ball.position.set(0, AT.y - .3 * (-left / 260), AT.z + 3 * (-left / 260)); if (left < 700 && left > -80) { l.ring.visible = true; l.ring.scale.setScalar(1 + max(0, left) / 210); l.ring.material.opacity = min(1, (700 - left) / 200); } }
    // The strings meet the ball: as it arrives, the hand moves to wherever puts the middle of the strings on it.
    head.set(0, .66, 0).applyQuaternion(l.r.quaternion); const near = next != null && next - t < 500 || gone && t - gone.t < 350 ? 1 : 0; l.near = lerp(l.near || 0, near, .18); l.r.position.set(lerp(0, AT.x - head.x, l.near), lerp(.95, AT.y - head.y, l.near), lerp(.7, AT.z - head.z, l.near));
    const u = (t - l.popT) / 320; l.pop.visible = u < 1; if (u < 1) { l.pop.scale.setScalar(.15 + .75 * (1 - (1 - u) ** 3)); l.pop.material.opacity = 1 - u; }
  });
  rd.render(sc, cam);
}
requestAnimationFrame(draw);
})(globalThis);
