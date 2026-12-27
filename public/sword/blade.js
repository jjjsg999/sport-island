// blade.js: the sword. A broad, flat, single-edged blade of light with a slanted tip, on a dark handle whose windows are lit like a tower block at night.
// Our own design. It lies along y: the hand is at 0, the blade runs from .15 to 1, and the cutting edge is on the +x side.
(function (root) {
'use strict';
const T = THREE, HALF = .047, FROM = .15, TO = 1, all = [];
// The colours to choose from. Two people never have the same one.
root.BLADES = { blue: ['Blue', '#4fbdff'], green: ['Green', '#2fe06a'], yellow: ['Yellow', '#ffd01f'], red: ['Red', '#ff3a30'] };
const flat = (() => { const s = new T.Shape(); s.moveTo(-HALF * .72, FROM); s.lineTo(HALF * .72, FROM); s.lineTo(HALF, FROM + .035); s.lineTo(HALF, TO - .115); s.quadraticCurveTo(HALF * .8, TO - .05, -HALF, TO); s.lineTo(-HALF, FROM + .035); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .011, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -.004); return g; })();
const NOISE = 'float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }';
// The windows on the handle: two columns on each of its eight sides, most of them lit.
const windows = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let f = 0; f < 8; f++) for (let y = 0; y < 11; y++) for (let x = 0; x < 2; x++) { const v = R(); if (v < .3) continue; const l = 120 + v * 135 | 0; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(f * 32 + 6 + x * 11, y * 23 + 6, 9, 13); } const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; })();
root.bladeFor = function (color) {
  const g = new T.Group(), c = new T.Color(color), u = { c: { value: c }, t: { value: 0 }, on: { value: 0 } }, add = (geo, m, y = 0) => { const o = new T.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  const light = add(flat, new T.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 c; uniform float t, on; varying vec3 p; ${NOISE}
    void main(){ float x = p.x / ${HALF.toFixed(3)}, y = (p.y - ${FROM.toFixed(2)}) / ${(TO - FROM).toFixed(2)}; float flow = n(vec2(x * 1.3, y * 7. - t * 2.2)) * .6 + n(vec2(x * 3. + 4., y * 19. - t * 4.)) * .4;
      vec3 body = mix(c, vec3(1.), .1 + .34 * flow * flow + .12 * on); body = mix(body, c * .7, smoothstep(-.38, -.62, x) * .7); // the back of the blade is deeper in colour
      float edge = smoothstep(.62, .86, x), groove = smoothstep(.075, .03, abs(x + .4)) * smoothstep(.9, .8, y); body = mix(body, vec3(1.), max(edge * .96, groove * .85)); body = mix(body, vec3(1.), exp(-y * 16.) * .8); gl_FragColor = vec4(body, 1.);
      #include <colorspace_fragment>
    }` })); light.renderOrder = 3;
  // The glow always faces the camera, however the blade is turned. It tints what is behind it, so it shows on a bright wall as well as in the dark.
  const halo = add(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, toneMapped: false, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: `varying vec2 q; varying float s; void main(){ vec4 a = modelViewMatrix * vec4(0., ${FROM.toFixed(2)}, 0., 1.), b = modelViewMatrix * vec4(0., ${TO.toFixed(2)}, 0., 1.); vec3 d = b.xyz - a.xyz, w = normalize(cross(d, a.xyz)); float l = length(d); s = l; vec3 m = mix(a.xyz, b.xyz, .5) + d / l * position.y * (l * .5 + .3) + w * position.x * .3; q = vec2(position.x * .3, position.y * (l * .5 + .3)); gl_Position = projectionMatrix * vec4(m, 1.); }`,
    fragmentShader: `uniform vec3 c; uniform float t, on; varying vec2 q; varying float s; void main(){ float d = length(vec2(q.x, max(0., abs(q.y) - s * .5 + .05))); float near = exp(-max(0., d - .03) * 26.), wide = exp(-d * 11.) * smoothstep(.3, .1, d); float a = (near * .62 + wide * .3) * (1. + .3 * on) * (.96 + .04 * sin(t * 23.)); vec3 k = mix(c, vec3(1.), near * .1); gl_FragColor = vec4(k * a, a * .62);
      #include <colorspace_fragment>
    }` })); halo.frustumCulled = false; halo.renderOrder = 5; g.userData.halo = halo;
  // the handle, the guard with its corners turned up like eaves, and a lit ring at each end
  const steel = new T.MeshPhongMaterial({ color: 0x2c333b, shininess: 70, specular: 0x8d9aa6, flatShading: true }), lit = new T.MeshBasicMaterial({ color: c.clone().lerp(new T.Color(0xffffff), .45), toneMapped: false });
  add(new T.CylinderGeometry(.0235, .0265, .235, 8), new T.MeshPhongMaterial({ color: 0x232930, shininess: 60, specular: 0x77838e, emissive: c.clone().lerp(new T.Color(0xffffff), .35), emissiveMap: windows, emissiveIntensity: 1 }), -.03); add(new T.CylinderGeometry(.031, .026, .03, 8), steel, .098); add(new T.LatheGeometry([[0, .118], [.045, .112], [.074, .127], [.078, .135], [.044, .128], [0, .134]].map(q => new T.Vector2(...q)), 8), steel); add(new T.CylinderGeometry(.036, .04, .026, 8), steel, .142); add(new T.CylinderGeometry(.0385, .0385, .006, 8), lit, .152); add(new T.CylinderGeometry(.0285, .021, .036, 8), steel, -.164); add(new T.CylinderGeometry(.0275, .0275, .006, 8), lit, -.144);
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = false; }); const lamp = new T.PointLight(c, 1.5, 3.2, 1.6); lamp.position.y = .6; g.add(lamp); let on = 0;
  return { g, lamp, color: c, step(t, dt, guard) { on += ((guard ? 1 : 0) - on) * Math.min(1, dt * 14); u.t.value = t; u.on.value = on; light.scale.set(1 + on * .12, 1, 1); }, free() { g.traverse(o => { if (o.isMesh) { if (o.geometry !== flat) o.geometry.dispose(); o.material.dispose(); } }); } };
};
})(globalThis);
