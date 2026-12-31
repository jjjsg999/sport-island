// putts.js: the putting play test, on one phone and with no TV. It runs the game's own golf screen (pad.js), so what is read here is what the game reads.
// Beside it runs the reader that is on the main address now, on the same motion, to see which putts that one would have lost.
{
const $ = i => document.getElementById(i), now = () => performance.now(), { min, max, abs, hypot, round, exp, random: Q } = Math, lerp = (a, b, t) => a + (b - a) * t, T = THREE, one = v => round(v * 10) / 10, sign = v => (v > 0 ? '+' : '') + v;
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
// Eight putts the way they come, and four with a stop at the top of the backswing, which is where the game used to lose them.
const PLAN = [[5], [2], [10], [3], [7], [2], [5], [10], [5, 1], [2, 1], [10, 1], [3, 1]], LIVE = clubReader({ putt: true, top: 0 });
let stage = 'hello', left = store('si.left') === '1', motion = false, moved = 0, wake = null, n = 0, list = [], shot = null, target = null, q = null, lastO = 0, spin = 0, calm = 0, looking = false, began = 0, asked = 0, live = null, seen = [], hadHome = false, wasHeld = false;
const raw = [];

/* ---- drawing ---- */
const rd = new T.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance' }); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.toneMapping = T.CustomToneMapping; let pr = min(2, devicePixelRatio || 1); const cam = new T.PerspectiveCamera(58, 1, .05, 1400), eye = new T.Vector3(3.2, 2.6, 7), at = new T.Vector3(-1, 1.5, -20), E = new T.Vector3(), A = new T.Vector3();
function size() { const w = innerWidth, h = innerHeight; rd.setPixelRatio(pr); rd.setSize(w, h, false); cam.aspect = w / h; cam.fov = h > w ? 58 : 44; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

/* ---- sound ---- */
let ac = null, nb = null; const snd = {
  init() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older phones */ } try { ac = ac || new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Q() * 2 - 1; } } catch { ac = null; } },
  noise(f, q, d, v) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(ac.destination); s.start(t, Q() * .4); s.stop(t + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); },
  whoosh() { this.noise(1100, 1.1, .2, .3); }, cup() { [0, 70, 125, 165].forEach((d, i) => setTimeout(() => this.tone(520 - i * 40, 330, .07, .5 - i * .09, 'triangle'), d)); }, good() { [660, 880, 1175].forEach((f, i) => setTimeout(() => this.tone(f, f * .995, .3, .16, 'triangle'), i * 90)); }
};

/* ---- the game's golf screen, with this page in the place of the TV ---- */
const mark = k => seen.push([round(now()), k]);
const pad = golfPad({ $, now, store: (k, v) => k === 'sg.full' ? '620' : store(k, v), snd, flash() {}, sure: hear, fast() {}, fresh: () => 15, motion: () => motion, left: () => left });
function hear(m) {
  if (stage !== 'aim' && stage !== 'swung') return;
  if (m.k === 'set') mark('chime'); else if (m.k === 'practice') mark('practice');
  else if (m.k === 'strike' && stage === 'aim') { mark('hit'); stage = 'swung'; shot = { speed: m.speed, start: 0, back: 0, peak: 0, struck: now() }; pad.set(undefined); $('play').hidden = true; setTimeout(roll, 620); }
  else if (m.k === 'shot' && shot) Object.assign(shot, { speed: m.speed, start: m.start || 0, back: m.back, peak: m.peak, full: true });
}
const need = () => GOLF.pace(PLAN[n][0] + .35);
function aim(again) {
  const [d, stop] = PLAN[n]; stage = 'aim'; shot = live = null; seen = []; began = now(); if (!again) asked = now(); target = RANGE.hole(d); RANGE.putt(true); RANGE.mark(0, 0, false); $('read').hidden = true; $('play').hidden = false;
  const [i, b, s] = $('ask').children; i.textContent = `${n + 1} of ${PLAN.length}`; b.textContent = `Putt, ${d} m`; s.textContent = again || (stop ? 'This time, stop for a moment\nat the top. Then swing through' : 'Just as you do in the game'); $('ask').className = stop && !again ? 'stop' : '';
  pad.set(undefined); pad.set({ n: n + 1 + list.length * 100, club: 'putter', name: 'Putter', far: d, need: need(), putt: true, real: false, swap: false, how: '' }); LIVE.set({ putt: true, hand: left ? -1 : 1 }); LIVE.forget(); $('miss').disabled = true;
}
function roll() { const [x, z] = target.from; shot.f = GOLF.putt({ speed: shot.speed, start: shot.start, x, z, hole: target.hole, ground: () => ({ y: 0, sx: 0, sz: 0, kind: 'green' }), help: .05, given: .45 }); shot.at = 0; shot.going = false; shot.hit = 0; shot.wait = now(); stage = 'flight'; }
function done() {
  stage = 'read'; const f = shot.f, long = f.total - PLAN[n][0]; $('was').textContent = f.holed ? 'In the hole!' : f.given ? 'Close enough: in!' : `${f.left < .95 ? round(f.left * 100) + ' cm' : one(f.left) + ' m'} ${abs(long) > .2 ? long > 0 ? 'past' : 'short' : 'away'}`; $('how').textContent = `It rolled ${one(f.total)} m. How was that for your stroke?`; $('read').hidden = false;
}
// How long the club stood still away from the ball, between the last chime and the hit: read back from the motion itself.
function stood(ball) { const c = seen.filter(([t, k]) => k === 'chime' && t < ball).pop(), l = raw.filter(p => p.t > max(ball - 9000, c ? c[0] : 0) && p.t <= ball), a = p => clubMaths.turn(p.q, [0, 1, 0]); if (l.length < 9) return 0; const b = a(l[l.length - 1]); let best = 0, from = 0; for (let i = 6; i < l.length; i++) { const slow = clubMaths.apart(a(l[i]), a(l[i - 6])) / max(8, l[i].t - l[i - 6].t) * 1000 < 7, off = clubMaths.apart(a(l[i]), b) > 5; if (slow && off) { from = from || l[i - 6].t; best = max(best, l[i].t - from); } else from = 0; } return round(best); }
function keep(o) {
  const ball = o.missed ? now() : shot.struck, C = clubTrace, times = o.missed ? C.MISS : C.LONG, l = raw.filter(p => p.t > ball + times[0] - 200 && p.t < ball + 700), near = l.length ? l : raw.slice(-2);
  list.push({ n, ...o, d: PLAN[n][0], stop: !!PLAN[n][1], back: shot ? shot.back : 0, peak: shot ? shot.peak : 0, speed: shot ? shot.speed : 0, end: !shot ? '-' : shot.f.holed ? 'in' : shot.f.given ? 'given' : one(shot.f.total), live, stood: o.missed ? 0 : stood(ball), after: round((ball - began) / 100) / 10, seen: seen.slice(-14).map(([t, k]) => `${k} ${one((t - ball) / 1000)}`).join(', '), text: near.length > 1 ? C.pack(near, ball, near[0].q, times) : '' });
}
$('read').onclick = e => { const b = e.target.closest('[data-f]'); if (!b || stage !== 'read') return; keep({ felt: b.dataset.f }); n++; n < PLAN.length ? aim() : finish(); };
$('self').onclick = () => { if (stage !== 'read') return; keep({ early: true }); aim('Once more, please'); };
$('miss').onclick = () => { if (stage !== 'aim') return; keep({ missed: true }); aim('Noted. Try that one again'); };

/* ---- the results ---- */
const whose = () => { const ua = navigator.userAgent, v = (ua.match(/Version\/([\d.]+)/) || ua.match(/Chrome\/(\d+)/) || [])[1] || ''; return `${/iPhone/.test(ua) ? 'iPhone, Safari ' : /Android/.test(ua) ? 'Android, Chrome ' : 'Browser '}${v}, ${left ? 'left' : 'right'}-handed`; };
function report() { const tag = list.map((x, i) => { const k = list.slice(0, i).filter(y => y.n === x.n).length; return `${x.n + 1}${k ? '.' + (k + 1) : ''}`; }); return ['Sports Island putting play test 1', whose(), 'putt | how far back, top speed, stood still ms | speed | end | felt | live version | what happened, s from the ball', ...list.map((x, i) => `${tag[i]}: ${x.d} m${x.stop ? ' with a stop' : ''} | ${x.back}, ${x.peak}, ${x.stood} | ${(+x.speed).toFixed(2)} | ${x.end} | ${x.missed ? 'NOT READ' : x.early ? 'TOO EARLY' : x.felt} | ${x.live || 'lost'} | ${x.seen}`), 'motion:', ...list.map((x, i) => `${tag[i]}${x.missed ? '!' : ''} ${x.text}`)].join('\n'); }
function finish() {
  stage = 'end'; $('read').hidden = $('play').hidden = true; pad.set(undefined); $('end').hidden = false; const mine = list.filter(x => !x.early), got = mine.filter(x => !x.missed), old = mine.filter(x => x.live), felt = got.filter(x => x.felt === 'right').length;
  $('sum').textContent = `This version read ${got.length} of your ${mine.length} putts. The version in the live game would have read ${old.length}.\n${felt} of ${got.length} went as you meant.\n\nPlease copy the results and paste them into the chat. The long lines at the end are your strokes.`; $('rep').value = report(); $('copy').textContent = 'Copy results';
}
$('copy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText($('rep').value); } catch { $('rep').focus(); $('rep').select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('copy').textContent = ok ? 'Copied' : 'Press and hold the text to copy'; };
$('back').onclick = () => { $('end').hidden = true; $('hello').hidden = false; $('test').disabled = false; stage = 'hello'; };

/* ---- the phone's motion ---- */
addEventListener('deviceorientation', e => {
  if (e.alpha == null && e.beta == null) return; const w = now(), t = abs(w - e.timeStamp) < 120 && e.timeStamp > lastO ? e.timeStamp : w, dt = lastO ? min(200, t - lastO) : 16; lastO = t; q = swingMaths.quat(e.alpha || 0, e.beta, e.gamma); raw.push({ t, q }); while (t - raw[0].t > 12000) raw.shift();
  const up = clubMaths.turn(q, [0, 1, 0])[2], out = clubMaths.turn(q, [0, 0, 1])[2]; looking = up > -.12 && out > -.1; calm = spin < 60 ? calm + dt : 0; if (stage === 'aim') $('miss').disabled = !(looking && w - began > 2500);
  if (stage !== 'aim' && stage !== 'swung' && stage !== 'flight') return; pad.orient(e, q); const R = pad.R; if (R.held !== wasHeld) { wasHeld = R.held; mark(wasHeld ? 'thumb on' : 'thumb off'); LIVE.hold(wasHeld, t); }
  if (stage === 'aim' && hadHome && !R.home) LIVE.forget(); hadHome = !!R.home; const g = LIVE.orient(t, q); if (g && (g.k === 'hit' || g.k === 'whoosh') && !live) live = `${g.k === 'hit' ? 'read' : 'practice'} ${g.back}, ${g.peak}`; else if (g && g.k === 'shot' && live) live = `read ${g.back}, ${g.peak}`;
});
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.alpha == null) return; moved++; spin = spin * .6 + hypot(r.alpha, r.beta, r.gamma) * .4; pad.motion(r); });
addEventListener('contextmenu', e => e.preventDefault());

/* ---- starting ---- */
const hands = () => document.querySelectorAll('#hand button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.h === '1') === left)); hands(); $('hand').onclick = e => { const b = e.target.closest('button'); if (b) { left = b.dataset.h === '1'; store('si.left', left ? '1' : '0'); hands(); } };
const okay = async K => { try { return typeof K !== 'undefined' && K.requestPermission ? await K.requestPermission() : 'granted'; } catch { return 'denied'; } }, awake = async () => { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } };
$('test').onclick = async () => { snd.init(); $('test').disabled = true; await Promise.all([okay(window.DeviceMotionEvent), okay(window.DeviceOrientationEvent)]); awake(); moved = 0; $('msg').textContent = 'Checking the motion sensor…'; await new Promise(r => setTimeout(r, 700)); motion = moved > 5 && !!q; $('msg').textContent = motion ? '' : 'No motion readings. Close this page, open the link again and allow motion.'; if (!motion) { $('test').disabled = false; return; } $('hello').hidden = true; n = 0; list = []; aim(); };
$('test').textContent = `Start, ${PLAN.length} putts`; $('test').disabled = false; document.addEventListener('visibilitychange', () => { if (!document.hidden && stage !== 'hello') { awake(); snd.init(); } });

/* ---- every frame ---- */
let last = 0, slow = 0;
function frame(t, dt) {
  const x = target ? target.from[0] : 0, z = target ? target.from[1] : 0; let k = 4;
  if (stage === 'flight') {
    const f = shot.f, len = (f.path.length - 1) / 60; if (!shot.going && now() - shot.wait > 250 && (looking && spin < 110 && calm > 60 || now() - shot.wait > 2600)) shot.going = true; if (shot.going) shot.at += dt * 1.15;
    const i = min(f.path.length - 1, shot.at * 60 | 0), p = f.path[i], o = f.path[min(f.path.length - 1, i + 1)], u = min(1, max(0, shot.at * 60 - i)), P = [0, 1, 2].map(j => lerp(p[j], o[j], u)); while (f.hits[shot.hit] && f.hits[shot.hit][0] <= shot.at) { if (f.hits[shot.hit++][2] === 'hole') { snd.cup(); setTimeout(() => snd.good(), 260); } }
    E.set(x + (P[0] - x) * .5, 1.25, max(P[2], target.hole[1]) + 2.3); A.set(lerp(P[0], target.hole[0], .5), .05, lerp(P[2], target.hole[1], .5)); place(k, dt); RANGE.ball(P[0], P[1], P[2], cam); if (shot.at >= len + .35) done();
  } else if (stage === 'read') { const f = shot.f; E.set(f.x * .4 + x * .6, 1.25, f.z + 2.3); A.set(f.x, -.35, f.z - .8); place(3, dt); if (f.holed) RANGE.hide(); else RANGE.ball(f.x, .02, f.z, cam); }
  else { if (target && stage !== 'end') { E.set(x, 1.5, z + 2.5); A.set(x, 0, z - 1.5); } else { E.set(3.2, 2.6, 7); A.set(-1, 1.5, -20); } place(5, dt); RANGE.ball(x, .02, z, cam); }
  RANGE.trail(null); RANGE.step(t, at.x * .3 + eye.x * .7, eye.z - 4); if (TEST.draw) rd.render(RANGE.scene, cam);
}
function place(k, dt) { const s = 1 - exp(-dt * k); eye.lerp(E, s); at.lerp(A, s); cam.position.copy(eye); cam.lookAt(at); cam.updateMatrixWorld(); }
function loop(ms) { requestAnimationFrame(loop); const t = ms / 1000, dt = min(.05, t - last || .016); last = t; if (document.hidden) return; slow = max(0, slow + (dt > .026 ? 1 : -.5)); if (slow > 70 && pr > 1) { pr = max(1, pr - .5); size(); slow = 0; } frame(t, dt); }
globalThis.TEST = { draw: true, PLAN, pad, get stage() { return stage; }, get shot() { return shot; }, get list() { return list; }, get n() { return n; }, get live() { return live; }, report };
requestAnimationFrame(loop);
}
