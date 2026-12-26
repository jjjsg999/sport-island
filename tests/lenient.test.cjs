// What real play threw up on 26 December: a movement mistaken for a swing just before the real one, and a quick hit straight after the toss.
// A pretend arm goes through the phone's detector and into a real match.
require('../public/swing/detect.js'); require('../public/game/tennis.js'); const { arm, stroke } = require('./motion.cjs'); const LEAD = .19; // how long before the ball a person starts the swing, as measured
let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, F = 1000 / 60;
function game({ falseMove, serveGap, points = 40, level = 0, lift = 750 }) {
  const m = tennisMatch({ teams: [[{ human: true }], [{}]], level, games: 99, random: R, on(k, d) { if (k === 'hit' && d.a.human) { d.serve ? served++ : (hits++, off.push(Math.abs(lastE))); } if (k === 'judge' && d.e != null) lastE = d.e; if (k === 'serve' && d.again) again++; } }), a = m.actors[0], A = arm(), det = swingDetector(); det.knows('order xyz');
  let t = 0, served = 0, hits = 0, balls = 0, tosses = 0, again = 0, lastE = 0, done = null, wait = 0, n = 0; const off = [], felt = []; for (; t < 1500; t += F) { const [r, e] = A.read(t); det.orient(t, ...e); det.motion(t, r); }
  const t0 = t; while (n++ < 300000 && balls + tosses < points) {
    t += F; const T = m.T, s = m.shot, ms = x => t + (x - T) * 1000;
    if (m.state === 'serve' && m.server === a && T > wait && T - a.from > 1.2) { wait = T + 3; if (serveGap != null) { tosses++; const at = t + 60; A.add({ at, ms: 260, turn: [lift, 0, 0] }, { at: at + serveGap * 1000 - 230, ms: 260, turn: [260, 0, 0] }, { at: at + serveGap * 1000, ms: 240, turn: [-1300, 0, 150] }, { at: at + serveGap * 1000 + 330, ms: 500, turn: [260, 0, 0] }); } else A.add(stroke(t + 80, 'overhead', .8)); }
    if (serveGap == null && m.state === 'toss' && s && s !== done && s.to === a) { done = s; A.add(stroke(ms(s.tc - LEAD), 'overhead')); }
    if (m.state === 'rally' && s && s.to === a && s.inn && s !== done && s.tc - T < 1.15) { done = s; balls++; const k = a.kind === 'B' ? -1 : 1, at = ms(s.tc - LEAD); A.add(stroke(at, a.kind === 'B' ? 'backhand' : 'forehand')); if (falseMove) A.add({ at: at - falseMove.before * 1000, ms: 270, turn: [60, 90, -k * falseMove.speed] }, { at: at - 700, ms: 900, turn: [120, 60, 40] }); }
    if (m.state !== felt[0]) felt.unshift(m.state); if (felt.length > 3) felt.pop(); det.set((m.server === a && TENNIS.FEEL[felt[1] === 'serve' && m.state === 'toss' && T - (s ? s.segs[0].t : 0) < .03 ? 'serve' : m.state]) || TENNIS.FEEL.rally); const [r, e] = A.read(t); det.orient(t, ...e); const g = det.motion(t, r); if (g && g.k === 'swing') m.swing(a, m.T + (g.t - t) / 1000 + LEAD, g.power); else if (g) m.power(a, g.power); m.step(F / 1000);
  } return { returned: balls ? hits / balls : 1, served: tosses ? Math.min(1, served / tosses) : 1, balls, tosses, off: off.sort((x, y) => x - y)[off.length >> 1] };
}
let bad = 0; const pc = x => String(Math.round(x * 100)).padStart(3) + '%', row = (n, x, want, more = '') => { const ok = x >= want; if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', n.padEnd(58), pc(x), more); };
{ const g = game({ points: 80 }); row('ordinary play: balls returned', g.returned, .95, `off by ${Math.round(g.off * 1000)} ms`); }
for (const speed of [480, 620, 800]) for (const before of [.75, .55, .4, .28, .18]) { const g = game({ falseMove: { before, speed }, points: 60 }); row(`moved at ${speed}°/s, ${before * 1000} ms before the real swing: returned`, g.returned, .93, `off by ${Math.round(g.off * 1000)} ms`); }
// Serves on their own: one lift, one hit, straight from the start of a match, each a little different.
function serve(lift, gap, k) {
  let hit = null; const m = tennisMatch({ teams: [[{ human: true }], [{}]], random: R, on(e, d) { if (e === 'hit' && d.a.human && hit == null) hit = m.T; } }), a = m.actors[0], A = arm({ seed: 11 + k * 37, noise: 30 + k % 5 * 12 }), det = swingDetector(); det.knows('order xyz'); let was = 'serve', log = [];
  const at = 1400 + k * 7, j = 1 + ((k * 13) % 9 - 4) * .03; if (k % 3 === 0) A.add(stroke(at - 1250, k % 2 ? 'forehand' : 'backhand')); // sometimes the last swing has only just ended
  A.add({ at, ms: 260, turn: [lift * j, lift * .25 * (k % 3 - 1), 0] }, { at: at + gap * 1000 - 230, ms: 260, turn: [260, 0, 0] }, { at: at + gap * 1000, ms: 240, turn: [-1250 * j, 0, 150] }, { at: at + gap * 1000 + 330, ms: 500, turn: [260, 0, 0] });
  for (let t = 0; t < at + gap * 1000 + 1200; t += F) { det.set(TENNIS.FEEL[was] || TENNIS.FEEL.rally); was = m.state; const [r, e] = A.read(t); det.orient(t, ...e); const g = det.motion(t, r); if (g) log.push(g.k + Math.round(t - at) + ' ' + m.state); if (g && g.k === 'swing') m.swing(a, m.T + LEAD, g.power); else if (g) m.power(a, g.power); m.step(F / 1000); }
  if (hit == null && process.argv.includes('--show')) console.log('   missed', lift, gap, k, log.join(', ')); return hit != null;
}
for (const lift of [360, 500, 750, 1100]) for (const gap of [.3, .4, .5, .65, .8, 1, 1.2]) { let n = 0; for (let k = 0; k < 60; k++) n += serve(lift, gap, k); row(`toss at ${lift}°/s, hit ${gap * 1000} ms later: served first time`, n / 60, .95); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad && !process.argv.includes('--show') ? 1 : 0);
