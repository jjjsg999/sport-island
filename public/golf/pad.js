// pad.js: golf on the phone. While the player looks at the screen, a thumb slides to aim. While the phone points at the ground it is a club: a thumb on the glass makes the swing count, and without one it is a practice swing.
globalThis.golfPad = function (host) {
'use strict';
const { $, now, store, snd, sure, fast, fresh, motion, left, flash } = host, { min, max, abs, hypot, round, sign } = Math, clamp = (v, a, b) => max(a, min(b, v)), R = clubReader({ hand: 1 }), thumbs = new Set(), pad = $('gpad');
let own = null, ticked = false, m = null, full = +store('sg.full') || 0, off = 0, grab = null, pull = null, spin = 0, calm = 0, lookedFor = 0, last = 0, looking = true, facing = true, lastAim = 0, lastArm = 0, wasArm = 0, struck = 0, mine = null, shown = 0, power = null;
const FULL = 620, speed = () => full || FULL, shotOf = q => clubShot(q, { full: speed(), real: !!m0().real, need: m0().putt ? m0().need : 0, own }), m0 = () => m || mine || {}, value = s => s.putt ? s.speed : s.power;
/* ---- sounds: with the phone pointing at the ground, these say what is going on ---- */
const chime = () => { snd.tone(988, 985, .5, .4, 'triangle'); setTimeout(() => snd.tone(1319, 1315, .6, .34, 'triangle'), 95); }, tock = (p, putt) => { if (putt) { snd.tone(720, 640, .06, .5, 'triangle'); snd.noise(1900, 2, .03, .4); return; } snd.noise(3000, .8, .05, .9); snd.tone(1650 + p * 500, 900, .06, .5, 'triangle'); snd.tone(240, 120, .09, .7); };
/* ---- what the phone shows ---- */
const metres = d => d < 10 ? d.toFixed(1) + ' m' : round(d) + ' m';
function ring(text, on) { const e = $('gring'); if (e.textContent !== text) e.textContent = text; e.className = on || ''; }
function say() { if (!m) return; if (!motion()) { ring(pull && pull.down ? 'Let go\nto hit' : 'Pull down,\nthen let go', pull && pull.down ? 'on' : ''); return; } if (now() - shown < 1900 && power != null) return; ring(looking ? 'Point at the\nground to swing' : !R.ready ? 'Hold still…' : R.held ? 'Swing!' : 'Practise, or\nhold to hit', !looking && R.ready ? R.held ? 'on ready' : 'on' : ''); }
function bar(v) { $('gpow').style.setProperty('--p', v == null ? 0 : clamp(m0().putt ? v / m0().need / 2 : v / 1.12, 0, 1)); $('gpow').style.setProperty('--n', m0().putt ? .5 : clamp(m0().need / 1.12, 0, 1)); }
function set(q) {
  const was = m; m = q || null; $('golf').hidden = !m; if (!m) { grab = pull = null; return; } if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* older phones */ }
  if (!was || was.n !== m.n) { if (now() - struck > 700) R.forget(); off = 0; power = null; shown = 0; thumbs.clear(); grab = pull = null; } if (!was || was.club !== m.club || was.n !== m.n) { own = learnt(); if (now() - struck > 700) { R.set({ putt: !!m.putt, hand: left() ? -1 : 1 }); R.forget(); } power = null; }
  $('gname').textContent = m.name; $('gto').textContent = `${metres(m.far)} to the hole`; $('ghow').textContent = m.how; $('gless').disabled = $('gmore').disabled = !m.swap; $('gtip').textContent = m.first ? 'Slide here to aim.\nThen grip the lower end with both hands' : 'Slide to aim'; bar(power); say();
}
/* ---- the phone's motion ---- */
// Is a swing being read now? The look at the hands goes on for a moment after the ball has gone.
const busy = () => !!m || now() - struck < 700;
function orient(e, q) {
  const n = now(), t = abs(n - e.timeStamp) < 120 && e.timeStamp > last ? e.timeStamp : n, dt = last ? min(200, t - last) : 16; last = t; if (!busy()) return; const up = clubMaths.turn(q, [0, 1, 0])[2], out = clubMaths.turn(q, [0, 0, 1])[2], see = up > -.12 && out > -.1; calm = spin < 45 ? calm + dt : 0; lookedFor = see ? lookedFor + dt : 0;
  // Pointing down with a thumb on the glass is a club that is held to hit. It stays so all through the swing, until the thumb lifts or the player looks at the screen again.
  const rest = lookedFor > 350 && calm > 250; if (R.held ? rest || !thumbs.size : thumbs.size && !see) { R.hold(!R.held, t); if (!R.held && rest) thumbs.clear(); } facing = see; looking = !R.held && see && (looking || rest); /* at the top of a swing the screen can face the player too, but it is not at rest there */ if (looking && rest && R.home && n - struck > 700) R.forget();
  const g = R.orient(t, q); arm(t); if (g && m) {
    if (g.k === 'ready') { chime(); sure({ k: 'set', n: m.n }); }
    if (g.k === 'hit' && n - struck > 900) { const s = shotOf({ ...g, face: 0, path: 0, thru: 0, putt: m.putt }), v = value(s); if (v < m.need * (m.putt ? .3 : .2)) { snd.whoosh(); } /* a twitch, not a swing */ else { mine = { ...m }; struck = n; tock(clamp(g.peak / speed(), 0, 1), m.putt); flash(); sure({ k: 'strike', n: m.n, [m.putt ? 'speed' : 'power']: +v.toFixed(3) }); } }
    if (g.k === 'whoosh') snd.whoosh();
    if (g.k === 'practice') { const s = shotOf(g); power = value(s); shown = n; bar(power); const v = power / m.need; ring(`Practice\n${v > 1.12 ? 'too much' : v < .88 ? 'not enough' : 'just right'}`, 'on'); sure({ k: 'practice', n: m.n, [m.putt ? 'speed' : 'power']: +power.toFixed(3) }); }
  }
  if (g && g.k === 'shot' && mine && n - struck < 900) { const s = shotOfMine(g); if (!mine.putt && mine.need > .93) { full = clamp(round(full ? full + (g.peak - full) * .25 : g.peak), 300, 1500); store('sg.full', full); } sure({ k: 'shot', n: mine.n, [mine.putt ? 'speed' : 'power']: +value(s).toFixed(3), start: +s.start.toFixed(2), bend: +s.bend.toFixed(3), peak: g.peak, back: g.back, thru: g.thru }); mine = null; }
  if (m) say();
}
const shotOfMine = g => clubShot(g, { full: full || g.peak, real: !!mine.real, need: mine.putt ? mine.need : 0, own });
const learnt = () => { try { const o = JSON.parse(store('sg.putt') || 'null'); return o && o.at > 0 && o.curve > 0 ? o : null; } catch { return null; } }; // this player's own stroke, from the putting test
// The player on the TV moves the club along with the phone.
// On a putt the strength bar goes along: it fills as the club goes back, and stays there on the way through. v: the speed that this stroke would give.
let filling = null; function fill() {
  if (!m || !m.putt || !motion() || now() - struck < 1500) { filling = null; return null; } const top = looking || !R.home ? 0 : R.now.top; if (top < 2.5) { ticked = false; if (filling) { filling = 0; bar(0); } return filling; }
  filling = value(shotOf({ putt: true, back: top, peak: 999, face: 0, path: 0 })); power = null; bar(filling); if (!m.real && !ticked && top >= puttBack(m.need, own) * .93) { ticked = true; snd.tone(560, 556, .07, .28, 'triangle'); } /* the easier way of playing: a soft tick once the club has gone back about far enough */ return filling;
}
function arm(t) { const v = fill(), a = !m || looking || !R.home || R.now.way == null ? 0 : R.now.way; if (t - lastArm < fresh() || abs(a - wasArm) < 1 && (a || !wasArm) && t - lastArm < 500 || !a && !wasArm) return; lastArm = t; wasArm = a; fast({ k: 'arm', a: round(a), ...(v == null ? 0 : { v: +v.toFixed(2) }) }); }
/* ---- thumbs ---- */
const reach = () => m.putt ? 18 : 44, send = end => { const s = { k: 'aim', n: m.n, a: +off.toFixed(2) }; if (end) sure({ ...s, end: true }); else if (now() - lastAim > fresh()) { lastAim = now(); fast(s); } };
pad.addEventListener('pointerdown', e => { if (!m) return; thumbs.add(e.pointerId); if (!grab && (looking || !motion() || facing && calm > 120 && !R.held)) grab = { id: e.pointerId, x: e.clientX, y: e.clientY, a: off }; });
addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id || !m || R.held) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!motion() && (pull || dy > 30 && dy > abs(dx) * 1.4)) { pull = { down: dy > 40, v: clamp((dy - 30) / 230, 0, 1), dx }; power = m.putt ? pull.v * 2 * m.need : pull.v * 1.12; bar(power); say(); return; } if (spin > 80 && motion() || abs(dx) < 8 && !grab.on) return; grab.on = true; off = clamp(grab.a - dx / pad.clientWidth * -reach(), -120, 120); $('gslide').style.setProperty('--x', `${dx * .5}px`); send(false); });
const up = e => { thumbs.delete(e.pointerId); if (!grab || e.pointerId !== grab.id) return; const g = grab, p = pull; grab = pull = null; $('gslide').style.setProperty('--x', '0px'); if (!m) return; if (p) { if (p.down && p.v > .04) { const s = m.putt ? { speed: +(p.v * 2 * m.need).toFixed(3) } : { power: +(p.v * 1.12).toFixed(3), bend: abs(p.dx) > 40 ? +clamp((abs(p.dx) - 40) / 110 * sign(p.dx), -1, 1).toFixed(2) : 0 }; tock(p.v, m.putt); flash(); sure({ k: 'strike', n: m.n, ...s }); sure({ k: 'shot', n: m.n, ...s }); } else { power = null; bar(null); } say(); return; } if (g.on) send(true); };
addEventListener('pointerup', up); addEventListener('pointercancel', up); for (const k of ['touchstart', 'gesturestart']) document.addEventListener(k, e => { if (m && e.target.closest && e.target.closest('#gpad')) e.preventDefault(); }, { passive: false });
$('gless').onclick = () => m && sure({ k: 'club', n: m.n, d: -1 }); $('gmore').onclick = () => m && sure({ k: 'club', n: m.n, d: 1 });
return { set, orient, get busy() { return busy(); }, motion(r) { spin = spin * .6 + hypot(r.alpha, r.beta, r.gamma) * .4; }, get full() { return full; }, get R() { return R; }, get m() { return m; } };
};
