// Plays whole matches with pretend people whose timing is as unsteady as a real swing.
require('../public/game/tennis.js'); const assert = require('assert');
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += R() - .5; return s * 1.41; };
// corners: how often they go for a side target. Then it is the open side, four times in five.
function play({ teams, level = 0, games = 1, sd = .075, corners = .8, lead = .19, aim, sense }) {
  const tally = { aimed: 0, got: 0 }; let over = null; const m = tennisMatch({ teams, level, games, aim, sense, random: R, on(k, d) { if (k === 'hit' && d.a.human && !d.serve && d.a.want != null) { tally.aimed++; tally.got += m.shot.k.n === d.a.want; } if (k === 'match') over = d.team; if (k === 'point') why[d.why] = (why[d.why] || 0) + 1; } }), why = {}, plan = new Map();
  let steps = 0, rallies = 0, points = 0, prev = ''; while (over == null) {
    if (++steps > 200000) throw Error('stuck in ' + m.state);
    for (const a of m.actors) if (a.human) {
      const s = m.shot; if (m.state === 'serve' && m.server === a) { if (m.T - a.from > 1.2) m.swing(a, m.T); continue; } if (!s || s.to !== a || m.state === 'over' || m.state === 'end') continue;
      if (!plan.has(s)) { const foe = m.teams[1 - a.team], open = foe.reduce((x, f) => x + f.x, 0) / foe.length * a.side > 0 ? -1 : 1, n = m.state === 'toss' || R() > corners ? 0 : open * (R() < .8 ? 1 : -1) * ((a.kind === 'B') !== a.left ? -1 : 1), want = m.zone(a).best[n + 1]; a.want = n; a.lean = Math.max(-1, Math.min(1, n * ((a.kind === 'B') !== a.left ? -1 : 1) * .8 + bell() * .3)); plan.clear(); plan.set(s, s.tc + want + bell() * sd); }
      const t = plan.get(s); if (t && m.T >= t - lead) { plan.set(s, 0); m.swing(a, t, .4 + R() * .5); if (m.state !== 'toss') m.power(a, .3 + R() * .6, undefined, a.lean); }
    }
    if (m.state === 'over' && prev !== 'over' || m.state === 'end' && prev !== 'end') { rallies += m.rally; points++; } prev = m.state; m.step(1 / 90);
    for (const a of m.actors) assert(Number.isFinite(a.x + a.z + m.ball.x + m.ball.y + m.ball.z), 'lost a number');
  }
  return { over, rally: rallies / points, points, why, secs: m.T, ...tally };
}
const H = { human: true }, C = {}, many = (n, o) => { let w = 0, r = 0, p = 0, s = 0, aimed = 0, got = 0; const why = {}; for (let i = 0; i < n; i++) { const g = play({ ...o, teams: o.teams.map(t => t.map(q => ({ ...q }))) }); w += g.over === 0; r += g.rally; p += g.points; s += g.secs; aimed += g.aimed; got += g.got; for (const k in g.why) why[k] = (why[k] || 0) + g.why[k]; } return { win: w / n, rally: +(r / n).toFixed(1), points: +(p / n).toFixed(1), secs: Math.round(s / n), why, hit: got / aimed }; };
const show = (n, r) => console.log(n.padEnd(42), 'near side wins', String(Math.round(r.win * 100)).padStart(3) + '%', ' rally', r.rally, ' points', r.points, ' seconds', r.secs, ' chosen target', Math.round(r.hit * 100) + '%', JSON.stringify(r.why));
for (const [who, sd, corners] of [['first go', .1, .5], ['like the real test', .075, .7], ['practised', .045, .9]]) for (const level of [0, 1, 2]) show(`1 player, ${who}, ${TENNIS.LEVELS[level].name}`, many(60, { teams: [[H], [C]], level, sd, corners }));
for (const level of [0, 1, 2]) for (const sense of [0, 1, 2]) show(`timing + swing, sensitivity ${sense}, ${TENNIS.LEVELS[level].name}`, many(120, { teams: [[H], [C]], level, corners: .7, aim: 'swing', sense }));
for (const level of [0, 1, 2]) show('2 together, ' + TENNIS.LEVELS[level].name, many(60, { teams: [[H, H], [C, C]], level }));
const even = many(120, { teams: [[H], [H]], level: 1 }); show('2 against each other', even); assert(even.win > .33 && even.win < .67, 'the two ends are not fair');
show('2 against 2', many(60, { teams: [[H, H], [H, H]], level: 1 })); show('3 people and a computer', many(60, { teams: [[H, H], [H, C]], level: 1 })); show('first to 3 games', many(10, { teams: [[H], [C]], games: 3 }));
for (const left of [false, true]) show(left ? 'left-handed' : 'right-handed, same player', many(120, { teams: [[{ human: true, left }], [C]], level: 0 }));
{ // where early, middle and late swings land, from both ends, with both hands, and with the swing's direction added
  const lands = (o, f, dir, late) => { const { left, team } = o, xs = { F: [], B: [] }, me = [{ human: true, left }], m = tennisMatch({ teams: team ? [[C], me] : [me, [C]], level: 0, games: 99, aim: o.aim, random: R, on(k, d) { if (k === 'bounce' && m.shot.by && m.shot.by.human && m.shot.k && !m.shot.serve) xs[m.shot.by.kindHit].push(m.shot.segs[1].p.x * m.shot.by.side); if (k === 'hit' && d.a.human) d.a.kindHit = kind; } }), a = m.actors.find(q => q.human); let done = null, n = 0, tell = 0, kind = 'F';
    while (n++ < 90000) { const s = m.shot, e = m.state === 'toss' ? 0 : m.zone(a).best[f + 1]; if (m.state === 'serve' && m.server === a) m.swing(a, m.T); if (s && s.to === a && s !== done && m.T >= s.tc + e - .19) { done = s; kind = a.kind; m.swing(a, s.tc + e, .6); tell = m.T + (late ? .24 : .17); } if (tell && m.T >= tell) { tell = 0; if (m.state === 'rally') m.power(a, .7, undefined, dir); } m.step(1 / 90); } return xs; };
  for (const left of [false, true]) for (const team of [0, 1]) for (const [name, f] of [['early', -1], ['middle', 0], ['late', 1]]) { const xs = lands({ left, team }, f); for (const k of ['F', 'B']) { const want = f * ((k === 'B') !== left ? -1 : 1), v = xs[k]; assert(v.length > 5, 'too few'); assert(v.every(x => f ? x * want > 2.4 && x * want < 3.4 : Math.abs(x) < .3), `${name} ${k} left:${left} team ${team} landed ${v.slice(0, 5)}`); } }
  console.log('ok  early, middle and late land on their targets, from both ends and with both hands');
  const mean = v => v.reduce((a, b) => a + b, 0) / v.length; for (const team of [0, 1]) for (const f of [-1, 0, 1]) { const [l, c, r] = [-1, 0, 1].map(dir => lands({ left: false, team, aim: 'swing' }, f, dir)); for (const k of ['F', 'B']) { const x = [l, c, r].map(q => mean(q[k])); assert(x[1] - x[0] > .6 && x[2] - x[1] > .6, `swinging across did not move the ball: ${f} ${k} team ${team} ${x}`); assert([l, c, r].every(q => q[k].every(x => Math.abs(x) < 4.1)), 'pushed out of court'); } } console.log('ok  with timing + swing, swinging to the left or right moves every shot that way, and never out'); }
