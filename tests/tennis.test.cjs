// Plays whole matches with pretend people whose timing is as unsteady as a real swing.
require('../public/game/tennis.js'); const assert = require('assert');
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += R() - .5; return s * 1.41; };
function play({ teams, level = 0, games = 1, sd = .075, corners = .8, lead = .19 }) {
  const land = []; let over = null; const m = tennisMatch({ teams, level, games, random: R, on(k, d) { if (k === 'match') over = d.team; if (k === 'point') why[d.why] = (why[d.why] || 0) + 1; } }), why = {}, plan = new Map();
  let steps = 0, rallies = 0, points = 0, prev = ''; while (over == null) {
    if (++steps > 200000) throw Error('stuck in ' + m.state);
    for (const a of m.actors) if (a.human) {
      const s = m.shot; if (m.state === 'serve' && m.server === a) { if (m.T - a.from > 1.2) m.swing(a, m.T); continue; } if (!s || s.to !== a || m.state === 'over' || m.state === 'end') continue;
      if (!plan.has(s)) { const foe = m.teams[1 - a.team], open = foe.reduce((x, f) => x + f.x, 0) / foe.length * a.side > 0 ? -1 : 1, want = m.state === 'toss' ? 0 : open * corners * (R() < .8 ? 1 : -1) * m.reach(a) * ((a.kind === 'B') !== a.left ? -1 : 1); plan.clear(); plan.set(s, s.tc + want + bell() * sd); }
      const t = plan.get(s); if (t && m.T >= t - lead) { plan.set(s, 0); m.swing(a, t, .4 + R() * .5); if (m.state !== 'toss') m.power(a, .3 + R() * .6); }
    }
    if (m.state === 'over' && prev !== 'over' || m.state === 'end' && prev !== 'end') { rallies += m.rally; points++; } prev = m.state; m.step(1 / 90);
    for (const a of m.actors) assert(Number.isFinite(a.x + a.z + m.ball.x + m.ball.y + m.ball.z), 'lost a number');
  }
  return { over, rally: rallies / points, points, why, secs: m.T };
}
const H = { human: true }, C = {}, many = (n, o) => { let w = 0, r = 0, p = 0, s = 0; const why = {}; for (let i = 0; i < n; i++) { const g = play({ ...o, teams: o.teams.map(t => t.map(q => ({ ...q }))) }); w += g.over === 0; r += g.rally; p += g.points; s += g.secs; for (const k in g.why) why[k] = (why[k] || 0) + g.why[k]; } return { win: w / n, rally: +(r / n).toFixed(1), points: +(p / n).toFixed(1), secs: Math.round(s / n), why }; };
const show = (n, r) => console.log(n.padEnd(34), 'near side wins', String(Math.round(r.win * 100)).padStart(3) + '%', ' rally', r.rally, ' points', r.points, ' seconds', r.secs, JSON.stringify(r.why));
for (const [who, sd, corners] of [['first go', .1, .5], ['like the real test', .075, .7], ['practised', .045, .9]]) for (const level of [0, 1, 2]) show(`1 player, ${who}, ${TENNIS.LEVELS[level].name}`, many(60, { teams: [[H], [C]], level, sd, corners }));
for (const level of [0, 1, 2]) show('2 together, ' + TENNIS.LEVELS[level].name, many(60, { teams: [[H, H], [C, C]], level }));
const even = many(120, { teams: [[H], [H]], level: 1 }); show('2 against each other', even); assert(even.win > .33 && even.win < .67, 'the two ends are not fair');
show('2 against 2', many(60, { teams: [[H, H], [H, H]], level: 1 })); show('3 people and a computer', many(60, { teams: [[H, H], [H, C]], level: 1 })); show('first to 3 games', many(10, { teams: [[H], [C]], games: 3 }));
for (const left of [false, true]) show(left ? 'left-handed' : 'right-handed, same player', many(120, { teams: [[{ human: true, left }], [C]], level: 0 }));
{ // where early, middle and late swings land, from both ends and with both hands
  for (const left of [false, true]) for (const team of [0, 1]) for (const [name, f] of [['early', -1], ['middle', 0], ['late', 1]]) { const xs = { F: [], B: [] }; const teams = team ? [[C], [{ human: true, left }]] : [[{ human: true, left }], [C]]; let n = 0, m = tennisMatch({ teams, level: 0, games: 99, random: R, on(k, d) { if (k === 'hit' && d.a.human && !d.serve && m.shot.segs[1] && !m.shot.net) xs[d.a.kind].push(m.shot.segs[1].p.x * d.a.side); } }), done = null;
    while (n++ < 90000) { const a = m.actors.find(q => q.human), s = m.shot; if (m.state === 'serve' && m.server === a) m.swing(a, m.T); if (s && s.to === a && s !== done && m.T >= s.tc + (m.state === 'toss' ? 0 : f * m.reach(a)) - .19) { done = s; m.swing(a, s.tc + (m.state === 'toss' ? 0 : f * m.reach(a)), .6); } m.step(1 / 90); }
    for (const k of ['F', 'B']) { const want = f * ((k === 'B') !== left ? -1 : 1), v = xs[k]; assert(v.length > 5, 'too few'); assert(v.every(x => f ? x * want > 2.5 : Math.abs(x) < .6), `${name} ${k} left:${left} team ${team} landed ${v.slice(0, 5)}`); } } console.log('ok  early, middle and late land where they should, from both ends and with both hands'); }
