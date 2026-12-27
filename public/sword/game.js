// game.js: duels on the TV. main.js looks after joining, the menu and the phones for every sport, and hands duels over to this.
globalThis.SWORDGAME = function (host) {
'use strict';
const { $, opt, seats, here, lead, tell, feel, snd, lookOf, guided, save } = host, { min, max, abs, cos, sin, PI, hypot, random: Q } = Math, clamp = (v, a, b) => max(a, min(b, v)), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const B = opt.sword = { level: 0, wins: 2, place: 'hangar', time: 'sunset', light: 'low', ...opt.sword }, CPUS = ['kai', 'mei', 'bruno'], COATS = { kai: '#46a0c8', mei: '#e77fa8', bruno: '#3a9a55' }; let M = null, map = [], demo = true, timer = 0; const keys = { guard: false, line: 0 };

/* ---- sound ---- */
const T = (f, e, d, v, k) => snd.tone(f, e, d, v, k), W = (f, q, d, v, a) => snd.noise(f, q, d, v, a), later = (ms, f) => setTimeout(f, ms), S = {
  cut(p) { T(820 + p * 300, 1350 + p * 420, .16, .13, 'triangle'); W(4200, 1.4, .13, .16, .02); W(1150 + p * 700, 1, .14, .12 + p * .1, .03); },
  hit(p) { for (let i = 0; i < 4; i++) later(i * 18, () => W(3600 + Q() * 3600, 2.2, .03, .34)); T(190, 74, .17, .55 + p * .3, 'triangle'); W(420, .9, .1, .42); W(1500, 1, .04, .22); }, block() { T(1320, 1310, .34, .2, 'triangle'); T(2640, 2610, .22, .09); W(2300, 1.8, .06, .3); for (let i = 0; i < 6; i++) later(i * 24, () => W(4000 + Q() * 3500, 2.2, .03, .3)); },
  gong() { T(196, 194, 1.5, .34); T(293, 290, 1.1, .18); T(523, 517, .8, .09); W(900, .7, .25, .12, .01); }, fight() { T(131, 58, .4, .8); W(230, .7, .16, .5); }, splash() { W(700, .5, .8, .5, .02); W(2600, .6, .55, .24, .05); later(180, () => W(420, .6, .7, .25, .08)); }, thump() { T(110, 52, .26, .8); W(300, .7, .2, .45); }, tell() { T(1760, 1980, .1, .07, 'triangle'); }, win() { [523, 659, 784, 1047].forEach((f, i) => later(i * 90, () => T(f, f * .995, .4, .14, 'triangle'))); }
};

/* ---- the menu ---- */
const people = () => here().slice(0, 4);
// Everybody chooses the colour of their own sword on their own phone. Choosing one that somebody else has swaps the two.
const chosen = host.load('si.blades', {}), SHADES = Object.keys(BLADES), shade = f => { const p = people(); for (const q of p) if (!BLADES[q.blade] || p.some(o => o !== q && o.blade === q.blade && p.indexOf(o) < p.indexOf(q))) q.blade = [chosen[q.id], ...SHADES].find(k => BLADES[k] && !p.some(o => o !== q && o.blade === k)); return f.blade; };
const recolour = (f, k) => { const old = shade(f), other = people().find(q => q !== f && shade(q) === k); f.blade = k; chosen[f.id] = k; if (other) { other.blade = old; chosen[other.id] = old; } save('si.blades', chosen); };
const mine = f => people().includes(f) ? [['Your sword', SHADES.map(k => ['s.blade.' + k, BLADES[k][0], shade(f) === k, BLADES[k][1]])]] : [];
function rows() { const n = people().length, out = []; if (n < 2) out.push(['Computer', DUEL.LEVELS.map((l, i) => ['s.level.' + i, l.name, B.level === i])]); out.push([n > 2 ? 'First to win, the winner stays on' : 'Match', [[1, n > 2 ? '1 round' : '1 round'], [2, n > 2 ? '2 rounds' : 'Best of 3'], [3, n > 2 ? '3 rounds' : 'Best of 5']].map(([k, t]) => ['s.wins.' + k, t, B.wins === k])], ['Place', Object.entries(ARENA.PLACES).map(([k, t]) => ['s.place.' + k, t, B.place === k])]); if (B.place === 'drum') out.push(['Time of day', Object.entries(ARENA.LOOKS).map(([k, t]) => ['s.time.' + k, t, B.time === k])]); else out.push(['Light', Object.entries(ARENA.LIGHTS[B.place]).map(([k, t]) => ['s.light.' + k, t, B.light === k])]); return out; }
// On the TV every player's name shows the colour of their sword. The keyboard player changes theirs by clicking it.
const badge = f => people().includes(f) ? { tint: BLADES[shade(f)][1], label: `${BLADES[f.blade][0]} sword`, next: 's.blade.' + SHADES[(SHADES.indexOf(f.blade) + 1) % SHADES.length] } : null;
function press(c, f) { const g = /^s\.(\w+)\.(\w+)$/.exec(c); if (!g) return false; const [, k, v] = g; if (k === 'blade') { const who = f || people().find(q => q.keys); if (who && BLADES[v]) { recolour(who, v); startDemo(); } return true; } B[k] = k === 'level' || k === 'wins' ? +v : v; save('si.opt', opt); if (/place|time|light/.test(k)) { ARENA.go(B.time, B.place, B.light); ARENA.duel(true); host.card(); startDemo(); } return true; }

/* ---- what the TV shows round the picture ---- */
const nameOf = i => map[i].o.name, face = i => { const e = el('img', 'face'); e.src = `faces/${map[i].o.id}.png`; e.alt = ''; e.style.background = map[i].color; return e; }, many = () => map.filter(q => q.f).length > 1;
function hud(on) { $('duel').hidden = !on; if (!on) return; const n = DUELSTAGE.views; if ($('duelcols').children.length !== n) $('duelcols').replaceChildren(...Array.from({ length: n }, () => { const c = el('div', 'col'), w = el('div', 'word out'), l = el('div', 'less'); l.hidden = true; c.append(w, l); return c; })); }
function board() { if (demo) return; hud(true); const pips = i => { const s = el('span', 'pips'); for (let k = 0; k < M.need; k++) s.append(el('i', k < M.players[i].wins ? 'on' : '')); s.style.setProperty('--p', map[i].color); return s; }, side = (i, r) => { const d = el('div', 'who' + (r ? ' r' : '')); d.append(face(i), el('u', '', nameOf(i)), pips(i)); return d; }, [a, b] = M.f; $('duelbar').className = DUELSTAGE.views > 1 ? 'two' : ''; $('duelbar').replaceChildren(side(a.i), side(b.i, true)); const rest = M.queue.slice(2); $('duelnext').hidden = !rest.length; $('duelnext').replaceChildren(el('span', '', 'Next'), ...rest.map(i => { const d = el('div', 'who'); d.append(face(i), el('u', '', nameOf(i)), pips(i)); return d; })); }
function word(text, best, small, k, low) { [...$('duelcols').children].forEach((c, n) => { if (k != null && n !== k) return; const w = c.children[0], s = c.children[1]; w.textContent = text; w.className = 'word out' + (best ? ' top' : '') + (low ? ' low' : ''); s.textContent = small || ''; s.hidden = !small; s.className = 'less up'; if (text) { void w.offsetWidth; w.classList.add('go'); } }); }

/* ---- a match ---- */
function begin(list, o) { M = duelMatch({ players: list.map(q => ({ human: !!q.f, left: !!(q.f && q.f.left), level: q.level ?? 1 })), on: event, ...o }); map = list; DUELSTAGE.set(M, map.map((q, i) => ({ ...q.o, left: !!(q.f && q.f.left), color: q.color, blade: BLADES[q.blade][1] }))); M.start(); }
function startDemo() { clearTimeout(timer); demo = true; hud(false); const a = Q() * CAST.length | 0, b = (a + 1 + (Q() * (CAST.length - 1) | 0)) % CAST.length; const p = people(), first = p.length ? shade(p[0]) : 'blue', second = p.length > 1 ? shade(p[1]) : first === 'red' ? 'blue' : 'red'; begin([[a, 0, first], [b, 1, second]].map(([k, i, blade]) => ({ o: { ...CAST[k], ...KITS[i] }, color: KITS[i].color, level: 1 + i, blade })), { wins: 2, intro: 1.2 }); }
function start() { const p = people(), list = p.map(f => ({ f, o: lookOf(f), color: f.color, blade: shade(f) })); if (p.length === 1) list.push({ blade: list[0].blade === 'red' ? 'blue' : 'red', o: RIVALS[CPUS[B.level]], color: COATS[CPUS[B.level]], level: B.level }); demo = false; clearTimeout(timer); keys.guard = false; begin(list, { wins: B.wins }); for (const f of here()) f.told = ''; advise(); }
function event(k, d) {
  DUELSTAGE.tell(k, d); if (demo) { if (k === 'over') timer = later(1200, () => demo && host.phase() === 'menu' && startDemo()); return; } const f = i => map[i].f;
  if (k === 'intro') { board(); word(M.need > 1 || M.many ? 'Round ' + M.round : 'Ready?', false, M.f.some(q => q.p.human && f(q.i).motion) ? 'Point your sword at the TV' : ''); S.gong(); advise(); } if (k === 'fight') { word('Fight!', true); later(800, () => M && M.state === 'fight' && word('')); S.fight(); advise(); }
  if (k === 'cut') { S.cut(d.power); if (d.f.p.human) d.f.swing = { a: d.angle, t: M.T }; } if (k === 'tell') S.tell(); if (k === 'hit') { S.hit(d.power); snd.cheer(.18); feel(f(d.f.i), 'hit'); feel(f(d.g.i), 'hurt'); } if (k === 'block') { S.block(); feel(f(d.f.i), 'clang'); feel(f(d.g.i), 'perfect'); if (!many()) d.g.p.human ? word('Blocked!', true) : word('Blocked', false, 'Slash along their sword to get past it'); else word('Blocked!', true, '', DUELSTAGE.views > 1 ? M.f.indexOf(d.g) : 0); later(750, () => M && M.state === 'fight' && word('')); } if (k === 'clash') { S.block(); feel(f(d.f.i), 'clang'); feel(f(d.g.i), 'clang'); }
  if (k === 'fall') { board(); const w = d.w.i, me = !many() && map.length === 2; word(''); later(DUELSTAGE.FACE * 1000 + 80, () => M && M.state === 'fall' && word(me && f(w) ? 'You win the round!' : `${nameOf(w)} wins the round${f(w) ? '!' : ''}`, !!f(w), '', null, true)); f(w) ? snd.cheer(.9) : snd.aww(); advise(); }
  if (k === 'over') { word(''); if (host.phase() === 'match') { host.end(); finish(d); } }
}
function finish({ order }) { const w = order[0], h = $('card').querySelector('h2'); $('duelbar').replaceChildren(); $('duelnext').hidden = true; h.textContent = !many() ? map[w.i].f ? 'You win!' : `${nameOf(w.i)} wins!` : `${nameOf(w.i)} wins!`; $('card').querySelector('p').textContent = order.map(p => `${nameOf(p.i)}: ${p.wins} round${p.wins === 1 ? '' : 's'}, ${p.hits} hit${p.hits === 1 ? '' : 's'}, ${p.blocks} block${p.blocks === 1 ? '' : 's'}`).join('\n'); S.win(); snd.cheer(1); }

/* ---- the phones ---- */
const playerOf = f => { const i = map.findIndex(q => q.f === f); return i < 0 || demo ? null : M.players[i]; };
function advise() {
  if (demo || host.phase() !== 'match' || host.paused()) return; const L = lead(); for (const f of here()) {
    const p = playerOf(f), small = f === L ? 'Pause' : undefined, more = { quiet: true, small }; if (!p) { tell(f, { ...more, text: 'A duel is on.\nYou join the next one' }); continue; } const me = M.of(p.i), guide = many() ? undefined : guided(f);
    if (!me) { const n = M.queue.indexOf(p.i) - 1; tell(f, { ...more, text: `${nameOf(M.f[0].i)} against\n${nameOf(M.f[1].i)}`, sub: n === 1 ? 'You’re next' : `You’re number ${n} in the line` }); } else if (M.state === 'intro') tell(f, { ...more, guide, text: 'Point your sword\nat the TV', sub: M.round === 1 && f.motion ? 'Swing to slash.\nHold your thumb on the screen to guard' : undefined, duel: { on: true, aim: true } }); else if (M.state === 'fight') tell(f, { ...more, guide, text: '', duel: { on: true } }); else tell(f, { ...more, text: M.last && M.last.w === me ? 'You win the round!' : 'Off you go!', sub: `Rounds won: ${p.wins}` });
  }
}
function heard(f, q) {
  const p = playerOf(f), me = p && p.human && M.of(p.i); if (!me || host.paused()) return; if (q.k === 'blade' && Array.isArray(q.b)) { const b = q.b.map(Number); if (b.length === 6 && b.every(isFinite)) { me.across = b.slice(0, 3); M.blade(p.i, b.slice(3)); if (hypot(b[3], b[4]) > .3) me.line = Math.atan2(b[4], b[3]) * 180 / PI; me.real = M.T; } }
  else if (q.k === 'cut') M.cut(p.i, +q.a || 0, +q.p || 0); else if (q.k === 'guard') { const line = q.line == null ? undefined : +q.line || 0; if (line != null) me.held = line; M.guard(p.i, !!q.on, line); }
}
// Where the sword points for somebody who has no motion sensor or plays on the keyboard.
function pose(f, dt) { if (!f.p.human || f.real && M.T - f.real < 1) return; const s = f.swing && M.T - f.swing.t < .4 ? (M.T - f.swing.t) / .4 : 1, a = f.swing ? f.swing.a * PI / 180 : 0, l = (f.held ?? 0) * PI / 180, to = s < 1 ? s < .22 ? [-cos(a) * .7, -sin(a) * .7 + .1, .7] : [cos(a) * .9, sin(a) * .85, .4] : f.guard ? [cos(l) * .93, sin(l) * .93, .32] : [.14, .6, .78], n = hypot(...to), k = 1 - Math.exp(-dt * (s < 1 ? 30 : 13)); f.dir = f.dir.map((v, i) => v + (to[i] / n - v) * k); f.across = null; }
const away = (f, back) => { const p = playerOf(f); if (p) { M.takeOver(p.i, back); advise(); } };

/* ---- the keyboard: arrows slash, space guards. While guarding, up or down stands the sword upright, left or right lays it level ---- */
function keyed(e, down) { const f = seats.find(s => s && s.keys && s.here), p = f && playerOf(f); if (!p) return false; if (e.key === ' ' || e.key === 'Shift') { keys.guard = down; const me = M.of(p.i); if (me) me.held = keys.line; M.guard(p.i, down, keys.line); return true; } const a = { ArrowRight: 0, ArrowUp: 90, ArrowLeft: 180, ArrowDown: -90 }[e.key]; if (a == null || !down) return a != null; if (keys.guard) { keys.line = a % 180 ? 90 : 0; const me = M.of(p.i); if (me) me.held = keys.line; M.guard(p.i, true, keys.line); } else M.cut(p.i, a, .5); return true; }

function frame(t, dt) {
  const go = host.paused() ? 0 : dt; if (go) { for (const f of M.f) pose(f, go); for (let n = max(1, Math.ceil(go / .017)), i = 0; i < n; i++) M.step(go / n); }
  DUELSTAGE.draw(t, dt, { menu: demo, shift: demo && innerWidth > innerHeight ? .3 : 0, paused: !go, guide: f => !many() && map[f.i].f && guided(map[f.i].f), land: wet => { if (!demo) wet ? S.splash() : S.thump(); } });
}
return { rows, mine, badge, press, startDemo, start, heard, away, advise, frame, keyed, many, plain: true, enter() { ARENA.go(B.time, B.place, B.light); ARENA.duel(true); }, leave() { clearTimeout(timer); hud(false); DUELSTAGE.clear(); ARENA.duel(false); ARENA.leave(); }, stop() {}, get open() { return ARENA.open; }, get m() { return M; }, get map() { return map; }, get place() { return B.place; } };
};
