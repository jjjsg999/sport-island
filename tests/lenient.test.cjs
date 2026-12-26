// What real play threw up on 26 December: a movement mistaken for a swing just before the real one, and a quick hit straight after the toss.
// A pretend arm goes through the phone's detector and into a real match.
require('../public/swing/detect.js'); require('../public/game/tennis.js'); const { arm, stroke } = require('./motion.cjs'); const LEAD = .19; // how long before the ball a person starts the swing, as measured
let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, F = 1000 / 60;
// target: -1 early, 0 on time, 1 late. The arm swings as that target comes up, follows through and comes home.
function game({ falseMove, serveGap, points = 40, level = 0, lift = 750, target = 0, hard = 1 }) {
  const m = tennisMatch({ teams: [[{ human: true }], [{}]], level, games: 99, random: R, on(k, d) { if (k === 'hit' && d.a.human) { d.serve ? served++ : (hits++, right += m.shot.k.n === target, off.push(Math.abs(lastE))); } if (k === 'judge' && d.e != null) lastE = d.e; if (k === 'serve' && d.again) again++; } }), a = m.actors[0], A = arm(), det = swingDetector(); det.knows('order xyz');
  let t = 0, served = 0, hits = 0, right = 0, balls = 0, tosses = 0, again = 0, lastE = 0, done = null, wait = 0, n = 0; const off = [], felt = []; for (; t < 1500; t += F) { const [r, e] = A.read(t); det.orient(t, ...e); det.motion(t, r); }
  const t0 = t; while (n++ < 300000 && balls + tosses < points) {
    t += F; const T = m.T, s = m.shot, ms = x => t + (x - T) * 1000;
    if (m.state === 'serve' && m.server === a && T > wait && T - a.from > 1.2) { wait = T + 3; if (serveGap != null) { tosses++; const at = t + 60; A.add({ at, ms: 260, turn: [lift, 0, 0] }, { at: at + serveGap * 1000 - 230, ms: 260, turn: [260, 0, 0] }, { at: at + serveGap * 1000, ms: 240, turn: [-1300, 0, 150] }, { at: at + serveGap * 1000 + 330, ms: 500, turn: [260, 0, 0] }); } else A.add(stroke(t + 80, 'overhead', .8)); }
    if (serveGap == null && m.state === 'toss' && s && s !== done && s.to === a) { done = s; A.add(stroke(ms(s.tc - LEAD), 'overhead')); }
    if (m.state === 'rally' && s && s.to === a && s.inn && s !== done && s.tc - T < 1.15) { done = s; balls++; const k = a.kind === 'B' ? -1 : 1, at = ms(s.tc + m.zone(a).best[target + 1] - LEAD); A.add(stroke(at, a.kind === 'B' ? 'backhand' : 'forehand', hard)); if (falseMove) A.add({ at: at - falseMove.before * 1000, ms: 270, turn: [60, 90, -k * falseMove.speed] }, { at: at - 700, ms: 900, turn: [120, 60, 40] }); }
    if (m.state !== felt[0]) felt.unshift(m.state); if (felt.length > 3) felt.pop(); det.set((m.server === a && TENNIS.FEEL[felt[1] === 'serve' && m.state === 'toss' && T - (s ? s.segs[0].t : 0) < .03 ? 'serve' : m.state]) || TENNIS.FEEL.rally); const [r, e] = A.read(t); det.orient(t, ...e); const g = det.motion(t, r); if (g && g.k === 'swing') m.swing(a, m.T + (g.t - t) / 1000 + LEAD, g.power, g.side); else if (g) m.power(a, g.power, g.side); m.step(F / 1000);
  } return { returned: balls ? hits / balls : 1, right: hits ? right / hits : 1, served: tosses ? Math.min(1, served / tosses) : 1, balls, tosses, off: off.sort((x, y) => x - y)[off.length >> 1] };
}
let bad = 0; const pc = x => String(Math.round(x * 100)).padStart(3) + '%', row = (n, x, want, more = '') => { const ok = x >= want; if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', n.padEnd(58), pc(x), more); };
{ const g = game({ points: 80 }); row('ordinary play: balls returned', g.returned, .95, `off by ${Math.round(g.off * 1000)} ms`); }
for (const level of [0, 1, 2]) for (const [target, name] of [[-1, 'early'], [0, 'on time'], [1, 'late']]) for (const hard of [.8, 1.3]) { const g = game({ points: 60, target, level, hard }); row(`${TENNIS.LEVELS[level].name}, ${hard > 1 ? 'hard' : 'gentle'} swings ${name}: went to that target`, g.right * g.returned, .9); }
for (const speed of [480, 620, 800]) for (const before of [.75, .55, .4, .28, .18]) { const g = game({ falseMove: { before, speed }, points: 60 }); row(`moved at ${speed}°/s, ${before * 1000} ms before the real swing: returned`, g.returned, .93, `off by ${Math.round(g.off * 1000)} ms`); }
for (const before of [.5, .38, .28]) for (const [target, name] of [[-1, 'early'], [0, 'on time'], [1, 'late']]) { const g = game({ falseMove: { before, speed: 650 }, points: 60, target }); row(`moved ${before * 1000} ms before swinging ${name}: went to that target`, g.right * g.returned, .9); }
// Serves on their own: one lift, one hit, straight from the start of a match, each a little different.
function serve(lift, gap, k) {
  let hit = null; const m = tennisMatch({ teams: [[{ human: true }], [{}]], random: R, on(e, d) { if (e === 'hit' && d.a.human && hit == null) hit = m.T; } }), a = m.actors[0], A = arm({ seed: 11 + k * 37, noise: 30 + k % 5 * 12 }), det = swingDetector(); det.knows('order xyz'); let was = 'serve', log = [];
  const at = 1400 + k * 7, j = 1 + ((k * 13) % 9 - 4) * .03; if (k % 3 === 0) A.add(stroke(at - 1250, k % 2 ? 'forehand' : 'backhand')); // sometimes the last swing has only just ended
  A.add({ at, ms: 260, turn: [lift * j, lift * .25 * (k % 3 - 1), 0] }, { at: at + gap * 1000 - 230, ms: 260, turn: [260, 0, 0] }, { at: at + gap * 1000, ms: 240, turn: [-1250 * j, 0, 150] }, { at: at + gap * 1000 + 330, ms: 500, turn: [260, 0, 0] });
  for (let t = 0; t < at + gap * 1000 + 1200; t += F) { det.set(TENNIS.FEEL[was] || TENNIS.FEEL.rally); was = m.state; const [r, e] = A.read(t); det.orient(t, ...e); const g = det.motion(t, r); if (g) log.push(g.k + Math.round(t - at) + ' ' + m.state); if (g && g.k === 'swing') m.swing(a, m.T + LEAD, g.power, g.side); else if (g) m.power(a, g.power, g.side); m.step(F / 1000); }
  if (hit == null && process.argv.includes('--show')) console.log('   missed', lift, gap, k, log.join(', ')); return hit != null;
}
for (const lift of [360, 500, 750, 1100]) for (const gap of [.3, .4, .5, .65, .8, 1, 1.2]) { let n = 0; for (let k = 0; k < 60; k++) n += serve(lift, gap, k); row(`toss at ${lift}°/s, hit ${gap * 1000} ms later: served first time`, n / 60, .95); }
// Timing + swing: people swing gently and hard, straight and to either side, after four ordinary strokes.
for (const kind of ['forehand', 'backhand']) for (const turned of [15, 25]) {
  const A = arm({ home: 260, seed: 9 + turned }), det = swingDetector(), u = {}, got = { '-1': [], 0: [], 1: [] }; det.knows('order xyz'); let n = 0, lean = 0, began = null, q;
  for (let t = 0; t < 44 * 2900; t += F) { if (n < 43 && t > 200 + n * 2900) { lean = n < 4 ? 0 : [-1, 0, 1, 1][n % 4]; A.face = -lean * turned; if (t > 700 + n * 2900) { A.add(stroke(1500 + n * 2900, kind, .75 + R() * .6)); n++; } } const [r, e] = A.read(t); q = det.orient(t, ...e); const g = det.motion(t, r); if (g && g.k === 'swing') began = swingMaths.heading(q); if (g && g.k === 'peak') got[lean].push(swingLean(u, swingMaths.middle(began, swingMaths.heading(q)))); }
  const avg = v => v.reduce((a, b) => a + b, 0) / v.length, [l, m, r] = [-1, 0, 1].map(k => avg(got[k])), wrong = got[-1].filter(x => x > 0).length + got[1].filter(x => x < 0).length; row(`${kind}, turned ${turned}°: pushed the right way`, l < -.2 && r > .2 && Math.abs(m) < .15 && !wrong ? 1 : 0, 1, `left ${l.toFixed(2)}, straight ${m.toFixed(2)}, right ${r.toFixed(2)}`);
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad && !process.argv.includes('--show') ? 1 : 0);
