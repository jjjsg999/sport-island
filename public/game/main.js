// main.js: joining, the menu, the warm-up, the match, and what each phone is told.
if (globalThis.SHOW) {
const $ = i => document.getElementById(i), now = () => performance.now(), { min, max, abs, random: R } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }, sess = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
const QUICK = /[?&]quick/.test(location.search), hex = c => '#' + c.toString(16).padStart(6, '0'), mid = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 : null; };
const opt = { mode: 'cpu', court: COURT, level: 0, games: 2, look: 'day', pair: 0, ...load('si.opt', {}) }, shifts = load('si.shifts', {}); opt.court = COURT;
let code = sess('si.code') || NET.code(), id = sess('si.pc') || NET.id(); sess('si.code', code); sess('si.pc', id);
const seats = [null, null, null, null]; let link, phase = 'menu', m = null, map = [], frame = 0, stop = 0, paused = false, warm = null, first = 0, demo = true;

/* ---- sound from the TV ---- */
let ac = null, nb = null; const snd = {
  init() { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } } catch { ac = null; } setTimeout(() => $('sound').hidden = !!ac && ac.state === 'running', 200); },
  noise(f, q, d, v, a = .002) { if (!ac || ac.state !== 'running') return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g).connect(ac.destination); s.start(t, R() * .5); s.stop(t + a + d + .05); },
  tone(f, e, d, v, ty = 'sine') { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); },
  hit(p, best) { this.noise(1500 + p * 900, 1.1, .06, .4 + p * .3); this.tone(330 + p * 150, 130, .12, .4, 'triangle'); if (best) { this.tone(1320, 1310, .35, .12); this.tone(1980, 1970, .3, .07); } }, bounce() { this.tone(190, 85, .09, .28); this.noise(700, 1, .03, .13); }, whoosh() { this.noise(900, .8, .14, .1, .05); }, cheer(v) { this.noise(1100, .5, 1.4, .22 * v, .18); this.noise(2300, .7, 1.1, .1 * v, .25); }, aww() { this.noise(480, 1.2, .9, .14, .15); }, pick() { this.tone(660, 880, .08, .12, 'triangle'); } };

/* ---- phones ---- */
function open() {
  link = screenLink({ room: code, id, down(c) { if (c === 4001) { code = NET.code(); sess('si.code', code); link.stop(); open(); card(); return false; } if (c === 4002) { $('line').textContent = 'The game is open in another window'; return false; } },
    join(f, q) { let i = seats.indexOf(f); if (i < 0) i = seats.findIndex(s => !s); if (i < 0) i = seats.findIndex(s => !s.here); if (i < 0) return; seats[i] = f; f.n = i + 1; Object.assign(f, { motion: q.motion, left: !!q.left, color: KITS[i].color }); claim(f, f.chose ? f.who : q.who || f.who, f.chose || !!q.who); f.told = ''; back(f); menu(); },
    left(f) { setTimeout(() => { if (!f.here) { menu(); const a = actorOf(f); if (a && phase === 'match' && !f.here) { m.takeOver(a, false); tags(); } } }, 5000); menu(); }, on: heard });
}
// Each character is for one player at a time. One that was handed out makes way for someone who really picks it.
const others = f => seats.filter(x => x && x !== f && x.here), freeFor = f => id => !others(f).some(x => x.who === id && x.chose), lookOf = f => ({ ...CAST_BY[f.who], ...KITS[f.n - 1] });
function claim(f, want, chose) {
  const ok = CAST_BY[want] && freeFor(f)(want); if (ok) { f.who = want; f.chose = !!chose; const held = others(f).find(x => x.who === want); if (held) { held.who = null; claim(held); } }
  else if (!f.who || others(f).some(x => x.who === f.who)) { f.who = CAST.map(c => c.id).find(id => !others(f).some(x => x.who === id)); f.chose = false; }
  seat(f);
}
function seat(f) { if (!f.keys) link.say(f, { k: 'seat', n: f.n, who: f.who, chose: f.chose, court: opt.court }); }
// Another court: its colours, clothes and world, here and on every phone.
function goTo(id) { if (id === COURT || !THEMES[id]) return; opt.court = id; useCourt(id); dress(); WORLD.court(id); for (const f of seats) if (f) { f.color = KITS[f.n - 1].color; seat(f); } card(); startDemo(); }
const here = () => seats.filter(f => f && f.here), actorOf = f => map.find(q => q.f === f)?.a;
const tell = (f, h) => { if (!f || f.keys || !f.here) return; const s = JSON.stringify(h); if (f.told !== s) { f.told = s; link.say(f, { k: 'hint', ...h }); } }, feel = (f, kind) => f && !f.keys && link.quick(f, { k: 'feel', kind });
function back(f) { const a = actorOf(f); if (phase === 'match' && a) { m.takeOver(a, true); tags(); advise(); } else if (phase !== 'menu') tell(f, { text: 'A match is on.\nYou join the next one' }); }
const shiftOf = f => shifts[f.id] ?? (f.keys ? 40 : f.motion ? -190 : 20), gameTime = t => m.T + (t - frame) / 1000;
function heard(f, q) {
  if (q.k === 'swing') { if (phase === 'warm') warm.swing(f, q); else if (phase === 'match' && !paused) swung(f, q.t, q.power); else if (phase === 'menu') { feel(f, 'hit'); f.tried = true; menu(); } }
  else if (q.k === 'peak') { const a = actorOf(f); if (phase === 'match' && a) m.power(a, q.power); }
  else if (q.k === 'tap') { if (/^who\./.test(q.c)) { if (phase === 'menu') { claim(f, q.c.slice(4), true); snd.pick(); menu(); } } else if (q.c) press(q.c, f); else if (phase === 'match' && !paused) { const a = actorOf(f); if (a && m.state === 'serve' && m.server === a) m.swing(a, m.T); } else if (phase === 'menu' && lead() === f) press('play'); }
}
function swung(f, t, pw) { const a = actorOf(f); if (!a || !a.human) return; const r = m.swing(a, gameTime(t - shiftOf(f)), pw); if (r === 'miss') feel(f, 'miss'); if (f.keys) snd.whoosh(); }
function card() { const q = qrcode(0, 'M'), at = new URL('../swing/phone', location.href.replace(/[?#].*/, '')).href + '#' + code + '.g'; q.addData(at); q.make(); const n = q.getModuleCount(), c = $('qr'), s = 10; c.width = c.height = (n + 2) * s; const g = c.getContext('2d'); g.fillStyle = THEME.ui.panel; g.fillRect(0, 0, c.width, c.height); g.fillStyle = THEME.ui.ink; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 1) * s, (y + 1) * s, s, s); $('addr').textContent = at.replace(/^https?:\/\//, ''); }

/* ---- the menu, on the TV and on the first player's phone ---- */
const lead = () => here().find(f => !f.keys) || here()[0], PAIRS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
function modes(p) { return p.length === 2 ? [['vs', 'Against each other'], ['team', 'Together']] : p.length === 3 ? PAIRS.map((_, i) => ['pair' + i, `${CAST_BY[p[2 - i].who].name} with the computer`]) : p.length === 4 ? PAIRS.map((q, i) => ['pair' + i, q.map(t => t.map(k => CAST_BY[p[k].who].name).join(' & ')).join(' v ')]) : []; }
function rows() { const p = here(), md = modes(p), out = []; if (md.length) out.push(['Teams', md.map(([k, t]) => [k, t, p.length > 2 ? k === 'pair' + opt.pair : k === (opt.mode === 'team' ? 'team' : 'vs')])]); out.push([p.length > 1 && !(p.length === 2 && opt.mode === 'team') ? 'Timing' : 'Computer', TENNIS.LEVELS.map((l, i) => ['level' + i, l.name, opt.level === i])], ['Match', [[1, '1 game'], [2, 'First to 2'], [3, 'First to 3']].map(([n, t]) => ['games' + n, t, opt.games === n])], ['Court', Object.keys(THEMES).map(k => ['court.' + k, THEMES[k].label, opt.court === k])], ['Time of day', [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']].map(([k, t]) => ['look.' + k, t, opt.look === k])]); return out; }
function press(c, f) {
  snd.pick(); if (phase === 'end' || paused) { if (c === 'again') paused ? resume() : start(); else if (c === 'menu') toMenu(); return; } if (c === 'pause') { pause(); return; } if (phase !== 'menu') return;
  if (c === 'play') { start(); return; } if (c === 'vs' || c === 'team') opt.mode = c; const g = /^(level|games|pair)(\d)$/.exec(c), l = /^look\.(\w+)$/.exec(c), at = /^court\.(\w+)$/.exec(c); if (g) opt[g[1]] = +g[2]; if (l) { opt.look = l[1]; WORLD.look(opt.look); } if (at) goTo(at[1]); if (c === 'rewarm') { for (const q of here()) delete shifts[q.id]; save('si.shifts', shifts); } save('si.opt', opt); menu();
}
function menu() {
  if (phase !== 'menu') return; const p = here(), L = lead();
  $('list').replaceChildren(...[0, 1, 2, 3].map(i => { const f = seats[i], li = document.createElement('li'), on = f && f.here, d = document.createElement(on ? 'img' : 'i'), s = document.createElement('span'); d.className = on ? 'face' : 'dot'; d.style.background = on ? KITS[i].color : 'color-mix(in srgb, var(--ink) 22%, var(--panel))'; if (on) { d.src = `faces/${f.who}.png`; d.alt = ''; } s.textContent = on ? `${CAST_BY[f.who].name}${f.keys ? ', keyboard' : f.motion ? '' : ', swiping'}` : 'Scan to join'; if (on && f.keys) { li.style.cursor = 'pointer'; li.title = 'Change character'; li.onclick = () => { const at = CAST.findIndex(c => c.id === f.who), free = freeFor(f); for (let k = 1; k <= CAST.length; k++) { const c = CAST[(at + k) % CAST.length]; if (free(c.id)) { claim(f, c.id, true); break; } } menu(); }; } if (!on) li.className = 'none'; li.append(d, s); return li; }));
  $('rows').replaceChildren(...rows().map(([t, items]) => { const r = document.createElement('div'), s = document.createElement('span'), d = document.createElement('div'); r.className = 'row'; r.style.marginBottom = '.7em'; s.textContent = t; d.append(...items.map(([k, x, on]) => { const b = document.createElement('button'); b.textContent = x; b.setAttribute('aria-pressed', !!on); b.onclick = () => press(k); return b; })); r.append(s, d); return r; }));
  $('play').disabled = !p.length; $('play').textContent = p.length ? 'Play' : 'Waiting for a player'; $('keys').hidden = p.length > 3 && !p.some(f => f.keys); $('panel').className = p.length > 2 ? 'full' : ''; $('keys').textContent = p.some(f => f.keys) ? 'Leave with the keyboard' : 'Join with the keyboard'; $('line').textContent = p.length ? 'Tennis on the harbourfront' : 'Scan the code with your phone to play tennis';
  const known = p.some(f => shifts[f.id] != null), cast = f => ({ me: f.who, taken: p.filter(x => x !== f && x.chose).map(x => x.who) }); for (const f of p) f === L ? tell(f, { text: '', rows: [...rows(), ...(known ? [['', [['rewarm', 'Redo the warm-up', false]]]] : [])], btn: 'Play', cast: cast(f) }) : tell(f, { text: 'Pick your player,\nthen try a swing', sub: `${CAST_BY[L.who].name} starts the match`, cast: cast(f), open: true });
}
function toMenu() { phase = 'menu'; paused = false; $('card').hidden = $('score').hidden = $('rally').hidden = $('warm').hidden = $('split').hidden = $('h1').hidden = true; $('panel').hidden = $('logo').hidden = false; document.body.className = ''; layout(1); startDemo(); tags(); for (const f of here()) f.told = ''; menu(); }
$('play').onclick = () => { snd.init(); press('play'); }; $('keys').onclick = () => { snd.init(); const k = seats.findIndex(f => f && f.keys); if (k >= 0) seats[k] = null; else { const i = seats.findIndex(s => !s || !s.here); if (i >= 0) { seats[i] = { id: 'keys', keys: true, here: true, n: i + 1, color: KITS[i].color }; claim(seats[i]); } } menu(); };
$('yes').onclick = () => press('again'); $('no').onclick = () => press('menu'); $('sound').onclick = () => snd.init(); addEventListener('pointerdown', () => snd.init()); $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); document.addEventListener('fullscreenchange', () => $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen');
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'Escape') { if (phase === 'match') paused ? resume() : pause(); else if (phase !== 'menu') toMenu(); return; } const k = seats.find(f => f && f.keys && f.here); if (k && phase === 'match' && !paused && [' ', 'Enter', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); snd.init(); swung(k, now(), .6); } });

/* ---- the picture around the picture ---- */
let views = 1; function layout(n) { views = n; document.body.classList.toggle('two', n > 1); $('h1').hidden = $('split').hidden = n < 2; for (const i of [0, 1]) Object.assign($('h' + i).style, { left: i * 50 + '%', width: n > 1 ? '50%' : '100%' }); }
function call(view, text, hold, color) { const c = $('h' + (view < views ? view : 0)).firstElementChild, s = document.createElement('span'); s.textContent = text; if (text === 'Perfect!') s.className = 'best'; else if (color) s.style.setProperty('--tone', color); c.replaceChildren(s); c.className = 'call'; void c.offsetWidth; c.classList.add(hold ? 'hold' : 'go'); }
const nameOf = q => q.o.name, side = t => map.filter(q => q.a.team === t), teamName = t => { const s = side(t); return s.length === 1 ? (views === 1 && s[0].f && !s[0].cpu && map.filter(q => q.f).length === 1 ? 'You' : nameOf(s[0])) : s.map(nameOf).join(' and '); };
function board() { const s = m.score(); [...$('score').children].forEach((d, t) => { const [dots, u, em, b] = d.children; const who = opt.court + side(t).map(q => q.o.id).join(); if (dots.dataset.who !== who) { dots.dataset.who = who; dots.replaceChildren(...side(t).map(q => { const i = document.createElement('img'); i.src = `faces/${q.o.id}.png`; i.alt = ''; i.style.background = q.f ? q.f.color : `color-mix(in srgb, ${hex(q.o.shirt)} 70%, var(--ink))`; return i; })); } u.textContent = teamName(t); em.textContent = m.games[t]; b.textContent = s[t]; d.className = m.server && m.server.team === t ? 'srv' : ''; }); }
function tags() { for (const t of [0, 1]) { const el = $('h' + t).lastElementChild; el.replaceChildren(...(views > 1 || side(0).length > 1 ? side(t).filter(() => t < views).map(q => { const s = document.createElement('span'), i = document.createElement('i'); i.className = 'dot'; i.style.background = q.f ? q.f.color : hex(q.o.shirt); if (!q.f) i.style.boxShadow = 'inset 0 0 0 2px ' + hex(q.o.accent); s.append(i, nameOf(q) + (q.f && !q.a.human ? ', played by the computer' : '')); return s; }) : [])); } }

/* ---- a match ---- */
const CPU = [['kai', 'mei'], ['mei', 'bruno'], ['bruno', 'kai']];
function teams() { const p = here(), c = CPU[opt.level].map(k => ({ o: RIVALS[k] })), h = f => ({ f, o: lookOf(f) }); if (p.length === 1) return [[h(p[0])], [c[0]]]; if (p.length === 2) return opt.mode === 'team' ? [[h(p[0]), h(p[1])], c] : [[h(p[0])], [h(p[1])]]; const q = [...p.map(h)]; if (p.length === 3) { const lone = q.splice(2 - opt.pair, 1)[0]; return [q, [lone, { o: RIVALS.kai, cpu: true }]]; } return PAIRS[opt.pair].map(t => t.map(i => q[i])); }
function begin(t, o) { m = tennisMatch({ teams: t.map(s => s.map(q => ({ human: !!q.f, left: q.f && q.f.left, level: q.cpu ? max(1, opt.level) : undefined }))), level: opt.level, games: opt.games, first, on: event, ...o }); map = m.actors.map(a => ({ a, ...t[a.team][a.slot] })); const pl = SHOW.cast(map.map(q => q.o)); map.forEach((q, i) => q.p = pl[i]); SHOW.wideFor(m.dbl); }
function startDemo() { demo = true; first = 0; const a = R() * CAST.length | 0, b = (a + 1 + (R() * (CAST.length - 1) | 0)) % CAST.length; begin([[{ o: { ...CAST[a], ...KITS[0] } }], [{ o: { ...CAST[b], ...KITS[1] } }]], { level: 1, games: 99 }); }
async function start() {
  if (!here().length) return; const t = teams(), need = here().filter(f => !f.keys && shifts[f.id] == null); $('panel').hidden = $('logo').hidden = $('card').hidden = true; document.body.classList.add('playing');
  if (need.length) { phase = 'warm'; await warmUp(need); if (phase !== 'warm') return; }
  demo = false; phase = 'match'; const two = t.every(s => s.some(q => q.f)); layout(two ? 2 : 1); m = null; begin(t); $('score').hidden = $('rally').hidden = false; $('rally').textContent = ''; board(); tags(); for (const f of here()) f.told = ''; advise(); first ^= 1;
}
function advise() { if (phase !== 'match') return; const small = 'Pause'; for (const { f, a } of map) if (f) { const s = m.server === a, L = f === lead() ? small : undefined; tell(f, m.state === 'serve' && s ? { text: 'Your serve.\nSwing up to toss', btn: 'Toss', small: L, feel: TENNIS.FEEL.serve } : m.state === 'toss' && s ? { text: 'Now hit it!', sub: 'Best at the top', small: L, feel: TENNIS.FEEL.toss } : { text: 'Swing when the ball\nreaches you', small: L, feel: TENNIS.FEEL.rally }); } }
const say = (q, text) => call(views > 1 ? q.a.team : 0, text, false, map.filter(x => x.f && x.a.team === q.a.team).length > 1 ? q.f.color : '');
const WHY = { net: ['Into the net!', 'Into the net'], out: ['Out!', 'Out'], winner: ['Winner!', 'Missed'], ace: ['Ace!', 'Ace'] };
function event(k, d) {
  if (k === 'hit') { const q = map[d.a.i], hot = d.q === 2; SHOW.heat(0, hot ? q.f ? q.f.color : THEME.ui.hi : 0xffffff, hot ? .2 : .1); SHOW.ring(d.p, hot ? 1.5 : .8, hot ? THEME.ui.hi : 0xffffff); if (!demo) { snd.hit(d.pw, hot && q.f); feel(q.f, hot ? 'perfect' : 'hit'); if (hot && q.f) { SHOW.burst(d.p, 12); SHOW.kick(views > 1 ? d.a.team : 0); stop = .05; } $('rally').textContent = 'Rally ' + m.rally; if (d.serve) advise(); if (q.f && d.a.human && d.aim != null) say(q, d.q === 2 ? 'Perfect!' : d.aim < -.35 ? '← Left' : d.aim > .35 ? 'Right →' : 'Good'); } }
  if (k === 'bounce') { SHOW.ring(d.p, .7, 0xffffff, true); if (!demo) snd.bounce(); }
  if (k === 'serve') { SHOW.cool(0); if (demo || !m) return; board(); advise(); const s = m.score(); if (d.again) call(d.a.team, 'Toss again'); else if (m.pts[0] + m.pts[1]) { const [a, b] = m.pts, t = a >= 3 && b >= 3 ? a === b ? 'Deuce' : 'Advantage ' + teamName(a > b ? 0 : 1).replace('You', 'you') : `${s[0]} – ${s[1]}`; for (let v = 0; v < views; v++) call(v, v && !/[A-Z]/.test(t) ? `${s[1]} – ${s[0]}` : t, true); } }
  if (demo) { if (k === 'point') { WORLD.cheer(.4); } return; }
  if (k === 'toss') advise();
  if (k === 'judge' && d.miss) say(map[d.a.i], 'Too late');
  if (k === 'point') { WORLD.cheer(1); snd.cheer(views > 1 || d.team === 0 ? 1 : .5); if (views === 1 && d.team) snd.aww(); setTimeout(() => { for (let v = 0; v < views; v++) call(v, v !== d.team && d.why === 'winner' && d.soon ? 'Too early' : WHY[d.why][v === d.team ? 0 : 1], true); }, 60); board(); }
  if (k === 'game') setTimeout(() => { if (phase === 'match') for (let v = 0; v < views; v++) call(v, `Game, ${teamName(d.team).replace('You', 'you')}`, true); }, 1500);
  if (k === 'match') setTimeout(() => { if (phase === 'match') finish(d.team); }, 2400);
}
function finish(t) { phase = 'end'; const n = teamName(t); $('card').hidden = false; $('card').querySelector('h2').textContent = n === 'You' ? 'You win!' : n + (side(t).length > 1 ? ' win!' : ' wins!'); const best = map.filter(q => q.f).map(q => `${map.filter(x => x.f).length > 1 ? nameOf(q) + ': ' : ''}${q.a.perfect} perfect hit${q.a.perfect === 1 ? '' : 's'}`).join('\n'); $('card').querySelector('p').textContent = `${m.games[0]} – ${m.games[1]} in games. Longest rally: ${m.best}\n${best}`; $('yes').textContent = 'Play again'; WORLD.cheer(1); snd.cheer(1); for (const f of here()) tell(f, f === lead() ? { text: 'Good game!', rows: [['', [['again', 'Play again', true], ['menu', 'Menu', false]]]] } : { text: 'Good game!' }); }
function pause() { if (phase !== 'match' || paused) return; paused = true; $('card').hidden = false; $('card').querySelector('h2').textContent = 'Paused'; $('card').querySelector('p').textContent = 'Take a breather'; $('yes').textContent = 'Carry on'; for (const f of here()) tell(f, f === lead() ? { text: 'Paused', rows: [['', [['again', 'Carry on', true], ['menu', 'Menu', false]]]] } : { text: 'Paused' }); }
function resume() { paused = false; $('card').hidden = true; advise(); }

/* ---- the warm-up: learns how far ahead of the ball each person starts to swing, and how late this TV is ---- */
function warmUp(list) {
  return new Promise(done => {
    const N = QUICK ? 5 : 7, GAP = 2.2, n = list.length, base = performance.now() / 1000, beats = Array.from({ length: N }, (_, i) => base + 3.4 + i * GAP), FLY = 1.3, DROP = .45, pl = SHOW.cast(list.map(lookOf)); layout(1); SHOW.wideFor(n > 2); $('warm').hidden = false; $('warm').lastElementChild.textContent = 'Hit each ball as the ring closes on it'; for (const f of list) tell(f, { text: 'Warm-up.\nHit each ball as the ring closes' }); for (const f of here()) if (!list.includes(f)) tell(f, { text: 'The others are warming up' });
    const P = list.map((f, i) => { const x = (i - (n - 1) / 2) * 3.2 - (f.left ? -.6 : .6), a = { i, team: 0, side: 1, human: true, left: f.left, x, z: 11.6, tx: x, tz: 11.6, from: 0, vx: 0, kind: 'F', sw: null }, cxx = x + (f.left ? -1 : 1) * TENNIS.OF; return { f, a, p: pl[i], C: { x: cxx, y: 1.1, z: 11.4 }, got: [], out: null, k: 0 }; });
    const path = (q, left) => { if (left > DROP) { const u = 1 - (left - DROP) / (FLY - DROP); return { x: q.C.x * lerp(.35, 1, u * .8), y: .1 + 1.4 * (1 - u) + 4 * 1.2 * u * (1 - u), z: lerp(-11, 5, u) }; } const u = 1 - left / DROP; return { x: q.C.x * lerp(.87, 1, u), y: .1 + (q.C.y - .1) * (1.75 * u - .75 * u * u), z: lerp(5, q.C.z, u) }; };
    warm = { swing(f, s) { const q = P.find(x => x.f === f); if (!q) return; const t = s.t / 1000, b = beats.reduce((a, c) => abs(t + .12 - c) < abs(t + .12 - a) ? c : a), e = t - b; if (e < -.65 || e > .4 || q.got.some(g => g.b === b)) return; q.got.push({ b, e }); const T = now() / 1000, th = max(T + .05, b); q.a.sw = { t0: T, th, kind: 'F' }; q.out = { b, th, x: (R() - .5) * 5, done: false }; },
      state(q, T) { const b = beats.find(b => T < b + .3 && !(q.out && q.out.b === b && T >= q.out.th)); return b; }, frame(T, dt) {
        const f = { views: 1, balls: [], guides: [], spot: [], follow: [0] }; for (const q of P) { const b = this.state(q, T), at = t => { const l = (b ?? T) - t; return l > 0 ? path(q, l) : { x: q.C.x, y: q.C.y - 1.2 * -l, z: q.C.z + 9 * -l }; }, fake = { T, state: 'rally', server: null, shot: b != null ? { to: q.a, tc: b, inn: true } : null, at };
          let ball = null; if (q.out && T >= q.out.th && T < q.out.th + 1) { if (!q.out.done) { q.out.done = true; const p = q.p.sweet(new THREE.Vector3()); q.out.from = { x: p.x, y: p.y, z: p.z }; SHOW.ring(p, 1, THEME.ui.hi); snd.hit(.6); feel(q.f, 'hit'); } const u = T - q.out.th; ball = { x: lerp(q.out.from.x, q.out.x, u), y: q.out.from.y + 5.4 * u - 5.6 * u * u, z: lerp(q.out.from.z, -11, u) }; } else if (b != null && b - T < FLY) { ball = at(T); if (b - T < .85 && b - T > -.05) f.guides.push({ p: q.C, left: b - T, color: q.f.color, reach: .25, team: 0 }); }
          q.p.step(q.a, fake, ball || q.C, dt); f.balls.push(ball); }
        if (T > beats[N - 1] + 1.3) { for (const q of P) { const g = q.got.filter(x => x.b !== beats[0]).map(x => x.e * 1000); shifts[q.f.id] = Math.round(g.length >= N * .5 ? mid(g) : q.f.motion ? -190 : 20); } save('si.shifts', shifts); warm = null; $('warm').hidden = true; done(); } return f; } };
  });
}

/* ---- every frame ---- */
let last = 0, slow = 0, count = 0; const moods = a => m.state === 'over' || m.state === 'end' ? a.team === m.winner ? 'win' : 'sad' : null;
function match(dt) {
  frame = now(); let g = dt; if (stop > 0) { stop -= dt; g = dt * .08; } if (!paused && phase !== 'end') for (let n = max(1, Math.ceil(g / .0085)), i = 0; i < n; i++) m.step(g / n); else m.T += dt * (phase === 'end');
  for (const q of map) q.p.step(q.a, m, m.ball, paused ? 0 : max(g, .001), moods(q.a));
  const s = m.shot, a = s && s.to, on = a && a.human && !demo && (m.state === 'toss' || m.state === 'rally' && s.inn) && !a.pend, left = on ? s.tc - m.T : 9, r = on ? m.reach(a) : 1, f = { views: demo ? 1 : views, menu: demo, shift: demo && innerWidth > innerHeight ? .3 : 0, balls: [{ ...m.ball, still: m.state === 'serve' }], guides: [], spot: [null, null], follow: [0, 1].map(t => m.dbl ? m.ball.x * .1 : (m.teams[t][0].x * .3 + m.ball.x * .1)), deep: [0, 1].map(t => max(...m.teams[t].map(q => max(abs(q.z), abs(q.tz))))) };
  if (on) { const col = map[a.i].f.color; if (left < .85 && left > -.1) f.guides.push({ p: s.C, left, color: col, reach: r, team: a.team }); if (left < r + .4 && left > -r) f.spot[a.team] = { ...m.spot(a, m.aimAt(a, -left, m.state === 'toss' ? 'S' : a.kind)), on: left < r, color: m.dbl ? col : THEME.ui.hi }; }
  return f;
}
function loop(ms) {
  requestAnimationFrame(loop); const t = ms / 1000, dt = min(.05, t - last || .016); last = t; if (++count > 60 && count < 900) { slow = max(0, slow + (dt > .024 ? 1 : -.5)); if (slow > 60) { SHOW.slower(); slow = 0; } } if (document.hidden) return;
  SHOW.draw(t, dt, warm ? warm.frame(now() / 1000, dt) : match(dt));
}
let wake = null; const awake = async () => { try { if (!wake && !document.hidden && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch { /* not allowed right now */ } }; awake(); document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', awake);
WORLD.look(opt.look); open(); card(); toMenu(); snd.init(); requestAnimationFrame(loop);
globalThis.GAME = { seats, opt, shifts, get m() { return m; }, get phase() { return phase; }, get code() { return code; }, get map() { return map; }, press, match, get warm() { return warm; } };
}
