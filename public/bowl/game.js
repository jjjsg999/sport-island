// game.js: bowling on the TV. main.js looks after joining, the menu and the phones for every sport, and hands bowling over to this.

globalThis.BOWLGAME = function (host) {
'use strict';
const { $, opt, seats, here, lead, tell, feel, snd, lookOf, guided, save, load, cue, jingles } = host, { min, max, abs, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const B = opt.bowl = { how: 'turns', frames: 10, place: 'roof', sound: 'heavy', alone: 1, party: 0, ...opt.bowl }, rails = load('si.rails', {}), bests = load('si.bests', {}), CPUS = ['kai', 'mei', 'bruno'], COATS = { kai: '#46586b', mei: '#e77fa8', bruno: '#3a9a55' };
let M = null, map = [], demo = true, lane = null, laneFor = null, timer = 0, last = null; const best = REPLAY.reel(); const key = { left: 0, right: 0, down: 0, up: 0 };

/* ---- sound: pins and rolling from sound.js, everything else shared with tennis ---- */
function pins() { const ac = host.ac(); if (!ac) return null; if (!lane || lane.id !== B.sound || laneFor !== ac) { if (lane) lane.close(); lane = LANESOUND.make(ac, B.sound); laneFor = ac; } return lane; }
const beep = (f, e, d, v, t) => snd.tone(f, e, d, v, t), thud = () => { beep(120, 52, .2, .8); snd.noise(260, .8, .16, .6); }, chime = a => a.forEach((f, i) => setTimeout(() => beep(f, f * .995, .35, .14, 'triangle'), i * 90));

/* ---- the menu ---- */
const people = () => here().slice(0, 4), withCpu = n => n < 4 ? B[n > 1 ? 'party' : 'alone'] : 0;
function rows(prefs) {
  const n = people().length, c = withCpu(n), out = []; if (prefs) return [['Pin sound', Object.entries(LANESOUND.STYLES).map(([k, s]) => ['b.sound.' + k, s.label, B.sound === k])]];
  if (n < 4) out.push(['Computer', ['Off', ...BOWLING.LEVELS.map(l => l.name)].map((t, i) => ['b.cpu.' + i, t, c === i])]);
  if (n + (c ? 1 : 0) > 1) out.push(['How to play', [['turns', 'Take turns'], ['lanes', 'Side by side']].map(([k, t]) => ['b.how.' + k, t, B.how === k])]);
  out.push(['Game', [[5, 'Quick, 5 frames'], [10, '10 frames']].map(([k, t]) => ['b.frames.' + k, t, B.frames === k])], ['Place', Object.entries(PLACES).map(([k, p]) => ['b.place.' + k, p.label, B.place === k])]); return out;
}
function press(c) {
  const g = /^b\.(\w+)\.(\w+)$/.exec(c); if (!g) return false; const [, k, v] = g; if (k === 'cpu') B[people().length > 1 ? 'party' : 'alone'] = +v; else if (k === 'frames') B.frames = +v; else B[k] = v; save('si.opt', opt);
  if (k === 'place') { ALLEY.go(v); host.card(); } if (k === 'sound') { const s = pins(); if (s && sample) s.crash(sample); else if (s) ROLLER.roll({ x: .05, speed: 8, angle: 0, spin: 0 }, null, r => { sample = r; if (lane) lane.crash(r); }); } return true;
}
let sample = null;

/* ---- the score, for one person or for all ---- */
const marks = f => { let first = true, prev = 0; return f.balls.map(v => { let m; if (first && v === 10) return 'X'; if (!first && prev + v === 10) { first = true; prev = 0; return '/'; } m = v ? String(v) : '–'; first = !first; prev = first ? 0 : v; return m; }).join(''); };
const face = q => { const i = el('img', 'face'); i.src = `faces/${q.o.id}.png`; i.alt = ''; i.style.background = q.color; return i; }, nameOf = q => q.o.name;
function cells(p) { const s = M.score(p.i); return s.frames.map((f, i) => { const d = el('div', i === s.frame && p.state !== 'done' ? 'on' : ''); d.append(el('b', '', marks(f)), el('i', '', f.total ?? '')); return d; }); }
function board() {
  if (demo) return; const many = BOWLSTAGE.cols > 1; $('bowlsheet').hidden = many; if (!many) $('bowlsheet').replaceChildren(...M.players.map((p, i) => { const r = el('div', 'line' + (i === M.turn && !M.over ? ' go' : '')), n = el('u', '', nameOf(map[i])); r.style.setProperty('--n', M.N); r.append(face(map[i]), n, ...cells(p), el('em', '', M.score(i).total)); return r; }));
  else M.players.forEach((p, i) => { const c = $('bowlcols').children[i], h = el('div', 'head'), r = el('div', 'line'); r.style.setProperty('--n', M.N); h.append(face(map[i]), el('u', '', nameOf(map[i])), el('em', '', M.score(i).total)); r.append(...cells(p)); c.querySelector('.strip').replaceChildren(h, r); });
}
function word(i, text, best, small) { const c = $('bowlcols').children[BOWLSTAGE.cols > 1 ? i : 0], w = c.querySelector('.word'), s = c.querySelector('.less'); w.textContent = text; w.className = 'word out' + (best ? ' best' : ''); s.className = 'less' + (best ? ' low' : ''); s.textContent = small || ''; s.hidden = !small; if (text) { void w.offsetWidth; w.classList.add('go'); } }
function banner(p) { const b = $('bowlturn'); b.replaceChildren(face(map[p.i]), el('span', '', nameOf(map[p.i]))); b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }

/* ---- a game ---- */
const many = () => map.filter(q => q.f).length > 1, ROW = [, 'Strike!', 'Double!', 'Turkey!'];
function begin(list, o) { M = bowlMatch({ players: list.map(q => ({ human: !!q.f, left: !!(q.f && q.f.left), level: q.level ?? 1, rails: !!(q.f && rails[q.f.id]) })), roller: (o, p, d) => ROLLER.roll(o, p, d), on: event, ...o }); map = list; BOWLSTAGE.set(M, map.map(q => ({ o: q.o, left: q.f && q.f.left, color: q.color }))); hud(!demo); M.start(); }
function startDemo() { demo = true; const a = Math.random() * CAST.length | 0; begin([{ o: { ...CAST[a], ...KITS[a % 4] }, color: KITS[a % 4].color, level: 2 }], { frames: 10, how: 'turns' }); }
function hud(on) { $('bowl').hidden = !on; $('bowlturn').hidden = true; if (!on) return; const n = BOWLSTAGE.cols; $('bowlcols').replaceChildren(...Array.from({ length: n }, () => { const c = el('div', 'col'), s = el('div', 'strip'), w = el('div', 'word out'), l = el('div', 'less'); l.hidden = true; s.hidden = n < 2; c.append(s, w, l); return c; })); }
function start() {
  best.clear();
  const p = people(), c = withCpu(p.length), list = p.map(f => ({ f, o: lookOf(f), color: f.color })); if (c) list.push({ o: RIVALS[CPUS[c - 1]], color: COATS[CPUS[c - 1]], level: c - 1 });
  cue('bowl.start', { people: list.filter(q => q.f).length }); demo = false; last = null; clearTimeout(timer); begin(list, { frames: B.frames, how: list.length > 1 ? B.how : 'turns' }); board(); for (const f of here()) f.told = ''; advise(); if (M.how === 'turns' && list.length > 1) banner(M.players[0]);
}
function event(k, d) {
  BOWLSTAGE.tell(k, d); const p = d.p, q = p && map[p.i]; if (demo) { if (k === 'over') timer = setTimeout(() => demo && host.phase() === 'menu' && startDemo(), 3500); return; }
  if (k === 'release') cue('bowl.release', { mine: !!q.f }); if (k === 'result') cue('bowl.result', { kind: d.kind, streak: d.streak || 0, down: d.down, mine: !!q.f }); if (k === 'turn' && !d.first) { cue('bowl.turn', { mine: !!q.f }); banner(p); chime([660, 880]); feel(q.f, 'turn'); } if (k === 'aim') { word(p.i, ''); board(); advise(); }
  if (k === 'release') { thud(); advise(); } if (k === 'crash') { const s = pins(); if (s && d.r) s.crash(d.r); if (d.r && d.r.gutter) beep(150, 70, .3, .4); }
  if (k === 'result') {
    const strike = d.kind === 'strike', good = strike || d.kind === 'spare', text = strike ? ROW[d.streak] || d.streak + ' in a row!' : d.kind === 'spare' ? 'Spare!' : d.kind === 'gutter' ? 'Gutter' : d.kind === 'miss' ? 'Missed' : String(d.down), c = p.o.spin || 0;
    word(p.i, text, good, !many() && q.f ? `${round(p.o.speed * 3.6)} km/h${abs(c) < .06 ? '' : `, curving ${c < 0 ? 'left' : 'right'}`}` : ''); p.said = text; if (strike) { jingles() || chime([523, 659, 784, 1047]); snd.cheer(q.f ? 1 : .4); } else if (d.kind === 'spare') { jingles() || chime([660, 880, 1175]); snd.cheer(.5); } else if (d.kind === 'gutter' && q.f) snd.aww(); feel(q.f, strike ? 'perfect' : good ? 'hit' : 'none'); board(); advise();
    // The best throws are shown again. The one that ends the game is kept for the highlights, which follow at once.
    const r = p.r, fresh = r.spots.length === 10, score = REPLAY.RULES.bowl({ people: !!q.f, kind: d.kind, streak: d.streak, fresh, left: r.left, had: r.spots }), last = M.last(p); p.see = null;
    if (r.frames.length && r.down.length) { const clip = BOWLSTAGE.clip(p.i); best.add(clip, score, last && score > 0); if (!last && REPLAY.wants(host.replays(), score)) p.see = clip; }
  }
  if (k === 'over') last = { left: 1.3, order: d.order }; // the final score comes a moment later, also when somebody pauses in between
}
function finish(order) {
  M.players.forEach(p => { word(p.i, ''); column(p, false); }); const top = order[0], tie = order.filter(q => q.total === top.total), humans = map.filter(q => q.f), h = $('card').querySelector('h2'), me = humans.length === 1 && map[top.p.i] === humans[0]; const news = []; for (const q of order) { const f = map[q.p.i].f; if (!f) continue; const b = bests[f.id] ||= {}, was = b[M.N] || 0; if (q.total > was) { b[M.N] = q.total; if (was) news.push(`New best for ${nameOf(map[q.p.i])}!`); } } save('si.bests', bests);
  h.textContent = order.length === 1 ? `Score ${top.total}` : tie.length > 1 ? 'It’s a draw!' : me ? 'You win!' : `${nameOf(map[top.p.i])} wins!`; $('card').querySelector('p').textContent = [...(order.length > 1 ? order.map((q, i) => `${i + 1}. ${nameOf(map[q.p.i])}: ${q.total}`) : [`${top.p.strikes} strike${top.p.strikes === 1 ? '' : 's'}, ${top.p.spares} spare${top.p.spares === 1 ? '' : 's'}`, ...(news.length || humans.length !== 1 ? [] : [`Best so far: ${bests[humans[0].f.id][M.N]}`])]), ...news].join('\n');
  cue('bowl.end', { won: !!map[top.p.i].f, score: top.total }); if (humans.length) { snd.cheer(1); jingles() || chime([523, 659, 784, 1047]); }
}

// A throw again. When people take turns it fills the TV; side by side, it stays in that player's own column and nobody else has to stop.
const crash = r => { const s = pins(); if (s) s.crash(r); }, column = (p, on) => { const c = $('bowlcols').children[p.i]; if (c) c.classList.toggle('again', on); };
function again() { for (const p of M.players) if (p.see && p.state === 'show' && p.t > 1.05) { const q = p.see; p.see = null; if (M.how === 'lanes') { M.hold(p.i, true); column(p, true); snd.sweep(); BOWLSTAGE.again(p.i, q, crash, () => { M.hold(p.i, false); M.hurry(p.i, .8); column(p, false); advise(); }); advise(); } else host.replay(BOWLSTAGE.film(q, crash), () => M.hurry(p.i, 1.5)); } }

/* ---- the phones ---- */
const playerOf = f => { const i = map.findIndex(q => q.f === f); return i < 0 || demo ? null : M.players[i]; };
function advise() {
  if (demo || host.phase() !== 'match' || host.paused()) return; const L = lead(); for (const f of here()) {
    const p = playerOf(f), small = p || f === L ? 'Pause' : undefined; if (!p) { tell(f, { text: 'A game is on.\nYou join the next one', quiet: true, small }); continue; } const guide = guided(f), side = !!rails[f.id], score = M.score(p.i).total, more = { quiet: true, small, guide, rails: side };
    if (p.state === 'aim' && p.human) tell(f, { ...more, text: '', lane: { n: p.count, x: +p.x.toFixed(3), pins: (p.standing || BOWLING.full()).map(q => q.i), tip: p.count < 2 } });
    else if (p.state === 'roll') tell(f, { ...more, text: 'Watch the pins!' }); else if (BOWLSTAGE.showing(p.i)) tell(f, { ...more, text: 'Replay', btn: 'Skip' }); else if (p.state === 'show') tell(f, { ...more, text: p.said || '', sub: score ? `Score ${score}` : '' });
    else if (p.state === 'done') tell(f, { ...more, text: `You scored\n${score}`, sub: M.over ? '' : 'The others are still bowling' }); else { const now = M.players[M.turn], n = M.players.length, next = (M.turn + 1) % n === p.i; tell(f, { ...more, text: `${nameOf(map[now.i])} is bowling`, sub: `${next ? 'You’re next. ' : ''}${score ? 'Score ' + score : ''}` }); }
  }
}
function heard(f, q) {
  const p = playerOf(f); if (p && q.k === 'tap' && q.c === 'rails') { flipRails(f); return; } if (!p || host.paused()) return; const i = p.i; if (q.k === 'tap' && !q.c) BOWLSTAGE.skip(i); else if (q.k === 'line') M.aim(i, +q.x || 0); else if (q.k === 'arm') M.arm(i, +q.a || 0); else if (q.k === 'face') M.face(i, +q.a || 0); else if (q.k === 'go') M.go(i, +q.speed || 6, +q.angle || 0, +q.spin || 0); else if (q.k === 'throw') M.throw(i, q);
}
function flipRails(f) { rails[f.id] = !rails[f.id]; save('si.rails', rails); const p = playerOf(f); if (p) { p.rails = rails[f.id]; if (p.state === 'aim') BOWLSTAGE.rails(p.i, p.rails); } snd.pick(); host.paused() ? host.resting() : advise(); }
const away = (f, back) => { const p = playerOf(f); if (p) { M.takeOver(p.i, back); board(); advise(); } };

/* ---- the keyboard: arrows line up, hold and let go of space to bowl, an arrow held while letting go curves the ball ---- */
function keyed(e, down) {
  const f = seats.find(s => s && s.keys && s.here), p = f && playerOf(f); if (!p) return false; const k = { ArrowLeft: 'left', ArrowRight: 'right', ' ': 'down', Enter: 'down' }[e.key]; if (!k) { if (down && e.key.toLowerCase() === 'r') { flipRails(f); return true; } return false; }
  if (k === 'down') { if (down && BOWLSTAGE.showing(p.i)) { BOWLSTAGE.skip(p.i); return true; } if (down) { if (p.state === 'aim' && !key.down && !key.up) key.down = host.now(); } else if (key.down) { key.up = host.now(); key.held = (key.up - key.down) / 1000; key.down = 0; } } else key[k] = down ? 1 : 0; return true;
}
function keys(dt) {
  const f = seats.find(s => s && s.keys && s.here), p = f && playerOf(f); if (!p || p.state !== 'aim' || !p.human) { key.down = key.up = 0; return; } const way = key.right - key.left;
  if (key.down) { M.arm(p.i, -118 * min(1, (host.now() - key.down) / 450)); } else if (key.up) { const u = (host.now() - key.up) / 210; M.arm(p.i, -118 + 78 * min(1, u)); if (u >= 1) { key.up = 0; M.throw(p.i, { speed: 5 + 5 * clamp((key.held - .15) / 1, 0, 1), spin: way * .8, angle: (Math.random() - .5) * .012 }); } } else if (way) M.aim(p.i, p.x + way * dt * .34);
}

/* ---- every frame ---- */
function frame(t, dt) {
  const go = host.paused() ? 0 : dt; if (go) { keys(go); const p = M.players[M.turn], slow = !demo && BOWLSTAGE.cols === 1 && p.state === 'roll' && p.hit && p.r && p.r.down.length === 10 && p.at * 60 - p.way.path.length < 19; M.step(go * (slow ? .6 : 1)); if (!demo) again(); if (last && (last.left -= go) <= 0) { const q = last; last = null; if (!demo && host.phase() === 'match') { host.end(); finish(q.order); host.highlights(best.pick().map(q => BOWLSTAGE.film(q, crash))); } } }
  if (!demo && lane) { const r = M.players.filter(p => p.state === 'roll' && !p.hit); lane.rumble(go && r.length ? r.some(p => !p.way.gutter) ? .5 : .3 : 0, r.length ? clamp(r[0].at * 60 / r[0].way.path.length, 0, 1) : 0); }
  BOWLSTAGE.draw(t, dt, { menu: demo, shift: demo && innerWidth > innerHeight ? .3 : 0, guide: p => { const f = map[p.i].f; return !f || !guided(f) ? 0 : many() ? .5 : .85; } });
}
return { tip: 'Tap a sound to hear it', aids: f => playerOf(f) ? { guide: guided(f), rails: !!rails[f.id] } : {}, rows, press, startDemo, start, heard, away, advise, frame, keyed, many, board,
  enter() { ALLEY.go(B.place); }, leave() { clearTimeout(timer); if (lane) lane.rumble(0); hud(false); BOWLSTAGE.clear(); ALLEY.leave(); }, stop() { clearTimeout(timer); if (lane) lane.rumble(0); }, get open() { return ALLEY.open; }, get m() { return M; }, get map() { return map; }, get place() { return B.place; } };
};
