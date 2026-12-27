// solo.js: the throw test, on one phone and with no TV. Line up, swing, then watch the ball and the pins on the phone itself.
{
const $ = i => document.getElementById(i), now = () => performance.now(), { min, max, abs, sin, exp, hypot, round, random: R } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, T = THREE;
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }, ask = new URLSearchParams(location.search), STILL = ask.has('still'), IDS = Object.keys(PLACES);
let stage = 'hello', left = store('sb.left') === '1', rails = store('sb.rails') === '1', motion = false, moved = 0, x = 0, standing = null, balls = [], play = null, show = 0, rack = 1, wake = null; const throws = [];
const det = throwDetector(), raw = []; // raw: where the phone was during the last few seconds
// The curve test: ten throws of a kind we ask for, so that what was read can be held against what was meant. Each one: which way the ball should curve, where it is lined up, and what the arm does.
// The first version always bowled from the middle, and so it missed that curves were taken away at the sides. This one starts from different places, and asks for gentle turns and for aiming to a side without any turn.
let drill = null; const SIDE = { straight: 'straight', left: 'right', right: 'left' }, PLAN = [['straight', 0, 'ahead'], ['straight', 0, 'right'], ['straight', 0, 'left'], ['left', .34, 'ahead'], ['left', .34, 'ahead', 'gentle'], ['left', 0, 'right'], ['left', .15, 'free'], ['right', -.34, 'ahead'], ['right', -.34, 'ahead', 'gentle'], ['right', 0, 'left']], asking = () => { const [want, at, arm, how] = PLAN[drill.n]; return left ? { want: SIDE[want], at: -at, arm: SIDE[arm] || arm, how } : { want, at, arm, how }; }, wanted = () => asking().want;
const NAMES = { straight: 'Straight', left: 'Curve left', right: 'Curve right' }, HOW = { ahead: 'Swing straight ahead', right: 'Swing a little to the right', left: 'Swing a little to the left', free: 'Swing any way you like' }, tellHow = q => `${HOW[q.arm]}${q.want === 'straight' ? ', without turning your wrist' : `, and turn your wrist ${q.how ? 'a little ' : ''}${q.want === 'left' ? 'anticlockwise' : 'clockwise'}`}`, readAs = s => abs(s) < .12 ? 'straight' : s < 0 ? 'left' : 'right', AIMS = { ahead: 'Straight ahead', right: 'No curve, aimed right', left: 'No curve, aimed left' }, called = (want, arm) => want === 'straight' ? AIMS[arm] || NAMES.straight : NAMES[want];
// Which way a throw set off. The second version of this test only looked at the curve, and called a ball that went straight ahead right although it had been aimed to the side.
const setOff = (angle, slack = .25) => { const d = angle * 180 / Math.PI; return abs(d) < slack ? 'ahead' : d < 0 ? 'left' : 'right'; };

/* ---- drawing ---- */
const cv = $('stage'), rd = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.toneMapping = T.CustomToneMapping;
const cam = new T.PerspectiveCamera(40, 1, .1, 900), eye = new T.Vector3(0, 1.5, 3), aimAt = new T.Vector3(0, .3, -9); let pr = min(2, devicePixelRatio || 1), tall = true;
function size() { const w = innerWidth, h = innerHeight; tall = h > w; rd.setPixelRatio(pr); rd.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
ALLEY.go(ask.get('place') || store('sb.place')); ALLEY.rails(rails);
// Three views: behind the ball, following it, and close to the pins.
function view(z, dt, snap) {
  const near = clamp((-z - 11.5) / 3.6, 0, 1), k = near * near * (3 - 2 * near), back = tall ? 3.1 : 3.5, E = [lerp(x * .55, 0, k), lerp(tall ? 1.52 : 1.5, tall ? 1.05 : 1.12, k), lerp(z + back, -BOWL.HEAD + (tall ? 3.7 : 3.1), k)], A = [lerp(x * .3, 0, k), lerp(tall ? .1 : 0, .16, k), lerp(z - (tall ? 9.5 : 6.5), -BOWL.HEAD - .45, k)], f = tall ? lerp(44, 42, k) : lerp(36, 33, k), s = snap ? 1 : 1 - exp(-dt * 9);
  eye.set(lerp(eye.x, E[0], s), lerp(eye.y, E[1], s), lerp(eye.z, E[2], s)); aimAt.set(lerp(aimAt.x, A[0], s), lerp(aimAt.y, A[1], s), lerp(aimAt.z, A[2], s)); cam.fov = lerp(cam.fov, f, s); cam.updateProjectionMatrix(); cam.position.copy(eye); if (shake > 0) { cam.position.x += (R() - .5) * shake * .06; cam.position.y += (R() - .5) * shake * .05; } cam.lookAt(aimAt);
}
let shake = 0;

/* ---- sound ---- */
let ac = null, nb = null, lane = null, tone = store('sb.sound') || 'heavy'; const out = () => lane ? lane.near : ac.destination;
const snd = {
  init() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older phones */ } try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } this.pick(tone); } catch { ac = null; } },
  pick(id) { tone = LANESOUND.STYLES[id] ? id : 'real'; store('sb.sound', tone); if (ac && (!lane || lane.id !== tone)) { if (lane) lane.close(); lane = LANESOUND.make(ac, tone); } },
  noise(f, q, d, v, a = .002) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(out()); s.start(t, R()); s.stop(t + a + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out()); o.start(t); o.stop(t + d + .02); },
  drop() { this.tone(120, 52, .2, 1, 'sine'); this.noise(260, .8, .16, .9); this.noise(900, 1, .05, .35); }, bump() { this.tone(180, 90, .1, .5); }, good() { [660, 880, 1175].forEach((f, i) => setTimeout(() => this.tone(f, f * .995, .3, .16, 'triangle'), i * 90)); }, best() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => { this.tone(f, f * .995, .5, .18, 'triangle'); this.tone(f * 2, f * 1.99, .35, .06); }, i * 85)); },
  roll(v, away) { if (lane) lane.rumble(v, away); }, crash(r) { if (lane) lane.crash(r); }
};

/* ---- one ball ---- */
const quat = new T.Quaternion(), spin = new T.Quaternion(), ax = new T.Vector3();
function bowl(t) {
  const from = standing || undefined, r = BOWL.roll(BOWL.curve({ x, speed: t.speed, angle: t.angle, spin: t.spin, to: BOWL.facing(standing), rails }), from), turns = []; quat.identity(); for (const p of r.path) { ax.set(p[3], p[4], p[5]); const w = ax.length(); if (w > 1e-4) { spin.setFromAxisAngle(ax.divideScalar(w), w / 60); quat.premultiply(spin); } turns.push(quat.toArray()); }
  play = { r, t, turns, at: 0, hold: now(), going: false, hit: 0, bump: 0, last: quat.clone(), strike: r.down.length === 10 }; stage = 'roll'; hint('');
  throws.push({ ...t, x: round(x * 100) / 100, down: r.down.length, had: from ? from.length : 10, gutter: r.gutter, at: round(r.at * 100) / 100, entry: round(r.entry * 10) / 10, rails, log: det.log.filter(l => l[0] > t.t - 720 && l[0] < t.t + 130).filter((l, i) => i % 2 === 0).map(l => round(l[1] / 10)) });
}
const nq = new T.Quaternion(), nr = new T.Quaternion();
function pose(s) { // s: seconds since the ball began to roll
  const { r, turns } = play, i = s * 60, n = r.path.length; let z;
  if (i < n - 1) { const a = i | 0, u = i - a, p = r.path[a], q = r.path[a + 1]; ALLEY.setBall([lerp(p[0], q[0], u), lerp(p[1], q[1], u), z = lerp(p[2], q[2], u)], turns[a]); pinsStand(r.spots); }
  else if (r.gutter) { const p = r.path[n - 1]; z = p[2]; ALLEY.setBall(null); pinsStand(r.spots); }
  else { const f = min(i - n + 1, r.frames.length - 1), a = f | 0, b = min(a + 1, r.frames.length - 1), u = f - a, B = r.ball[a], C = r.ball[b]; nq.set(B[3], B[4], B[5], B[6]).multiply(play.last); ALLEY.setBall([lerp(B[0], C[0], u), lerp(B[1], C[1], u), z = lerp(B[2], C[2], u)], nq.toArray()); const F = r.frames[a], G = r.frames[b]; for (let k = 0; k < 10; k++) { const j = r.spots.findIndex(q => q.i === k); if (j < 0) { ALLEY.setPin(k, null); continue; } const o = j * 7; nq.set(F[o + 3], F[o + 4], F[o + 5], F[o + 6]); nr.set(G[o + 3], G[o + 4], G[o + 5], G[o + 6]); nq.slerp(nr, u); ALLEY.setPin(k, [lerp(F[o], G[o], u), lerp(F[o + 1], G[o + 1], u), lerp(F[o + 2], G[o + 2], u)], nq.toArray()); } }
  return z;
}
function pinsStand(list, drop = 0) { for (let k = 0; k < 10; k++) { const q = list.find(p => p.i === k); ALLEY.setPin(k, q ? [q.x, BOWL.PIN.middle + drop, q.z] : null); } }
const fresh = () => BOWL.SPOTS.map((s, i) => ({ i, ...s }));
function settle() {
  if (drill) { judged(); return; }
  const { r, t } = play, n = r.down.length, before = BOWL.score(balls); balls.push(n); const s = BOWL.score(balls), first = before.ball === 0 || r.spots.length === 10, all = r.left.length === 0; stage = 'show'; show = now(); board();
  say(all && first ? 'Strike!' : all ? 'Spare!' : r.gutter ? 'Gutter' : String(n), all); all ? first ? snd.best() : snd.good() : 0; const c = t.spin || 0; $('more').hidden = false; $('more').firstElementChild.textContent = `${round(t.speed * 3.6)} km/h${abs(c) < .06 ? ', straight' : `, curving ${c < 0 ? 'left' : 'right'}`}`;
  standing = all || s.frame !== before.frame || s.over ? null : r.left;
}
// After each throw of the curve test: what was asked, what was read, and the way the ball went, seen from above.
function judged() {
  const { r, t } = play, ask = asking(), want = ask.want, got = readAs(t.spin || 0), way = setOff(t.angle || 0, ask.arm === 'ahead' && want !== 'straight' ? .7 : .25), ok = got === want && (ask.arm === 'free' || way === ask.arm), xs = r.path.map(p => p[0]), w = Math.round(abs(t.twist || 0)); stage = 'judge'; show = now(); say('');
  drill.now = { want, got, way, ok, t, x, ask, wide: xs.reduce((m, v) => abs(v) > abs(m) ? v : m, 0), end: xs.at(-1), gutter: r.gutter, trace: t.flick || !facing ? '' : throwTrace.pack(raw, t.t, facing) };
  $('path').setAttribute('d', r.path.filter((p, i) => i % 6 === 0 || i === r.path.length - 1).map((p, i) => `${i ? 'L' : 'M'}${(30 + clamp(p[0], -.6, .6) / .527 * 22).toFixed(1)} ${(196 + p[2] / BOWL.HEAD * 190).toFixed(1)}`).join(' ')); $('asked').textContent = ok ? `${called(want, ask.arm)}: yes` : `Asked: ${called(want, ask.arm).toLowerCase()}`; $('was').textContent = `Read as: ${called(got, way).toLowerCase()}${got === 'straight' ? '' : `, setting off ${way === 'ahead' ? 'straight ahead' : `to the ${way}`}`}\nWrist turned ${w}°${w > 5 ? t.twist < 0 ? ' anticlockwise' : ' clockwise' : ''}${ok ? '' : '\nThrown as asked? Tap Next. Misses help too'}`; $('read').hidden = false; ok ? snd.good() : snd.bump(); $('next').textContent = drill.n === PLAN.length - 1 ? 'Finish' : 'Next';
}
const ask1 = () => { $('read').hidden = true; standing = null; balls = []; x = asking().at; rack = 0; play = null; stage = 'aim'; det.ready(facing || [0, 0, 0, 1]); hint(`${drill.n + 1} of ${PLAN.length}: ${called(wanted(), asking().arm)}${asking().how ? ', gently' : ''}\n${tellHow(asking())}`); };
$('redo').onclick = ask1; $('next').onclick = () => { drill.list.push(drill.now); drill.n++; if (drill.n < PLAN.length) ask1(); else { $('read').hidden = true; finish(false); } };
function next() { say(''); $('more').hidden = true; if (BOWL.score(balls).over) { finish(true); return; } if (!standing) rack = 0; play = null; stage = 'aim'; det.ready(facing || [0, 0, 0, 1]); hint(throws.length > 2 ? '' : motion ? 'Slide to line up,\nthen swing your arm' : 'Slide to line up,\nthen flick up to bowl'); }

/* ---- words and buttons ---- */
const hint = t => { $('hint').hidden = !t; $('hint').firstElementChild.textContent = t; }, say = (t, best) => { const e = $('say'); e.textContent = t; e.className = 'edge' + (best ? ' best' : ''); if (t) { void e.offsetWidth; e.classList.add('go'); } };
function board() { const s = BOWL.score(balls); $('score').replaceChildren(...s.frames.map((f, i) => { const d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('i'); if (i === s.frame) d.className = 'on'; let fresh10 = true, prev = 0; b.textContent = f.balls.map(v => { let m; if (fresh10 && v === 10) m = 'X'; else if (!fresh10 && prev + v === 10) { m = '/'; fresh10 = true; prev = 0; return m; } else m = v ? String(v) : '–'; if (v === 10 && fresh10) { prev = 0; return m; } fresh10 = !fresh10; prev = fresh10 ? 0 : v; return m; }).join(''); t.textContent = f.total ?? ''; d.append(b, t); return d; })); }
const labels = () => { $('place').textContent = PLACES[ALLEY.id].label + ' ›'; $('rails').textContent = rails ? 'Rails on' : 'Rails off'; }; labels(); board();
$('place').onclick = () => { ALLEY.go(IDS[(IDS.indexOf(ALLEY.id) + 1) % IDS.length]); store('sb.place', ALLEY.id); labels(); }; $('rails').onclick = () => { rails = !rails; store('sb.rails', rails ? '1' : '0'); ALLEY.rails(rails); labels(); }; $('results').onclick = () => { if (stage === 'aim' || stage === 'show') finish(false); };
// Listening to the pin sounds side by side: a strike, and a ball that takes only some of the pins.
let demo = null, from = 'hello'; const hear = (id, k) => { snd.init(); snd.pick(id); rows(); if (!demo) { if (!ready) return; let few = null, all = null; for (let i = 0; i < 40 && !(few && all); i++) { const a = BOWL.roll({ x: .05 + i * .001, speed: 8, angle: 0, spin: 0 }), b = BOWL.roll({ x: .2 + i * .004, speed: 7, angle: 0, spin: 0 }); if (a.down.length === 10) all ||= a; if (b.down.length > 2 && b.down.length < 7) few ||= b; } demo = { all: all || few, few: few || all }; } if (lane) lane.crash(demo[k], ac.currentTime + .06); };
const rows = () => $('list').replaceChildren(...Object.entries(LANESOUND.STYLES).map(([id, q]) => { const d = document.createElement('div'), t = document.createElement('div'), b = document.createElement('b'), n = document.createElement('span'); d.className = 'row' + (id === tone ? ' on' : ''); b.textContent = q.label; n.textContent = q.note; t.append(b, n); d.append(t, ...[['Strike', 'all'], ['Few', 'few']].map(([w, k]) => { const c = document.createElement('button'); c.textContent = w; if (k === 'all') c.className = 'hear'; c.setAttribute('aria-label', `${q.label}: ${k === 'all' ? 'a strike' : 'a few pins'}`); c.onclick = () => hear(id, k); return c; })); return d; }));
const tuning = w => { from = w; rows(); $(w === 'hello' ? 'hello' : 'top').hidden = true; hint(''); $('tune').hidden = false; }; $('listen').onclick = () => tuning('hello'); $('sounds').onclick = () => { if (stage === 'aim') { stage = 'tune'; tuning('top'); } }; $('tuned').onclick = () => { $('tune').hidden = true; $(from === 'hello' ? 'hello' : 'top').hidden = false; if (stage === 'tune') stage = 'aim'; };
const hands = () => document.querySelectorAll('#hand button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.h === '1') === left)); hands(); $('hand').onclick = e => { const b = e.target.closest('button'); if (b) { left = b.dataset.h === '1'; store('sb.left', left ? '1' : '0'); hands(); } };
const whose = () => { const ua = navigator.userAgent, v = (ua.match(/Version\/([\d.]+)/) || ua.match(/Chrome\/(\d+)/) || [])[1] || ''; return `${/iPhone/.test(ua) ? 'iPhone, Safari ' : /Android/.test(ua) ? 'Android, Chrome ' : 'Browser '}${v}, ${left ? 'left' : 'right'} hand, ${motion ? 'motion' : 'no motion'}`; };
const curveReport = () => ['Sports Island curve test 4', whose(), `${drill.list.filter(q => q.ok).length} of ${drill.list.length} read as asked, curve and direction`, 'asked, arm > read, set off | lined up, arm asked | arm speed, arm off, wrist, curve | furthest from the middle, at the pins', ...drill.list.map((q, i) => `${i + 1}: ${q.want}${q.ask.how ? ' ' + q.ask.how : ''} ${q.ask.arm} > ${q.got} ${q.way}${q.ok ? '' : ' MISSED'} | ${round(q.x * 100) / 100}, ${q.ask.arm} | ${q.t.peak || 'flick'}, ${q.t.off ?? 0}, ${q.t.twist ?? 0}, ${round((q.t.spin || 0) * 100) / 100} | ${round(q.wide * 100) / 100}, ${q.gutter ? 'gutter' : round(q.end * 100) / 100}`), 'motion:', ...drill.list.map((q, i) => `${i + 1} ${q.trace}`)].join('\n');
function report() {
  if (drill) return curveReport(); const ua = navigator.userAgent, v = (ua.match(/Version\/([\d.]+)/) || ua.match(/Chrome\/(\d+)/) || [])[1] || '', who = /iPhone/.test(ua) ? 'iPhone, Safari ' + v : /Android/.test(ua) ? 'Android, Chrome ' + v : 'Browser ' + v, sign = v => (v > 0 ? '+' : '') + v;
  return [`Sports Island bowling throw test 2`, `${who}, ${screen.width}x${screen.height}, ${left ? 'left' : 'right'} hand, ${motion ? 'motion' : 'no motion'}, ${ALLEY.id}, sound ${tone}, ${gaps.length ? 'readings every ' + round(gaps.reduce((a, b) => a + b, 0) / gaps.length) + ' ms' : 'no readings'}, drawn at ${fps ? round(fps) : '?'} a second`, `Score ${BOWL.score(balls).total}, ${throws.length} throws, too gentle ${soft}`, 'no: arm top speed (own) back forward ms release-after | aim, arm off, wrist | km/h curve | reached lane at, entry | pins',
    ...throws.map((t, i) => `${i + 1}: ${t.flick ? 'flick' : `${t.peak} (${t.rate}) ${t.back} ${t.forward} ${t.took} ${t.after}`} | ${sign(t.x)}, ${sign(t.off ?? 0)}, ${sign(t.twist ?? 0)} | ${round(t.speed * 3.6)} ${sign(round((t.spin || 0) * 100) / 100)} | ${t.gutter ? 'gutter' : `${sign(t.at)}, ${sign(t.entry)}`} | ${t.down}/${t.had}${t.rails ? ' rails' : ''}`), 'arm speed / 10, up to the release:', ...throws.filter(t => !t.flick).slice(-8).map(t => t.log.join(' '))].join('\n');
}
function finish(over) { stage = 'end'; hint(''); say(''); $('more').hidden = true; $('top').hidden = true; $('end').hidden = false; const s = BOWL.score(balls); $('total').textContent = over ? `Score ${s.total}` : drill ? 'Curve test' : 'Results'; const k = throws.filter((t, i) => t.down === 10 && t.had === 10).length; $('sum').textContent = `${throws.length} throw${throws.length === 1 ? '' : 's'}, ${k} strike${k === 1 ? '' : 's'}. Copy the results and paste them into the chat.`; if (drill) $('sum').textContent = `${drill.list.filter(q => q.ok).length} of ${drill.list.length} throws were read the way you meant them. Copy the results and paste them into the chat. The long lines at the end are your arm's movements.`; $('rep').value = report(); $('copy').textContent = 'Copy results'; $('back').textContent = drill ? 'Do the curve test again' : over ? 'Bowl another game' : 'Keep bowling'; $('back').dataset.over = over ? '1' : ''; }
$('copy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText($('rep').value); } catch { $('rep').focus(); $('rep').select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('copy').textContent = ok ? 'Copied' : 'Press and hold the text to copy'; };
$('back').onclick = () => { $('end').hidden = true; if (drill) { drill = { n: 0, list: [] }; ask1(); return; } $('top').hidden = false; if ($('back').dataset.over) { balls = []; standing = null; board(); } play = null; rack = standing ? 1 : 0; next(); };

/* ---- the phone's motion ---- */
let facing = null, looking = true, spinRate = 0, calm = 0, lastO = 0, soft = 0, fps = 0; const gaps = [];
addEventListener('deviceorientation', e => {
  if (e.alpha == null && e.beta == null) return; const t = now(), q = swingMaths.quat(e.alpha || 0, e.beta, e.gamma); if (lastO && t - lastO < 200) { gaps.push(t - lastO); if (gaps.length > 200) gaps.shift(); } const dt = lastO ? min(200, t - lastO) : 16; lastO = t; raw.push({ t, q }); while (raw.length && t - raw[0].t > 25000) raw.shift();
  // Looking at the screen and holding still: that is which way the lane is.
  calm = spinRate < 45 ? calm + dt : 0; const M = throwMaths.turn, up = M(q, [0, 1, 0])[2], out = M(q, [0, 0, 1])[2]; looking = up > -.15 && out > .08; if (stage === 'aim' && calm > 160 && looking) { facing = q; det.ready(q); return; }
  if (stage !== 'aim' && stage !== 'thrown') return; const g = det.orient(t, q); if (!g) return;
  if (g.k === 'go' && stage === 'aim') { stage = 'thrown'; show = now(); touch = null; snd.drop(); hint(''); } if (g.k === 'throw' && stage === 'thrown') bowl(g); if (g.k === 'soft' && stage === 'aim') { soft++; hint('A little faster'); }
});
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.alpha == null) return; moved++; const v = hypot(r.alpha, r.beta, r.gamma); spinRate = spinRate * .6 + v * .4; det.motion(now(), r); });

/* ---- a finger: slide to line up, or flick up to bowl without swinging ---- */
let touch = null;
cv.addEventListener('pointerdown', e => { if (stage === 'show' && now() - show > 500) { next(); return; } if (stage !== 'aim' || touch) return; touch = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: x, t: now(), pts: [[now(), e.clientX, e.clientY]] }; });
addEventListener('pointermove', e => { if (!touch || e.pointerId !== touch.id || stage !== 'aim' || spinRate > 90 || !looking) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch.pts.push([now(), e.clientX, e.clientY]); if (!motion && (touch.up || dy < -46 && -dy > abs(dx))) { touch.up = true; return; } if (abs(dx) > 5) x = clamp(touch.x0 + dx / innerWidth * (tall ? 1.15 : 2.6), -.44, .44); });
const lift = e => { if (!touch || e.pointerId !== touch.id) return; const p = touch; touch = null; if (!p.up || stage !== 'aim' || spinRate > 90) return; const end = p.pts.at(-1), a = p.pts.find(q => end[0] - q[0] < 130) || p.pts[0], m = p.pts[p.pts.length >> 1], v = hypot(end[1] - a[1], end[2] - a[2]) / max(12, end[0] - a[0]), dir = (end[1] - p.x) / max(60, p.y - end[2]), curl = ((m[1] - p.x) * (end[2] - p.y) - (m[2] - p.y) * (end[1] - p.x)) / (hypot(end[1] - p.x, end[2] - p.y) ** 2 || 1); x = p.x0; snd.drop(); bowl({ t: now(), flick: true, speed: clamp(5 + v * 2.2, 5, 11), angle: clamp(dir * .06, -.05, .05), spin: clamp(-curl * 5, -1, 1) }); };
addEventListener('pointerup', lift); addEventListener('pointercancel', () => touch = null); addEventListener('contextmenu', e => e.preventDefault());

/* ---- starting ---- */
const ok = async K => { try { return typeof K !== 'undefined' && K.requestPermission ? await K.requestPermission() : 'granted'; } catch { return 'denied'; } }, awake = async () => { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } };
$('curves').onclick = () => { drill = { n: 0, list: [] }; begin(); }; $('start').onclick = () => { drill = null; begin(); };
const begin = async () => { snd.init(); await Promise.all([ok(window.DeviceMotionEvent), ok(window.DeviceOrientationEvent)]); awake(); moved = 0; det.set({ hand: left ? -1 : 1 }); $('start').disabled = $('curves').disabled = true; $('msg').textContent = 'Checking the motion sensor…'; await new Promise(r => setTimeout(r, 600)); motion = moved > 5; $('hello').hidden = true; if (drill) { ask1(); if (!motion) hint('The curve test needs the motion sensor.\nReload the page and tap Allow'); return; } $('top').hidden = false; rack = 0; next(); if (!motion) hint('No motion sensor.\nSlide to line up, then flick up to bowl'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && stage !== 'hello') { awake(); snd.init(); } });

/* ---- every frame ---- */
let last = 0, slow = 0;
function frame(t, dt) {
  shake = max(0, shake - dt * 2); let z = 0, focus = -1; if (stage === 'thrown' && now() - show > 900) stage = 'aim'; // the sensor stopped halfway
  if (stage === 'roll' && play) {
    // The ball waits at the line until the phone is back in view, so nothing is missed.
    if (!play.going && (now() - play.hold > 250 && spinRate < 130 || now() - play.hold > 1100)) play.going = true;
    if (play.going) { const n = play.r.path.length / 60, into = play.at - n; play.at += dt * (play.strike && into > 0 && into < .32 ? .6 : 1); if (play.at >= n && !play.crash) { play.crash = true; snd.crash(play.r); } while (play.r.bumps[play.bump] <= play.at) { play.bump++; snd.bump(); } while (play.r.hits[play.hit] && play.r.hits[play.hit][0] <= play.at - n) { const v = clamp(play.r.hits[play.hit][1] / 6, .1, 1); shake = max(shake, v * .5); play.hit++; } snd.roll(play.at < n && !play.r.gutter ? .5 : play.at < n ? .3 : 0, clamp(play.at / n, 0, 1)); }
    z = pose(play.at); focus = max(z, -BOWL.HEAD); const end = play.r.gutter ? play.r.path.length / 60 - .5 : (play.r.path.length + play.r.frames.length) / 60; if (play.at > end) { snd.roll(0); settle(); }
  } else if (stage === 'judge' && play) { play.at += dt; z = pose(play.at); focus = -BOWL.HEAD; }
  else if (stage === 'show' && play) { play.at += dt; z = pose(play.at); focus = -BOWL.HEAD; if (now() - show > 2300) next(); }
  else { rack = min(1, rack + dt * 1.7); const u = 1 - rack; pinsStand(standing || fresh(), u * u * .55); ALLEY.setBall([x, BOWL.RB, -.1], [0, 0, 0, 1]); }
  ALLEY.aim(stage === 'aim', x, t); view(z, dt, STILL); ALLEY.step(t, dt, focus); rd.toneMappingExposure = (globalThis.EXPOSURE || 1) * .92; if (TEST.draw) rd.render(ALLEY.scene, cam);
}
function loop(ms) { requestAnimationFrame(loop); const t = ms / 1000, dt = min(.05, t - last || .016); last = t; if (document.hidden) return; fps = fps ? fps * .97 + .03 / dt : 1 / dt; slow = max(0, slow + (dt > .026 ? 1 : -.5)); if (slow > 70 && pr > 1) { pr = max(1, pr - .5); size(); slow = 0; } frame(t, dt); }
let ready = false; import(new URL('../vendor/rapier.mjs', document.currentScript ? document.currentScript.src : location.href).href).then(m => BOWL.load(m.default)).then(() => { ready = true; $('start').disabled = $('curves').disabled = false; $('start').textContent = 'Start'; }).catch(() => { $('start').textContent = 'Could not load'; $('msg').textContent = 'Check the connection and reload the page.'; });
// Pictures for looking at the places: tools/alley.cjs
globalThis.TEST = { draw: true, get ready() { return ready; }, get stage() { return stage; }, get play() { return play; }, throws, det, set x(v) { x = v; }, get x() { return x; }, bowl, report, pose(s) { $('hello').hidden = true; $('top').hidden = true; hint(''); stage = 'aim'; play = null; standing = null; rack = 1; x = .1; if (s !== 'aim') { x = .06; bowl({ t: 0, speed: 7.6, angle: 0, spin: 0 }); play.going = true; play.at = s === 'roll' ? .95 : play.r.path.length / 60 + .16; play.hit = play.r.hits.length; } for (let i = 0; i < 2; i++) frame(3.1, 1e-4); } };
requestAnimationFrame(loop);
}
