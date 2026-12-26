// tests.js: runs the six tests and writes the report.
if (globalThis.STAGE) { // stage.js has already said so if this browser cannot draw 3D
const $ = i => document.getElementById(i), now = () => performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
const sort = a => [...a].sort((x, y) => x - y), mid = a => { const s = sort(a), n = s.length; return n ? n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 : null; }, top = a => a.length ? sort(a)[Math.min(a.length - 1, Math.floor(a.length * .95))] : null;
const spread = a => { const m = mid(a); return m == null ? null : mid(a.map(v => Math.abs(v - m))) * 1.48; }, r0 = v => v == null ? 'none' : (v > 0 ? '+' : '') + Math.round(v), n0 = v => v == null ? 'none' : String(Math.round(v));
// A short version for the automatic check: ?quick
const QUICK = /[?&]quick/.test(location.search), BEATS = QUICK ? 5 : 10, SWINGS = QUICK ? 5 : 20, SIDES = QUICK ? 3 : 10, STILL = QUICK ? 4 : 30, TURNS = QUICK ? 3 : 45, GAP = QUICK ? 1500 : 2100;
let code = store('si.code') || NET.code(), id = store('si.pc') || NET.id(); store('si.code', code); store('si.pc', id);
const seats = [null, null, null, null], runs = []; let play = [], link, onSwing = null, onPeak = null, onTap = null, busy = false, skip = null, on = 380;

/* ---- joining ---- */
function open() {
  link = screenLink({ room: code, id, down(c) { if (c === 4001) { code = NET.code(); store('si.code', code); link.stop(); open(); card(); return false; } if (c === 4002) { $('line').textContent = 'This test is open in another window'; return false; } },
    join(f, m) { let i = seats.indexOf(f); if (i < 0) i = seats.findIndex(s => !s); if (i < 0) i = seats.findIndex(s => !s.here); if (i < 0) return; seats[i] = f; f.n = i + 1; Object.assign(f, { kind: m.kind, motion: m.motion, hand: m.left ? 'left' : 'right', order: m.order, rate: m.rate }); if (m.q) { f.aim = m.q; } link.say(f, { k: 'seat', n: f.n, on }); lobby(); if (m.q) STAGE.aim(where(f), m.q); if (busy && !play.includes(f)) hint(f, 'A test is running.\nYou join the next one'); else if (f.hint) link.say(f, f.hint); },
    left() { setTimeout(lobby, 1500); }, on: heard });
}
const here = () => seats.filter(f => f && f.here), where = f => (busy ? play : here()).indexOf(f);
function heard(f, m) {
  const i = where(f);
  if (m.k === 'turn') { f.q = m.q; if (i >= 0) STAGE.turn(i, m.q); }
  else if (m.k === 'swing') { if (onSwing) onSwing(f, m, i); else if (!busy) { STAGE.hit(i, 0, m.power); link.quick(f, { k: 'feel', kind: 'hit' }); f.tries = (f.tries || 0) + 1; lobby(); } }
  else if (m.k === 'peak') { if (onPeak) onPeak(f, m, i); }
  else if (m.k === 'tap') { if (onTap) onTap(f, m); else if (!busy) $('go').click(); }
}
function hint(f, text, btn, sub) { f.hint = { k: 'hint', text, btn, sub }; link.say(f, f.hint); }
const all = (text, btn, sub) => play.forEach(f => hint(f, text, btn, sub));
function lobby() {
  if (busy) return; const p = here(); STAGE.players(Math.max(1, p.length)); p.forEach((f, i) => { if (f.aim) STAGE.aim(i, f.aim); });
  $('go').disabled = !p.length; $('go').textContent = p.length ? `Begin with ${p.length} phone${p.length > 1 ? 's' : ''}` : 'Waiting for a phone';
  labels(p, f => f.motion ? f.tries ? 'Good swing' : 'Try a swing' : 'No motion sensor'); $('lanes').hidden = !p.length || !$('rep').hidden;
  for (const f of p) if (!f.hint || f.hint.k === 'hint' && f.hint.lobby !== p.length) { hint(f, runs.length ? 'Ready for another go?' : 'You are in.\nTry a swing', runs.length ? 'Run it again' : 'Begin'); f.hint.lobby = p.length; }
}
function labels(p, text) { const L = $('lanes'); L.replaceChildren(...p.map(f => { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.className = 'out'; b.textContent = 'Player ' + f.n; s.textContent = text(f); if (!s.textContent) s.hidden = true; d.append(b, s); f.label = s; return d; })); }
const put = (f, t) => { if (f.label) { f.label.hidden = !t; f.label.textContent = t; } };
function card() { const q = qrcode(0, 'M'), at = new URL('phone', location.href.replace(/[?#].*/, '').replace(/index(\.html)?$/, '')).href + '#' + code; q.addData(at); q.make(); const n = q.getModuleCount(), c = $('qr'), s = 10; c.width = c.height = (n + 2) * s; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#17324d'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 1) * s, (y + 1) * s, s, s); $('addr').textContent = at.replace(/^https?:\/\//, ''); }

/* ---- the six tests ---- */
const STEPS = [['Match the beat', beat], ['Count the swings', counting], ['Hit on time', timing], ['Connection delay', delay], ['Forehand and backhand', sides], ['Racket drift', drift]];
const note = STEPS.map(() => ({}));
function list(at = -1) { $('steps').replaceChildren(...STEPS.map(([name], i) => { const li = document.createElement('li'), m = document.createElement('i'), b = document.createElement('b'), s = document.createElement('small'), d = document.createElement('div'); m.textContent = i + 1; b.textContent = name; s.textContent = note[i].text || ''; if (note[i].ok != null) li.className = note[i].ok ? 'ok' : 'no'; if (i === at) li.setAttribute('aria-current', 'step'); d.append(b, s); li.append(m, d); return li; })); }
const say = (t, l) => { $('title').textContent = t; $('line').textContent = l; };
const until = (ok, limit = 1e9) => new Promise((res, no) => { const t0 = now(), h = setInterval(() => { if (skip === 'now') { clearInterval(h); skip = null; no('skip'); } else if (ok() || now() - t0 > limit) { clearInterval(h); res(); } }, 40); });
const pause = ms => until(() => false, ms);
async function ready(text, btn = 'Ready') { let went = false; all(text, btn); onTap = () => went = true; $('go').hidden = false; $('go').disabled = false; $('go').textContent = btn; $('go').onclick = () => went = true; await until(() => went); onTap = null; $('go').hidden = true; all('Watch the TV'); }
const each = (i, text, ok) => { note[i] = { text: play.map(f => (play.length > 1 ? 'P' + f.n + ': ' : '') + text(f)).join('\n'), ok: play.every(ok) }; list(i); };
const verdict = b => b ? 'PASS' : 'FAIL';

const steer = (f, m, late) => Math.max(-1, Math.min(1, late / 150)) * ((m.side === 'backhand') !== (f.hand === 'left') ? -1 : 1); // early or late picks the side, as in the game
async function balls(shift, seen, steered) { // sends balls on a steady beat and reports each swing against the nearest one
  const t0 = now() + 2600, beats = Array.from({ length: BEATS + 1 }, (_, i) => t0 + i * GAP), got = new Map(); STAGE.serve(beats);
  onSwing = (f, m, i) => { let b = beats.reduce((a, c) => Math.abs(m.t - shift(f) - c) < Math.abs(m.t - shift(f) - a) ? c : a); const e = m.t - b, late = e - shift(f), key = f.id + b; if (Math.abs(late) > 700 || got.has(key)) return; got.set(key, { f, b, e, n: beats.indexOf(b), swing: m.i }); const best = Math.abs(late) < 70; const aim = steered ? steer(f, m, late) : 0; STAGE.hit(i, b, m.power, best, aim); link.quick(f, { k: 'feel', kind: best ? 'perfect' : 'hit' }); seen(f, late, beats.indexOf(b), aim); };
  onPeak = (f, m) => { const last = [...got.values()].filter(g => g.f === f).at(-1); if (last && last.peak == null) last.peak = m.t - last.b; };
  await until(() => now() > beats.at(-1) + 1100); onSwing = onPeak = null; STAGE.stop(); return [...got.values()].filter(g => g.n > 0); // the first ball is for practice
}
async function beat() {
  say('Match the beat', 'Hit each ball as the ring closes on it. The first one is practice.'); await ready('Hit each ball as the ring closes');
  const g = await balls(() => 0, () => {});
  play.forEach(f => { const mine = g.filter(x => x.f === f), s = mine.map(x => x.e), p = mine.map(x => x.peak).filter(v => v != null); f.res.beat = { n: mine.length, start: mid(s), startSpread: spread(s), peak: mid(p), peakSpread: spread(p) }; f.shift = mid(s) || 0; });
  each(0, f => `${r0(f.res.beat.start)} ms, spread ${n0(f.res.beat.startSpread)}`, f => f.res.beat.n >= BEATS * .8);
}
async function counting() {
  say(`Swing ${SWINGS} times`, 'At your own pace, with your normal take-back. Count out loud, then press Done.'); await ready(`Swing ${SWINGS} times, then stop`, 'Go');
  play.forEach(f => { f.c = 0; f.tops = []; f.backs = []; f.done = false; hint(f, `Swing ${SWINGS} times.\nCount out loud`, `Done, that was ${SWINGS}`); });
  onSwing = (f, m, i) => { if (f.done) return; f.c++; STAGE.hit(i, 0, m.power); link.quick(f, { k: 'feel', kind: 'hit' }); }; onPeak = (f, m) => { f.tops.push(m.top); f.backs.push(m.before); }; onTap = f => { f.done = true; put(f, 'Done'); hint(f, 'Thanks. Hold still'); };
  await until(() => play.every(f => f.done || !f.here)); play.forEach(f => { f.res.count = f.c; f.res.tops = f.tops; f.res.backs = f.backs; f.s = 0; f.still = true; });
  onTap = null; onSwing = f => { f.s++; link.quick(f, { k: 'feel', kind: 'miss' }); }; onPeak = null; all('Just walk about.\nNo swings');
  for (let s = STILL; s > 0; s--) { say('Now just walk about', `Hold the phone and don't swing. ${s} seconds left.`); await pause(1000); }
  onSwing = null; play.forEach(f => f.res.still = f.s); each(1, f => `Counted ${f.res.count} of ${SWINGS}, ${f.res.still} by mistake`, okCount);
}
const okCount = f => f.res.count != null && Math.abs(f.res.count - SWINGS) <= Math.max(1, SWINGS * .05) && f.res.still === 0, okTime = f => (f.res.late || []).filter(v => Math.abs(v) <= 150).length >= BEATS * .8;
async function timing() {
  say('Hit on time', 'Now timing steers the ball: early goes one way, late the other. Aim for the middle.'); play.forEach(f => put(f, '')); await ready('Same again.\nAim for the middle');
  const g = await balls(f => f.shift || 0, (f, late, n, aim) => { if (n > 0) put(f, Math.abs(late) < 25 ? 'Perfect, straight' : `${Math.abs(Math.round(late))} ms ${late < 0 ? 'early' : 'late'}, ${Math.abs(aim) < .3 ? 'straight' : aim < 0 ? 'left' : 'right'}`); }, true);
  play.forEach(f => f.res.late = g.filter(x => x.f === f).map(x => Math.round(x.e - (f.shift || 0)))); each(2, f => `${f.res.late.filter(v => Math.abs(v) <= 150).length} of ${BEATS} on time`, okTime);
}
async function delay() {
  say('Measuring the connection', 'Nothing to do. This takes ten seconds.'); all('Hold still a moment'); play.forEach(f => { f.delay.relay = []; f.delay.direct = []; link.say(f, { k: 'probe', n: 60, gap: 140 }); });
  await pause(60 * 140 + 1200); play.forEach(f => f.res.delay = Object.fromEntries(['direct', 'relay'].map(w => [w, { n: f.delay[w].length, mid: mid(f.delay[w]), top: top(f.delay[w]) }])));
  each(3, f => { const d = f.res.delay; return `${d.direct.n ? 'Direct ' + n0(d.direct.mid) + ' ms, ' : 'No direct link, '}Cloudflare ${n0(d.relay.mid)} ms`; }, okDelay);
}
const okDelay = f => { const d = f.res.delay; return !!d && Math.min(d.direct.mid ?? 1e9, d.relay.mid ?? 1e9) < 80; };
async function sides() {
  play.forEach(f => f.res.sides = {});
  for (const kind of ['forehand', 'backhand']) {
    say(`${SIDES} ${kind}s`, kind === 'forehand' ? 'Swing across from your racket side.' : 'Start across your body and swing out.'); await ready(`${SIDES} ${kind}s`, 'Go'); play.forEach(f => { f.k = []; f.early = 0; put(f, '0'); hint(f, `${SIDES} ${kind}s`, 'Done'); f.done = false; });
    onSwing = (f, m, i) => { if (f.k.length >= SIDES) return; if (m.side === kind) f.early++; STAGE.hit(i, 0, m.power); link.quick(f, { k: 'feel', kind: 'hit' }); }; onPeak = (f, m) => { if (f.k.length < SIDES) { f.k.push(m.side); put(f, `${f.k.length}: ${m.side}`); } }; onTap = f => f.done = true;
    await until(() => play.every(f => f.k.length >= SIDES || f.done || !f.here)); onSwing = onPeak = onTap = null; play.forEach(f => f.res.sides[kind] = { saw: f.k.map(k => k[0].toUpperCase()).join(''), right: f.k.filter(k => k === kind).length, early: f.early, n: f.k.length }); await pause(500);
  }
  each(4, f => `Forehand ${f.res.sides.forehand.right} of ${SIDES}, backhand ${f.res.sides.backhand.right} of ${SIDES}`, okSides);
}
const okSides = f => { const s = f.res.sides; return !!s && !!s.backhand && s.forehand.right >= SIDES * .9 && s.backhand.right >= SIDES * .9; };
const point = async (text, keep) => { play.forEach(f => { f.at = null; hint(f, 'Point the top of the phone\nat the middle of the TV', 'I am pointing'); }); say(text, 'Point the top of the phone at the middle of the TV, then tap.'); onTap = (f, m) => { f.at = STAGE.heading(m.q || f.q || [0, 0, 0, 1]); keep(f, m.q || f.q); put(f, 'Got it'); }; await until(() => play.every(f => f.at != null || !f.motion || !f.here)); onTap = null; };
async function drift() {
  if (!play.some(f => f.motion)) { each(5, () => 'Needs a motion sensor', () => false); return; }
  await point('Point at the TV', (f, q) => { f.from = f.at; if (q) STAGE.aim(play.indexOf(f), q); }); all('Turn it slowly.\nWatch your racket');
  for (let s = TURNS; s > 0; s--) { say('Turn it slowly, all ways', `Does the racket on the TV follow your hand? ${s} seconds left.`); await pause(1000); }
  await point('Point at the TV again', f => { f.res.drift = Math.round(((f.at - f.from + 540) % 360 + 360) % 360 - 180); }); each(5, f => f.res.drift == null ? 'Not measured' : `Off by ${Math.abs(f.res.drift)}°`, okDrift); await sleep(600);
}
const okDrift = f => f.res.drift != null && Math.abs(f.res.drift) <= 15;

/* ---- running and reporting ---- */
async function run() {
  if (busy || !here().length) return; busy = true; document.body.className = ''; play = here(); play.forEach(f => { f.res = {}; f.shift = 0; }); note.forEach((_, i) => note[i] = {}); $('lobby').hidden = $('join').hidden = true; $('rep').hidden = true; $('lanes').hidden = false; $('skip').hidden = false; $('go').hidden = true; labels(play, () => ''); STAGE.players(play.length); play.forEach((f, i) => f.aim && STAGE.aim(i, f.aim));
  for (let i = 0; i < STEPS.length; i++) { list(i); play.forEach(f => put(f, '')); try { await STEPS[i][1](); } catch (e) { if (e !== 'skip') throw e; note[i] = { text: 'Skipped', ok: null }; } onSwing = onPeak = onTap = null; STAGE.stop(); }
  runs.push(report()); list(); busy = false; const text = [`Sports Island swing test, ${new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`, navigator.userAgent.replace(/^Mozilla\/5.0 /, 'PC: '), ...runs].join('\n\n').slice(0, 7000);
  say('Test finished', 'Copy the results on a phone, or from here.'); $('rep').value = text; $('rep').hidden = false; $('lanes').hidden = true; $('skip').hidden = true; $('go').hidden = false; $('go').disabled = false; $('go').textContent = 'Run it again'; $('go').onclick = begin; $('lobby').hidden = $('join').hidden = false; document.body.className = 'done lobby'; play.forEach(f => { f.hint = { k: 'report', text }; link.say(f, f.hint); }); store('si.report', text);
}
const begin = () => run().catch(e => { busy = false; say('Something went wrong', String(e && e.message || e)); $('go').hidden = false; $('go').disabled = false; $('go').textContent = 'Start again'; $('go').onclick = begin; });
function report() {
  const line = f => { const r = f.res, b = r.beat, d = r.delay, s = r.sides, out = [`Player ${f.n}: ${f.kind}, ${f.hand}-handed, ${f.motion ? `motion ${f.rate || '?'} a second, ${f.order}` : 'NO MOTION SENSOR, swiped'}`];
    if (b) out.push(`1 Beat: hit ${b.n}/${BEATS}. Swing start ${r0(b.start)} ms (spread ${n0(b.startSpread)}), top speed ${r0(b.peak)} ms (spread ${n0(b.peakSpread)})`);
    if (r.count != null) out.push(`2 Count: ${r.count}/${SWINGS}, by mistake ${r.still ?? 'not tested'}  ${verdict(okCount(f))}`, `  Top speeds: ${r.tops.join(' ')}`, `  Take-back speeds: ${r.backs.join(' ')}`);
    if (r.late) out.push(`3 Timing: ${r.late.filter(v => Math.abs(v) <= 150).length}/${BEATS} within 150 ms  ${verdict(okTime(f))}`, `  Each: ${r.late.map(r0).join(' ')}`);
    if (d) out.push(`4 Delay: direct ${d.direct.n ? `${n0(d.direct.mid)} ms, worst ${n0(d.direct.top)}` : 'NOT CONNECTED'} (${d.direct.n}/60), Cloudflare ${n0(d.relay.mid)} ms, worst ${n0(d.relay.top)} (${d.relay.n}/60)  ${verdict(okDelay(f))}`);
    if (s && s.backhand) out.push(`5 Sides: forehand ${s.forehand.right}/${SIDES} (at start ${s.forehand.early}), backhand ${s.backhand.right}/${SIDES} (at start ${s.backhand.early})  ${verdict(okSides(f))}`, `  Seen as: ${s.forehand.saw} then ${s.backhand.saw}`);
    if (r.drift != null) out.push(`6 Drift: ${r.drift} degrees in ${TURNS} s  ${verdict(okDrift(f))}`); return out.join('\n'); };
  return [`RUN ${runs.length + 1}, ${play.length} phone${play.length > 1 ? 's' : ''}`, ...play.map(line)].join('\n');
}
$('go').onclick = begin; $('skip').onclick = () => { skip = 'now'; }; $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); document.addEventListener('fullscreenchange', () => $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen');
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && !$('go').hidden && !$('go').disabled) $('go').click(); });
let wake = null; const awake = async () => { try { if (!wake && !document.hidden && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } }; awake(); document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', awake);
list(); say('Swing test', ''); open(); card(); lobby();
globalThis.TESTS = { seats, get play() { return play; }, get busy() { return busy; }, get code() { return code; } };
}
