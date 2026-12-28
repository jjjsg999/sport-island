// phone.js: the racket, the bowling arm, the sword and the golf club. It reads the phone's motion, tells the PC about swings and throws, and shows what the PC says.
{
const $ = i => document.getElementById(i), now = () => performance.now(), store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
// The link ends in the room's code, and .g when it is for the game rather than the swing test.
const [, room, game] = location.hash.slice(1).match(/^([BCDFGHJKLMNPQRSTVWXZ]{4})(\.g)?$/) || [], id = store('si.id') || NET.id(); store('si.id', id);
let left = store('si.left') === '1', det = swingDetector({ left }), link = null, motion = false, moved = 0, q = null, lastTurn = 0, act = null, wake = null, stage = 'hello', swipe = null;

/* ---- sound ---- */
let ac = null, nb = null;
const snd = {
  init() { try { ac = ac || new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch { ac = null; } },
  noise(f, qv, d, v, a = .002) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = qv; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(ac.destination); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); },
  whoosh() { this.noise(900, .8, .15, .25, .03); }, hit(best) { this.noise(1900, 1, .07, .9); this.tone(420, 140, .13, .8, 'triangle'); if (best) this.tone(1320, 1310, .35, .25); }, miss() { this.tone(200, 120, .18, .3); }, thud() { this.tone(170, 70, .16, .9); this.noise(420, .8, .12, .7); }, open() { this.tone(1175, 1180, .3, .5, 'triangle'); setTimeout(() => this.tone(1760, 1768, .5, .6, 'triangle'), 80); }, counter() { this.tone(120, 44, .4, 1, 'triangle'); this.noise(420, .7, .22, .9); this.noise(2600, 1.2, .08, .7); this.tone(2093, 2080, .6, .3, 'triangle'); }, clang() { this.tone(880, 860, .22, .5, 'triangle'); this.noise(2600, 1.6, .06, .6); }, hurt() { this.tone(160, 70, .22, .9, 'triangle'); this.noise(380, .8, .12, .6); }, turn() { this.tone(660, 655, .16, .5, 'triangle'); setTimeout(() => this.tone(880, 875, .3, .5, 'triangle'), 130); }
};
/* ---- motion ---- */
const flash = () => { document.body.style.background = '#fff'; setTimeout(() => document.body.style.background = '', 60); };
let began = null; // where the phone pointed as the swing began
function swung(m, source) { if (stage !== 'play' || quiet) return; const at = source === 'motion' && q ? swingMaths.heading(q) : null; m.t = link.pcTime(m.t); if (m.k === 'swing') { began = at; snd.whoosh(); flash(); link.sure({ ...m, source }); } else { const way = swingMaths.middle(began, at); link.sure(way == null ? m : { ...m, way }); } }
addEventListener('deviceorientation', e => { if (e.alpha == null && e.beta == null) return; const t = now(); q = det.orient(t, e.alpha || 0, e.beta, e.gamma); if (quiet) { if (golf.busy) golf.orient(e, q); else if (duel) fighting(t); else if (alley || now() - sentAt < 400) throwing(t); return; } if (stage === 'play' && t - lastTurn > (link.direct() ? 15 : 55)) { lastTurn = t; link.fast({ k: 'turn', q: q.map(v => +v.toFixed(4)) }); } });
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.alpha == null) return; moved++; if (quiet) { golf.motion(r); bowlArm.motion(now(), r); spin = spin * .6 + Math.hypot(r.alpha, r.beta, r.gamma) * .4; } const m = det.motion(now(), r); if (m) swung(m, 'motion'); if (stage === 'warm') warm(); });
const ask = async T => { try { return typeof T !== 'undefined' && T.requestPermission ? await T.requestPermission() : 'granted'; } catch { return 'denied'; } };
async function awake() { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } }
/* ---- starting ---- */
let warmed = 0;
function warm() { const n = det.info(); if (n.sure || now() - warmed > 9000) { if (n.sure) store('si.order', n.way); game ? join() : aim(); } }
function aim() { stage = 'aim'; show('Point the top of your phone at the TV', 'Ready'); act = () => { act = null; join(); }; }
function join() {
  stage = 'play'; show('Connecting…');
  const ua = navigator.userAgent, v = (ua.match(/Version\/([\d.]+)/) || ua.match(/Chrome\/(\d+)/) || [])[1] || '', kind = /iPhone/.test(ua) ? 'iPhone, Safari ' + v : /iPad/.test(ua) ? 'iPad, Safari ' + v : /Android/.test(ua) ? 'Android, Chrome ' + v : 'Other browser ' + v, s = NET.id();
  link = phoneLink({ room, id, hi: () => ({ s, motion, left, q, who: store('si.who') || undefined, kind: `${kind}, ${screen.width}x${screen.height}`, order: det.info().way, rate: det.info().rate }), on: heard,
    state: k => { waiting = k === 'nopc' || k === 'full' || k === 'other'; if (k === 'nopc') show('Waiting for the TV page', null, 'Is the code on the TV still ' + room + '? If it has changed, scan the new one'); if (k === 'full') show('Four phones are already in'); if (k === 'other') show('This phone joined in another tab'); if (k === 'lost') $('lk').textContent = 'Reconnecting'; } });
  // Still nothing after a while: say which half is missing, the way to the room or the TV.
  setTimeout(() => { if (met || waiting) return; link.up() ? TROUBLE('The TV page isn’t answering.', 'Reload the game on the PC, then scan the new code.') : TROUBLE('This phone can’t reach the game.', 'Check its internet connection. If a VPN, iCloud Private Relay or a content blocker is on, turn it off and open the link again.'); }, 7000);
  setInterval(() => { const t = link.trip(); if (t != null) $('lk').textContent = (game ? '' : link.direct() ? 'Direct ' : 'Via Cloudflare ') + Math.round(t / 2) + ' ms'; }, 700);
}
let starting = false, refused = false;
$('start').onclick = async () => {
  snd.init(); if (!room) { $('msg').textContent = 'Scan the code on the TV to join.'; return; }
  if (starting) return; starting = true; const slow = setTimeout(() => { $('msg').textContent = window.INAPP ? 'No question from the phone? Open this link in Safari itself, not inside another app.' : 'Tap Allow when the phone asks about motion.'; }, 2500), said = await Promise.all([ask(window.DeviceMotionEvent), ask(window.DeviceOrientationEvent)]); clearTimeout(slow); starting = false; moved = 0; // the readings themselves say whether it was allowed
  if (said.includes('denied') && !refused) { refused = true; $('msg').textContent = 'Motion is blocked for this page, so swings can’t be felt. To allow it: close this tab, open the link again and tap Allow. Or tap Start again to play by swiping.'; return; }
  awake(); $('msg').textContent = 'Checking the motion sensor…';
  await new Promise(r => setTimeout(r, 700)); motion = moved > 5;
  $('hello').hidden = true; $('play').hidden = false;
  if (motion && det.knows(store('si.order'))) game ? join() : aim(); else if (motion) { stage = 'warm'; warmed = now(); show('Turn your phone about gently', null, 'All directions, a few seconds'); } else { join(); }
};
$('hand').onclick = e => { const b = e.target.closest('button'); if (!b) return; left = b.dataset.h === '1'; store('si.left', left ? '1' : '0'); det.set({ left }); hands(); };
const hands = () => document.querySelectorAll('#hand button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.h === '1') === left)); hands();
/* ---- what the PC says ---- */
/* ---- bowling: slide to line up, then swing. The ball leaves by itself at the bottom ---- */
const bowlArm = throwDetector(), HALF = .527; let quiet = false, alley = null, lineX = 0, spin = 0, calm = 0, lastArm = 0, wasArm = 0, sent = null, sentAt = 0, looking = true, grab = null, lastLine = 0, lastO = 0;
function throwing(t) {
  if (bowlArm.feel.hand !== (left ? -1 : 1)) bowlArm.set({ hand: left ? -1 : 1 });
  const dt = lastO ? Math.min(200, t - lastO) : 16, M = throwMaths.turn, up = M(q, [0, 1, 0])[2], out = M(q, [0, 0, 1])[2]; lastO = t; looking = up > -.15 && out > .08; calm = spin < 45 ? calm + dt : 0; const late = now() - sentAt; if (alley && sent === alley.n && late > 2500) sent = null; const free = !!alley && sent !== alley.n;
  bowlArm.set({ at: lineX }); if (free && calm > 160 && looking) { bowlArm.ready(q, t); arm(t, 0); faces(t); return; } if (!free && late > 400) return; // that ball has gone
  const g = bowlArm.orient(t, q); if (free) arm(t, bowlArm.arm); if (!g) return;
  if (g.k === 'go' && free) { sent = alley.n; sentAt = now(); snd.thud(); flash(); tip(''); link.sure({ k: 'go', t: Math.round(link.pcTime(g.t)), speed: +g.speed.toFixed(2), angle: +g.angle.toFixed(4), spin: +g.spin.toFixed(3) }); }
  if (g.k === 'throw' && now() - sentAt < 400) bowl(g); if (g.k === 'soft' && free) tip('A little faster');
}
const bowl = g => link.sure({ k: 'throw', x: +lineX.toFixed(3), speed: +g.speed.toFixed(2), angle: +g.angle.toFixed(4), spin: +g.spin.toFixed(3), peak: g.peak });
function arm(t, a) { if (t - lastArm < (link.direct() ? 15 : 55) || Math.abs(a - wasArm) < 1.5) return; lastArm = t; wasArm = a; link.fast({ k: 'arm', a: Math.round(a) }); }
// Turning the whole body aims too. The arrows on the TV, and the line on the phone, show where.
let lastFace = 0, wasFace = 0, facedAt = 0, said = '', aside = ''; function faces(t) { const a = bowlArm.aim; if (t - lastFace < 60 || Math.abs(a - wasFace) < .0009 && t - lastFace < 400) return; lastFace = t; wasFace = a; link.fast({ k: 'face', a: +a.toFixed(4) }); if (drawLane.at) drawLane.at(); if (Math.abs(bowlArm.body) < 8) facedAt = t; const s = t - facedAt > 1600 ? `Aimed ${a < 0 ? 'left' : 'right'}\ntap to straighten` : ''; if (s || aside) { aside = s; $('tip').textContent = s || said; } }
const tip = s => { said = s; aside = ''; facedAt = lastO; $('tip').textContent = s; };
// The lane, seen from above: 200 units across, the ball at the bottom, the pins that still stand at the top.
function drawLane() {
  const w = $('lane').clientWidth || 300, h = $('lane').clientHeight || 400, k = 200 / w, H = h * k, X = m => 100 + m / HALF * 72, by = Math.min(H * .66, H - 40), P = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3]], col = getComputedStyle(document.documentElement).getPropertyValue('--c');
  $('laneart').setAttribute('viewBox', `0 0 200 ${H}`); $('laneart').innerHTML = `<rect width="200" height="${H}" fill="#3a4a55"/><rect x="28" width="144" height="${H}" fill="#dcb077"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${28 + i * 18}" width="9" height="${H}" fill="#d3a467"/>`).join('')}${[-2, -1, 0, 1, 2].map(i => `<path d="M${100 + i * 24} ${by - 46 + Math.abs(i) * 7}l5 13-5-4-5 4Z" fill="#7a4a22"/>`).join('')}<path id="beam" d="" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>${P.map(([x, r], i) => `<circle cx="${X(x * .1524)}" cy="${68 - r * 18}" r="7.4" fill="${alley.pins.includes(i) ? '#fffdf6' : 'none'}" stroke="${alley.pins.includes(i) ? '#c8402b' : '#0002'}" stroke-width="2.4"/>`).join('')}<g id="dot"><circle r="17" fill="#0003" cy="3"/><circle r="17" fill="${col}" stroke="#fff" stroke-width="3"/><circle cx="-4" cy="-6" r="2.3" fill="#0008"/><circle cx="3" cy="-7" r="2.3" fill="#0008"/><circle cx="0" cy="0" r="2.6" fill="#0008"/></g>`; drawLane.at = () => { $('dot').setAttribute('transform', `translate(${X(lineX)} ${by})`); $('beam').setAttribute('d', `M${X(lineX)} ${by - 24}L${X(lineX + Math.tan(bowlArm.aim) * 18.3)} 84`); }; drawLane.at();
}
addEventListener('resize', () => alley && drawLane());
$('lane').addEventListener('pointerdown', e => { if (grab || !alley || sent === alley.n) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: lineX, w: $('lane').clientWidth * .72, pts: [[now(), e.clientX, e.clientY]] }; });
addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id || !alley || spin > 90 || !looking) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.pts.push([now(), e.clientX, e.clientY]); if (!motion && (grab.up || dy < -46 && -dy > Math.abs(dx))) { grab.up = true; return; } if (Math.abs(dx) < 4) return; lineX = Math.max(-.44, Math.min(.44, grab.x0 + dx / grab.w * HALF * 2)); drawLane.at(); if (now() - lastLine > (link.direct() ? 15 : 55)) { lastLine = now(); link.fast({ k: 'line', x: +lineX.toFixed(3) }); } });
// Without a motion sensor a flick upwards bowls. Its bend becomes the curve.
const lift = e => { if (!grab || e.pointerId !== grab.id) return; const p = grab; grab = null; if (!alley || sent === alley.n) return; if (!p.up) { if (p.pts.every(k => Math.abs(k[1] - p.x) < 5) && now() - p.pts[0][0] < 400) { bowlArm.centre(); lastFace = 0; faces(now()); } /* a tap: straight ahead is where you face now */ link.sure({ k: 'line', x: +lineX.toFixed(3) }); return; } const end = p.pts[p.pts.length - 1], a = p.pts.find(k => end[0] - k[0] < 130) || p.pts[0], m = p.pts[p.pts.length >> 1], v = Math.hypot(end[1] - a[1], end[2] - a[2]) / Math.max(12, end[0] - a[0]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), curl = ((m[1] - p.x) * (end[2] - p.y) - (m[2] - p.y) * (end[1] - p.x)) / (Math.hypot(end[1] - p.x, end[2] - p.y) ** 2 || 1);
  sent = alley.n; sentAt = now(); snd.thud(); tip(''); bowl({ speed: clamp(5 + v * 2.2, 5, 11), angle: clamp((end[1] - p.x) / Math.max(60, p.y - end[2]) * .06, -.05, .05), spin: clamp(-curl * 5, -1, 1), peak: 0 }); };
addEventListener('pointerup', lift); addEventListener('pointercancel', e => { if (grab && e.pointerId === grab.id) grab = null; });
function alleyFor(m) {
  const was = alley; alley = m || null; $('lane').hidden = !alley; $('play').classList.toggle('lane', !!alley); if (!alley) { grab = null; return; } if (!was || was.n !== alley.n) { lineX = alley.x; sent = null; calm = 0; if (q) bowlArm.ready(q); }
  tip(alley.tip ? motion ? 'Slide to line up,\nthen swing your arm' : 'Slide to line up,\nthen flick up' : ''); drawLane();
}
/* ---- duels: the sword on the TV points where the phone points, and guards there all the time. While a thumb holds the attack button, a swing is a slash ---- */
const sword = swordReader(); let duel = null, still = 0, lastB = 0, lastS = 0, hold = null, letAt = -999, swipeCut = null;
function fighting(t) {
  const dt = lastS ? Math.min(200, t - lastS) : 16; lastS = t; const found = sword.orient(t, q); still = sword.now.v < 70 ? still + dt : 0; if (duel.aim && still > 220) sword.point(q); // before the round the sword points at the TV, and that is straight ahead from then on
  if (t - lastB > (link.direct() ? 15 : 55)) { lastB = t; const R = v => sword.see(swordMaths.turn(q, v)); link.fast({ k: 'blade', b: [...R([1, 0, 0]), ...R([0, 1, 0])].map(v => +v.toFixed(3)) }); }
  for (const c of found) if (c.k === 'cut' && !duel.aim && (hold && motion || t - letAt < 170)) { // letting go right at the end of the swing still counts
    link.sure({ k: 'cut', t: Math.round(link.pcTime(c.t)), a: c.angle, p: +Math.max(0, Math.min(1, (c.peak - 330) / 900)).toFixed(2) }); snd.whoosh(); flash(); letAt = -999; }
}
const pad = (on, way) => { $('pad').classList.toggle('on', on); $('padsword').setAttribute('transform', `rotate(${way == null ? 0 : 90 - way} 50 50)`); };
$('pad').addEventListener('pointerdown', e => { if (hold || swipeCut) return; if (motion) { hold = { id: e.pointerId }; pad(true); link.sure({ k: 'attack', on: true }); return; } const s = swipeCut = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now() }; s.wait = setTimeout(() => { if (swipeCut !== s) return; swipeCut = null; hold = { id: s.id, x: s.x, y: s.y, way: 90 }; pad(true, 90); }, 190); });
// Without a motion sensor: a swipe slashes that way. Hold still, then slide, to point the sword: left and right step to that side.
addEventListener('pointermove', e => { if (swipeCut && e.pointerId === swipeCut.id) { const s = swipeCut, dx = e.clientX - s.x, dy = e.clientY - s.y, d = Math.hypot(dx, dy); if (d > 42) { clearTimeout(s.wait); swipeCut = null; snd.whoosh(); flash(); link.sure({ k: 'cut', t: Math.round(link.pcTime()), a: Math.round(Math.atan2(-dy, dx) * 180 / Math.PI), p: +Math.max(.1, Math.min(1, d / Math.max(20, now() - s.t) / 2)).toFixed(2) }); } } else if (hold && !motion && e.pointerId === hold.id) { const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (Math.hypot(dx, dy) > 26) { const w = (Math.round(Math.atan2(-dy, dx) * 180 / Math.PI) + 360) % 360, a = w > 180 ? w < 270 ? 180 : 0 : w; if (Math.abs(a - hold.way) > 4) { hold.way = a; pad(true, a); link.sure({ k: 'point', a }); } } } });
const release = () => { if (!hold) return; hold = null; letAt = now(); pad(false); link.sure(motion ? { k: 'attack', on: false } : { k: 'point', a: 90 }); };
const letGo = e => { if (swipeCut && e.pointerId === swipeCut.id) { clearTimeout(swipeCut.wait); swipeCut = null; } if (hold && e.pointerId === hold.id) release(); }; addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
// After a block there is a moment to hit back: the whole button says so.
let striking = 0; function strike(on) { clearTimeout(striking); if (!duel) on = false; $('pad').classList.toggle('now', on); $('padtext').textContent = on ? 'Strike back!' : motion ? 'Hold and swing\nto attack' : 'Swipe\nto attack'; if (on) striking = setTimeout(strike, 1150, false); }
function duelFor(m) { const was = duel; duel = m || null; $('pad').hidden = !duel || !!duel.aim; if (duel && !was) { sword.set({ lean: left ? -1 : 1 }); if (q) sword.look(q); still = 0; } if (!duel || duel.aim) release(); $('padtext').textContent = motion ? 'Hold and swing\nto attack' : 'Swipe\nto attack'; $('padless').textContent = motion ? 'Let go to guard.\nPoint left or right to step' : 'You guard by yourself.\nHold, then slide left or right to step'; if (!hold) pad(false); }
/* ---- golf: the phone is the club. pad.js looks after all of it ---- */
const golf = golfPad({ $, now, store, snd, flash, sure: m => link.sure(m), fast: m => link.fast(m), fresh: () => link.direct() ? 15 : 55, motion: () => motion, left: () => left });
let picking = false; // is the choice of characters open?
function castList(c, open) {
  $('cast').hidden = !c; if (!c) return; const kids = [], el = (t, k) => { const e = document.createElement(t); if (k) e.className = k; return e; }, face = id => { const i = el('img'); i.src = `../game/faces/${id}.png`; i.alt = ''; return i; };
  if (!open) { const b = el('button', 'now'), n = el('span'), x = el('b'); n.textContent = CAST_BY[c.me].name; x.textContent = picking ? 'Done' : 'Change'; b.append(face(c.me), n, x); b.onclick = () => { picking = !picking; castList(c, open); }; kids.push(b); }
  if (open || picking) { const g = el('div', 'all'); g.append(...CAST.map(p => { const b = el('button'), n = el('span'); n.textContent = p.name; b.append(face(p.id), n); b.disabled = c.taken.includes(p.id); b.setAttribute('aria-pressed', p.id === c.me); b.onclick = () => { picking = false; link.sure({ k: 'tap', c: 'who.' + p.id }); }; return b; })); kids.push(g); }
  $('cast').replaceChildren(...kids);
}
function show(text, btn, sub = '', rows, small, cast, open, guide, more = {}) {
  castList(cast, open); $('sports').hidden = !more.sports; if (more.sports) $('sports').replaceChildren(...more.sports.map(([k, name]) => { const b = document.createElement('button'), i = document.createElement('img'); i.src = `../game/pics/${k}.jpg`; i.alt = ''; b.append(i, name); b.onclick = () => link.sure({ k: 'tap', c: 'sport.' + k }); return b; }));
  $('rail').hidden = more.rails == null; $('rail').textContent = more.rails ? 'Rails on' : 'Rails'; $('rail').setAttribute('aria-pressed', !!more.rails); $('rail').onclick = () => link.sure({ k: 'tap', c: 'rails' }); alleyFor(more.lane); duelFor(more.duel); golf.set(more.golf);
  $('rows').replaceChildren(...(rows || []).map(([t, items]) => { const r = document.createElement('div'), s = document.createElement('span'), d = document.createElement('div'); s.textContent = t; d.append(...items.map(([k, x, on, tint]) => { const b = document.createElement('button'); b.textContent = x; if (tint) { const i = document.createElement('i'); i.className = 'tint'; i.style.background = tint; b.prepend(i); } b.setAttribute('aria-pressed', !!on); b.onclick = () => link.sure({ k: 'tap', c: k }); return b; })); if (items.length > 3 && items[0][3]) d.className = 'tints'; r.append(s, d); return r; }));
  $('rows').hidden = !rows; $('mid').hidden = !!more.lane || !!more.golf || !!more.duel && !more.duel.aim || (!!rows || !!more.sports) && !text; $('small').hidden = !small; $('small').textContent = small || ''; $('guide').hidden = guide == null; $('guide').textContent = guide ? 'Guide on' : 'Guide off'; $('guide').setAttribute('aria-pressed', !!guide); $('guide').onclick = () => link.sure({ k: 'tap', c: 'guide' }); $('small').onclick = () => link.sure({ k: 'tap', c: 'pause' }); $('hint').textContent = text; $('sub').textContent = sub; $('act').hidden = !btn; $('act').textContent = btn || ''; $('rep').hidden = true; }
let met = false, waiting = false; // met: the TV has answered. waiting: the room said why not
function heard(m) {
  if (!met) { met = true; $('trouble').hidden = true; }
  if (m.k === 'seat') { if (m.court) useCourt(m.court); const c = THEME.kits[(m.n - 1) % 4][0]; document.documentElement.style.setProperty('--c', c); $('pn').textContent = m.who && CAST_BY[m.who] ? CAST_BY[m.who].name : 'Player ' + m.n; $('pn').dataset.n = m.n; if (m.who && m.chose) store('si.who', m.who); if (m.on) det.set({ on: m.on }); }
  if (m.k === 'hint') { quiet = !!m.quiet; det.set(m.feel || { on: 380, snap: 3.4, roll: false }); show(m.text, m.btn, m.sub || (motion || m.quiet ? '' : 'No motion sensor. Swipe to swing'), m.rows, m.small, m.cast, m.open, m.guide, m); act = m.btn ? () => { link.sure({ k: 'tap', q }); if (game) return; show('Got it'); act = null; } : null; }
  if (m.k === 'feel') m.kind === 'turn' ? snd.turn() : m.kind === 'clang' ? snd.clang() : m.kind === 'open' ? (snd.open(), strike(true)) : m.kind === 'counter' ? (snd.counter(), strike(false)) : m.kind === 'hurt' ? snd.hurt() : m.kind === 'none' ? 0 : m.kind === 'miss' ? snd.miss() : snd.hit(m.kind === 'perfect');
  if (m.k === 'probe') { let n = m.n; const go = () => { link.sure({ k: 'probe' }); if (--n > 0) setTimeout(go, m.gap); }; go(); }
  if (m.k === 'report') { show('Test finished', 'Copy results'); $('rep').hidden = false; $('rep').value = m.text; act = async () => { let ok = true; try { await navigator.clipboard.writeText(m.text); } catch { $('rep').focus(); $('rep').select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('act').textContent = ok ? 'Copied' : 'Press and hold the text to copy'; }; }
}
$('act').onclick = () => act && act();
/* ---- swiping, when there is no motion sensor ---- */
addEventListener('pointerdown', e => { if (stage !== 'play' || motion || quiet || e.target.closest('button,textarea')) return; swipe = { x: e.clientX, y: e.clientY, t: now() }; });
addEventListener('pointermove', e => { if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, d = Math.hypot(dx, dy); if (d < 34) return; const t = now(), v = Math.min(1, Math.max(.2, (d / Math.max(8, t - swipe.t) - .1) / 1.1)), side = (dx < 0) !== left ? 'forehand' : 'backhand'; swipe = null; swung({ k: 'swing', t, side, power: v }, 'swipe'); swung({ k: 'peak', t, side, power: v, top: 0, before: 0, dir: +(dx / d).toFixed(2) }, 'swipe'); });
addEventListener('pointerup', () => swipe = null); addEventListener('pointercancel', () => swipe = null); addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (!document.hidden && link) { link.again(); awake(); snd.init(); } });
globalThis.PHONE = { show, golf };
}
