// phone.js: the racket. It reads the phone's motion, tells the PC about swings, and shows what the PC says.
{
const $ = i => document.getElementById(i), now = () => performance.now(), store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
// The link ends in the room's code, and .g when it is for the game rather than the swing test.
const [, room, game] = location.hash.slice(1).match(/^([BCDFGHJKLMNPQRSTVWXZ]{4})(\.g)?$/) || [], id = store('si.id') || NET.id(); store('si.id', id);
let left = store('si.left') === '1', det = swingDetector({ left }), link = null, motion = false, moved = 0, q = null, lastTurn = 0, act = null, wake = null, stage = 'hello', swipe = null;

/* ---- sound ---- */
let ac = null, nb = null;
const snd = {
  init() { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch { ac = null; } },
  noise(f, qv, d, v, a = .002) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = qv; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(ac.destination); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); },
  whoosh() { this.noise(900, .8, .15, .25, .03); }, hit(best) { this.noise(1900, 1, .07, .9); this.tone(420, 140, .13, .8, 'triangle'); if (best) this.tone(1320, 1310, .35, .25); }, miss() { this.tone(200, 120, .18, .3); }
};
/* ---- motion ---- */
const flash = () => { document.body.style.background = '#fff'; setTimeout(() => document.body.style.background = '', 60); };
let began = null; // where the phone pointed as the swing began
function swung(m, source) { if (stage !== 'play') return; const at = source === 'motion' && q ? swingMaths.heading(q) : null; m.t = link.pcTime(m.t); if (m.k === 'swing') { began = at; snd.whoosh(); flash(); link.sure({ ...m, source }); } else { const way = swingMaths.middle(began, at); link.sure(way == null ? m : { ...m, way }); } }
addEventListener('deviceorientation', e => { if (e.alpha == null && e.beta == null) return; const t = now(); q = det.orient(t, e.alpha || 0, e.beta, e.gamma); if (stage === 'play' && t - lastTurn > (link.direct() ? 15 : 55)) { lastTurn = t; link.fast({ k: 'turn', q: q.map(v => +v.toFixed(4)) }); } });
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.alpha == null) return; moved++; const m = det.motion(now(), r); if (m) swung(m, 'motion'); if (stage === 'warm') warm(); });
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
    state: k => { if (k === 'nopc') show('Waiting for the TV page', null, 'Open it on the PC and keep it open'); if (k === 'full') show('Four phones are already in'); if (k === 'other') show('This phone joined in another tab'); if (k === 'lost') $('lk').textContent = 'Reconnecting'; } });
  setInterval(() => { const t = link.trip(); if (t != null) $('lk').textContent = (game ? '' : link.direct() ? 'Direct ' : 'Via Cloudflare ') + Math.round(t / 2) + ' ms'; }, 700);
}
$('start').onclick = async () => {
  snd.init(); if (!room) { $('msg').textContent = 'Scan the code on the TV to join.'; return; }
  await Promise.all([ask(window.DeviceMotionEvent), ask(window.DeviceOrientationEvent)]); moved = 0; // the readings themselves say whether it was allowed
  awake(); $('msg').textContent = 'Checking the motion sensor…';
  await new Promise(r => setTimeout(r, 700)); motion = moved > 5;
  $('hello').hidden = true; $('play').hidden = false;
  if (motion && det.knows(store('si.order'))) game ? join() : aim(); else if (motion) { stage = 'warm'; warmed = now(); show('Turn your phone about gently', null, 'All directions, a few seconds'); } else { join(); }
};
$('hand').onclick = e => { const b = e.target.closest('button'); if (!b) return; left = b.dataset.h === '1'; store('si.left', left ? '1' : '0'); det.set({ left }); hands(); };
const hands = () => document.querySelectorAll('#hand button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.h === '1') === left)); hands();
/* ---- what the PC says ---- */
let picking = false; // is the choice of characters open?
function castList(c, open) {
  $('cast').hidden = !c; if (!c) return; const kids = [], el = (t, k) => { const e = document.createElement(t); if (k) e.className = k; return e; }, face = id => { const i = el('img'); i.src = `../game/faces/${id}.png`; i.alt = ''; return i; };
  if (!open) { const b = el('button', 'now'), n = el('span'), x = el('b'); n.textContent = CAST_BY[c.me].name; x.textContent = picking ? 'Done' : 'Change'; b.append(face(c.me), n, x); b.onclick = () => { picking = !picking; castList(c, open); }; kids.push(b); }
  if (open || picking) { const g = el('div', 'all'); g.append(...CAST.map(p => { const b = el('button'), n = el('span'); n.textContent = p.name; b.append(face(p.id), n); b.disabled = c.taken.includes(p.id); b.setAttribute('aria-pressed', p.id === c.me); b.onclick = () => { picking = false; link.sure({ k: 'tap', c: 'who.' + p.id }); }; return b; })); kids.push(g); }
  $('cast').replaceChildren(...kids);
}
function show(text, btn, sub = '', rows, small, cast, open, guide) {
  castList(cast, open);
  $('rows').replaceChildren(...(rows || []).map(([t, items]) => { const r = document.createElement('div'), s = document.createElement('span'), d = document.createElement('div'); s.textContent = t; d.append(...items.map(([k, x, on]) => { const b = document.createElement('button'); b.textContent = x; b.setAttribute('aria-pressed', !!on); b.onclick = () => link.sure({ k: 'tap', c: k }); return b; })); r.append(s, d); return r; }));
  $('rows').hidden = !rows; $('mid').hidden = !!rows && !text; $('small').hidden = !small; $('small').textContent = small || ''; $('guide').hidden = guide == null; $('guide').textContent = guide ? 'Guide on' : 'Guide off'; $('guide').setAttribute('aria-pressed', !!guide); $('guide').onclick = () => link.sure({ k: 'tap', c: 'guide' }); $('small').onclick = () => link.sure({ k: 'tap', c: 'pause' }); $('hint').textContent = text; $('sub').textContent = sub; $('act').hidden = !btn; $('act').textContent = btn || ''; $('rep').hidden = true; }
function heard(m) {
  if (m.k === 'seat') { if (m.court) useCourt(m.court); const c = THEME.kits[(m.n - 1) % 4][0]; document.documentElement.style.setProperty('--c', c); $('pn').textContent = m.who && CAST_BY[m.who] ? CAST_BY[m.who].name : 'Player ' + m.n; $('pn').dataset.n = m.n; if (m.who && m.chose) store('si.who', m.who); if (m.on) det.set({ on: m.on }); }
  if (m.k === 'hint') { det.set(m.feel || { on: 380, snap: 3.4, roll: false }); show(m.text, m.btn, m.sub || (motion ? '' : 'No motion sensor. Swipe to swing'), m.rows, m.small, m.cast, m.open, m.guide); act = m.btn ? () => { link.sure({ k: 'tap', q }); if (game) return; show('Got it'); act = null; } : null; }
  if (m.k === 'feel') m.kind === 'miss' ? snd.miss() : snd.hit(m.kind === 'perfect');
  if (m.k === 'probe') { let n = m.n; const go = () => { link.sure({ k: 'probe' }); if (--n > 0) setTimeout(go, m.gap); }; go(); }
  if (m.k === 'report') { show('Test finished', 'Copy results'); $('rep').hidden = false; $('rep').value = m.text; act = async () => { let ok = true; try { await navigator.clipboard.writeText(m.text); } catch { $('rep').focus(); $('rep').select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('act').textContent = ok ? 'Copied' : 'Press and hold the text to copy'; }; }
}
$('act').onclick = () => act && act();
/* ---- swiping, when there is no motion sensor ---- */
addEventListener('pointerdown', e => { if (stage !== 'play' || motion || e.target.closest('button,textarea')) return; swipe = { x: e.clientX, y: e.clientY, t: now() }; });
addEventListener('pointermove', e => { if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, d = Math.hypot(dx, dy); if (d < 34) return; const t = now(), v = Math.min(1, Math.max(.2, (d / Math.max(8, t - swipe.t) - .1) / 1.1)), side = (dx < 0) !== left ? 'forehand' : 'backhand'; swipe = null; swung({ k: 'swing', t, side, power: v }, 'swipe'); swung({ k: 'peak', t, side, power: v, top: 0, before: 0, dir: +(dx / d).toFixed(2) }, 'swipe'); });
addEventListener('pointerup', () => swipe = null); addEventListener('pointercancel', () => swipe = null); addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (!document.hidden && link) { link.again(); awake(); snd.init(); } });
globalThis.PHONE = { show };
}
