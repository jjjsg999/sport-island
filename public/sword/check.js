// check.js: the sword check, on one phone and with no TV. Does the phone still know where it points after a lot of slashing, and does it read cuts and blocks?
{
const $ = i => document.getElementById(i), now = () => performance.now(), { min, max, abs, hypot, round, random: Q } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, T = THREE, { turn, wrap, WAYS } = swordMaths, sign = v => (v > 0 ? '+' : '') + v, one = v => round(v * 10) / 10;
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }, ask = new URLSearchParams(location.search);
const CUTS = [-90, 0, 180, 90, -135, -45, 45, 135], BLOCKS = [[0, 'Hold the sword level'], [90, 'Hold the sword upright'], [45, 'Lean the tip to the right'], [135, 'Lean the tip to the left']], FREE = 15;
const steps = [['point', 0], ...CUTS.map(a => ['cut', a]), ['point', 1], ...BLOCKS.map(b => ['block', b]), ['free'], ['point', 2]];
const R = swordReader(); let at = -1, step = null, since = 0, armed = false, first = null, got = [], done = false, q = null, motion = 0, spin = 0, topSpin = 0, calm = 0, looking = false, thumb = new Set(), lifts = 0, log = null, wake = null, startAt = 0, slashed = 0;
const fresh = () => ({ points: [], cuts: [], blocks: [], free: [], extra: 0 }), buf = [], gaps = []; log = fresh();

/* ---- drawing ---- */
const rd = new T.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance' }); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.toneMapping = T.CustomToneMapping; let pr = min(2, devicePixelRatio || 1), shake = 0; const cam = new T.PerspectiveCamera(50, 1, .1, 1100);
function size() { const w = innerWidth, h = innerHeight, tall = h > w; rd.setPixelRatio(pr); rd.setSize(w, h, false); cam.aspect = w / h; cam.fov = tall ? 58 : 50; cam.updateProjectionMatrix(); cam.position.set(0, 1.78, tall ? 2.7 : 2.55); cam.userData.a = new T.Vector3(0, tall ? 1.16 : 1.5, -1); } addEventListener('resize', size); size();
ARENA.go(ask.get('time') || store('sw.time')); const label = () => $('look').textContent = ARENA.LOOKS[ARENA.look] + ' ›'; label(); $('look').onclick = () => { const k = Object.keys(ARENA.LOOKS); ARENA.go(k[(k.indexOf(ARENA.look) + 1) % k.length]); store('sw.time', ARENA.look); label(); };

/* ---- sound ---- */
let ac = null, nb = null; const snd = {
  init() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older phones */ } try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Q() * 2 - 1; } } catch { ac = null; } },
  noise(f, e, q, d, v, a = .003) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(ac.destination); s.start(t, Q() * .4); s.stop(t + a + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); },
  cut(s) { this.noise(900 + s * 900, 2600 + s * 1600, 1.1, .14, .5 + s * .4, .02); }, knock(s = 1) { this.tone(430, 250, .1, .7 * s, 'triangle'); this.tone(980, 760, .045, .3 * s, 'square'); this.noise(1500, 700, 1.2, .06, .8 * s); }, drum() { this.tone(128, 58, .5, 1); this.noise(220, 90, .7, .2, .7); }, block() { this.tone(760, 720, .16, .35, 'triangle'); this.tone(1530, 1490, .12, .16, 'triangle'); this.noise(2400, 1600, 2, .07, .5); }, call() { this.tone(660, 655, .12, .22, 'triangle'); }, good() { [784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, f * .995, .25, .18, 'triangle'), i * 85)); }, off() { this.tone(330, 290, .22, .2, 'triangle'); } };

/* ---- the steps ---- */
const words = t => { $('do').textContent = t; $('do').hidden = !t; }, say = (t, good) => { const e = $('say'); e.textContent = t; e.className = 'edge' + (good ? ' good' : ''); if (t) { void e.offsetWidth; e.classList.add('go'); } }, arrow = (a, col = '#c22d20') => { $('arrow').hidden = a == null; if (a != null) { $('ar').setAttribute('transform', `rotate(${-a})`); $('ar').setAttribute('fill', col); $('arrow').classList.remove('in'); void $('arrow').offsetWidth; $('arrow').classList.add('in'); } };
const dots = () => $('dots').replaceChildren(...['point', 'cut', 'point', 'block', 'free', 'point'].map((k, i) => { const d = document.createElement('i'), part = step ? { point: [0, 2, 5][step[1]], cut: 1, block: 3, free: 4 }[step[0]] : 6; d.className = i < part ? 'on' : i === part ? 'now' : ''; return d; }));
function go(n) {
  at = n; step = steps[n] || null; since = now(); armed = done = false; first = null; got = []; lifts = 0; replay = null; say(''); arrow(null); ARENA.ghost(null); $('aim').hidden = $('clock').hidden = true; dots(); if (!step) { finish(); return; }
  const [k, a] = step;
  if (k === 'point') { words(a === 0 ? 'Pick something straight ahead, like a door handle.\nPoint the top of the phone at it.' : 'Stand where you started.\nPoint at the same thing again.'); $('aim').hidden = false; }
  if (k === 'cut') { words('Slash along the arrow'); arrow(a); }
  if (k === 'block') { words(`${a[1]},\nwith your thumb on the screen`); ARENA.ghost(a[0]); }
  if (k === 'free') { words('Slash hard and often,\nuntil the drum'); $('clock').hidden = false; $('clock').textContent = FREE; }
}
$('aim').onclick = () => { if (done || !q || !step || step[0] !== 'point') return; const last = buf.filter(b => now() - b.t < 350); if (last.length > 4 && spin > 70) { words('Hold still, then tap'); return; }
  const yaw = last.length ? R.heading(last[0].q) + last.reduce((s, b) => s + wrap(R.heading(b.q) - R.heading(last[0].q)), 0) / last.length : R.heading(q), p0 = log.points[0]; log.points[step[1]] = { yaw, t: now(), n: slashed }; done = true; $('aim').hidden = true; snd.good(); if (step[1] === 0) { R.point(q); startAt = now(); say('Got it', true); } else { const off = one(wrap(yaw - (p0 ? p0.yaw : yaw))); say(abs(off) < 1 ? 'Spot on' : `${abs(off)}° off`, abs(off) < 12); } setTimeout(() => go(at + 1), step[1] ? 1500 : 900); };
$('skip').onclick = () => { if (step) go(at + 1); };
const count = (id, v) => { v ? thumb.add(id) : thumb.delete(id); };
addEventListener('pointerdown', e => { if (e.target.closest('button,textarea')) return; count(e.pointerId, true); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (thumb.has(e.pointerId)) { count(e.pointerId, false); if (step && step[0] === 'block' && !done) lifts++; } }); addEventListener('contextmenu', e => e.preventDefault());

/* ---- each reading from the phone ---- */
let lastO = 0, replay = null, held = 0;
addEventListener('deviceorientation', e => {
  if (e.alpha == null && e.beta == null) return; const t = now(), dt = lastO ? min(200, t - lastO) : 16; if (lastO && dt < 200) { gaps.push(dt); if (gaps.length > 200) gaps.shift(); } lastO = t; q = swingMaths.quat(e.alpha || 0, e.beta, e.gamma); buf.push({ t, q }); while (t - buf[0].t > 2600) buf.shift();
  const up = turn(q, [0, 1, 0])[2], out = turn(q, [0, 0, 1])[2]; looking = up > -.2 && out > .02; calm = R.now.v < 70 ? calm + dt : 0; const found = R.orient(t, q); if (!step) return;
  if (step[0] === 'cut' && !armed && !done && looking && calm > 260 && t - since > 450) { armed = true; R.look(q); snd.call(); }
  for (const f of found) {
    if (f.k === 'cut') slashed++;
    if (step[0] === 'cut' && armed && !done) { if (f.k === 'cut' && !first) { first = { ...f, wait: round(t - since) }; const s = clamp((f.peak - 400) / 900, 0, 1); snd.cut(s); snd.knock(.5 + s * .5); ARENA.hit(f.angle, .7 + s * .6); shake = .4 + s * .5; arrow(null); words(''); setTimeout(judge, 620); } if (f.k === 'stroke') got.push(f); }
    if (step[0] === 'free' && armed && !done && f.k === 'cut') { const s = clamp((f.peak - 400) / 900, 0, 1); log.free.push(f); snd.cut(s); snd.knock(.4 + s * .6); ARENA.hit(f.angle, .6 + s * .7); shake = .3 + s * .5; } if (step[0] === 'free' && f.k === 'stroke' && f.read === 'home') log.extra++;
  }
  if (step[0] === 'free' && !armed && !done && looking && calm > 200 && t - since > 700) { armed = true; since = t; snd.drum(); }
  if (step[0] === 'block' && !done) { const l = R.line(q), want = step[1][0], off = min(abs(l.angle - want), 180 - abs(l.angle - want)), near = l.across > .6 && off < 22; { const p = R.now.p, a = want * Math.PI / 180; ARENA.ghost(want, near, p[0] * Math.cos(a) + p[1] * Math.sin(a) < 0 ? -1 : 1); } held = near && thumb.size && R.now.v < 90 ? held + dt : 0; if (held > 240) { done = true; held = 0; log.blocks.push({ want, angle: round(l.angle), across: round(l.across * 100) / 100, ms: round(t - since), lifts }); snd.block(); shake = .5; ARENA.ghost(null); words(''); say('Blocked!', true); setTimeout(() => go(at + 1), 1100); } }
});
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.alpha == null) return; motion++; const v = hypot(r.alpha, r.beta, r.gamma); spin = spin * .6 + v * .4; topSpin = max(topSpin, v); });
function judge() { if (!first || !step || step[0] !== 'cut') return; const want = step[1], off = wrap(first.angle - want), best = got.reduce((a, b) => b.peak > (a ? a.peak : 0) ? b : a, null); log.cuts.push({ want, off, ...first, best, others: got.length }); done = true; // play it again, slowly, once the player looks
  const from = first.t - first.took - 120, to = first.t + 230, frames = buf.filter(b => b.t >= from && b.t <= to).map(b => ({ t: b.t - from, q: b.q })); replay = { frames, hit: first.t - from, at: -1, wait: now(), len: to - from, ok: abs(off) <= 30, told: false }; }

/* ---- every frame ---- */
const qa = new T.Quaternion(), qb = new T.Quaternion(), cur = new T.Quaternion(); let last = 0, slow = 0, fps = 0, tipWas = null, guard = 0;
function hold(qt, dt, trace) { const x = R.see(turn(qt, [1, 0, 0])), y = R.see(turn(qt, [0, 1, 0])), z = R.see(turn(qt, [0, 0, 1])), v = tipWas ? hypot(y[0] - tipWas[0], y[1] - tipWas[1], y[2] - tipWas[2]) / max(.004, dt) * 57 : 0; tipWas = y; guard += ((step && step[0] === 'block' ? 1 : 0) - guard) * min(1, dt * 8); ARENA.hold(x, y, z, guard); ARENA.trace(trace ? v : 0); }
function frame(t, dt) {
  if (replay && replay.at < 0 && (looking && calm > 60 || now() - replay.wait > 1500)) { replay.at = 0; ARENA.clear(); tipWas = null; }
  if (replay && replay.at >= 0 && replay.frames.length > 1) { // a third of the real speed
    const was = replay.at; replay.at += dt * 1000 * .34; const f = replay.frames; let i = f.findIndex(k => k.t > replay.at); if (i < 0) i = f.length - 1; i = max(1, i); const a = f[i - 1], b = f[i], u = clamp((replay.at - a.t) / max(1, b.t - a.t), 0, 1); qa.fromArray(a.q); qb.fromArray(b.q); cur.copy(qa).slerp(qb, u); hold(cur.toArray(), dt * .34, true);
    if (was < replay.hit && replay.at >= replay.hit && first) { const s = clamp((first.peak - 400) / 900, 0, 1); ARENA.hit(first.angle, .8 + s * .5); snd.knock(.8); shake = .5; } if (!replay.told && replay.at > replay.hit) { replay.told = true; if (replay.ok) { say('Clean hit!', true); setTimeout(() => snd.good(), 160); } else { say('Went ' + first.way.replace('-', ' '), false); snd.off(); } }
    if (replay.at > replay.len + 260) { const n = at + 1; replay = null; ARENA.clear(); go(n); }
  } else if (replay && replay.at >= 0) { const n = at + 1; replay = null; go(n); }
  else if (q) hold(q, dt, !!step); else hold([.42, 0, .12, .9], dt, false);
  if (step && step[0] === 'free' && !done) { const left = armed ? FREE - (now() - since) / 1000 : FREE; $('clock').textContent = max(0, Math.ceil(left)); if (armed && left <= 0) { done = true; $('clock').hidden = true; words(''); snd.drum(); say(`${log.free.length} cuts!`, true); setTimeout(() => go(at + 1), 1600); } }
  shake = max(0, shake - dt * 2.6); cam.lookAt(cam.userData.a); if (shake) { cam.rotation.z += (Q() - .5) * shake * .012; cam.rotation.x += (Q() - .5) * shake * .012; } ARENA.step(t, dt); rd.toneMappingExposure = (globalThis.EXPOSURE || 1) * .86; if (TEST.draw) rd.render(ARENA.scene, cam);
}
function loop(ms) { requestAnimationFrame(loop); const t = ms / 1000, dt = min(.05, t - last || .016); last = t; if (document.hidden) return; fps = fps ? fps * .97 + .03 / dt : 1 / dt; slow = max(0, slow + (dt > .026 ? 1 : -.5)); if (slow > 70 && pr > 1) { pr = max(1, pr - .5); size(); slow = 0; } frame(t, dt); }

/* ---- the results ---- */
function finish() {
  step = null; ARENA.ghost(null); $('top').hidden = true; $('end').hidden = false; const P = log.points, drift = i => P[0] && P[i] ? one(wrap(P[i].yaw - P[0].yaw)) : null, ok = log.cuts.filter(c => abs(c.off) <= 30).length, a = drift(1), b = drift(2), card = $('sum'); card.replaceChildren(...[`${ok} of ${CUTS.length} slashes read the right way`, `${log.blocks.length} of ${BLOCKS.length} blocks held`, `${log.free.length} cuts in ${FREE} seconds`, b != null ? `Pointing ${abs(b)}° off at the end` : a != null ? `Pointing ${abs(a)}° off after the slashes` : 'Pointing not measured'].map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
  const ua = navigator.userAgent, v = (ua.match(/Version\/([\d.]+)/) || ua.match(/Chrome\/(\d+)/) || [])[1] || '', who = /iPhone/.test(ua) ? 'iPhone, Safari ' + v : /Android/.test(ua) ? 'Android, Chrome ' + v : 'Browser ' + v, sec = i => P[0] && P[i] ? round((P[i].t - P[0].t) / 1000) : '?';
  $('rep').value = ['Sports Island sword check 1', `${who}, ${screen.width}x${screen.height}, ${motion > 5 ? 'motion' : 'no motion'}, readings every ${gaps.length ? round(gaps.reduce((x, y) => x + y, 0) / gaps.length) : '?'} ms, drawn at ${round(fps)} a second, ${ARENA.look}`, `Pointing off: ${a ?? '?'}° after ${sec(1)} s and ${P[1] ? P[1].n : '?'} cuts, ${b ?? '?'}° after ${sec(2)} s and ${P[2] ? P[2].n : '?'} cuts`, 'slash asked > read (off) | top speed, arc, ms, read after | waited | strongest movement | movements',
    ...log.cuts.map(c => `${swordMaths.name(c.want)} > ${c.way} (${sign(c.off)}) | ${c.peak} ${c.arc} ${c.took} ${c.after} | ${c.wait} | ${c.best ? c.best.way + ' ' + c.best.peak + ' ' + c.best.read : '-'} | ${c.others}`), 'block wanted > held, across, ms, thumb lifts', ...log.blocks.map(b => `${b.want} > ${b.angle} ${b.across} ${b.ms} ${b.lifts}`), `free: ${log.free.length} cuts, ${log.extra} coming home, own top speed ${round(topSpin)}`, log.free.slice(0, 40).map(c => `${c.angle}/${c.peak}`).join(' ')].join('\n'); $('copy').textContent = 'Copy results';
}
$('copy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText($('rep').value); } catch { $('rep').focus(); $('rep').select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('copy').textContent = ok ? 'Copied' : 'Press and hold the text to copy'; };
$('again').onclick = () => { log = fresh(); slashed = 0; topSpin = 0; $('end').hidden = true; $('top').hidden = false; go(0); };

/* ---- starting ---- */
const okay = async K => { try { return typeof K !== 'undefined' && K.requestPermission ? await K.requestPermission() : 'granted'; } catch { return 'denied'; } }, awake = async () => { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } };
$('start').onclick = async () => { snd.init(); $('start').disabled = true; await Promise.all([okay(window.DeviceMotionEvent), okay(window.DeviceOrientationEvent)]); awake(); $('msg').textContent = 'Checking the motion sensor…'; q = null; await new Promise(r => setTimeout(r, 700)); if (!q) { $('start').disabled = false; $('msg').textContent = 'No motion readings. Close this page, open the link again and allow motion.'; return; } $('hello').hidden = true; $('top').hidden = false; snd.drum(); go(0); }; $('start').disabled = false; $('start').textContent = 'Start';
document.addEventListener('visibilitychange', () => { if (!document.hidden && step) { awake(); snd.init(); } });
// For the tests, and for taking pictures of the arena.
globalThis.TEST = { draw: true, get step() { return step; }, get armed() { return armed; }, get done() { return done; }, get log() { return log; }, frame, pose(k) { $('hello').hidden = true; $('top').hidden = true; const S = { guard: [[1, 0, 0], [-.3, .86, .42], .9], slash: null }; const up = (y, t) => { const Y = new T.Vector3(...y).normalize(), X = new T.Vector3(0, 0, 1).cross(Y).negate().normalize(), Z = new T.Vector3().crossVectors(X, Y); ARENA.hold(X.toArray(), Y.toArray(), Z.toArray()); ARENA.trace(t); }; ARENA.clear(); step = null; const g = globalThis.requestAnimationFrame; if (k === 'slash') { for (let i = 0; i <= 16; i++) { const a = 2.5 - i * .115; up([Math.cos(a) * .9, Math.sin(a) * .85, .62], 700); } ARENA.hit(-35, 1); ARENA.step(3, .05); ARENA.step(3.03, .03); } else up([-.42, .8, .5], 0); cam.lookAt(cam.userData.a); rd.toneMappingExposure = (globalThis.EXPOSURE || 1) * .86; rd.render(ARENA.scene, cam); } };
if (!ask.has('still')) requestAnimationFrame(loop);
}
