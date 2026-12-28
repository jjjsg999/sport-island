// brain.js: how a computer player thinks about a shot. It tries many swings on the real land, in its head, and takes the one that leaves the least to do. No page and no pictures.
(function (root) {
'use strict';
const { abs, min, max, hypot, atan2, PI, log, sqrt, cos, sin } = Math, D = PI / 180, clamp = (v, a, b) => max(a, min(b, v)), ROUGH = 1 / 60;
// About how many more shots from here.
const more = (h, x, z, kind) => { const d = hypot(h.cup[0] - x, h.cup[1] - z), far = h.toGo(x, z); if (kind === 'green') return 1 + clamp(d / 9, .05, 1.1); return (far < 150 ? 2.15 + far / 260 : 2.75 + (far - 150) / 185) + ({ sand: .45, rough: .16, rock: .7, water: 2.2 }[kind] || 0); };
// o: { hole, x, z, wind, rand, skill: 0 to 1, bag: the clubs to choose from, longest first }. Gives { club, aim: degrees right of straight on (-z), power, bend } or, on the green, { putt: true, aim, speed }.
function think(o) {
  const { hole: h, x, z } = o, here = h.ground(x, z), rand = o.rand || Math.random, bell = () => sqrt(-2 * log(max(1e-9, rand()))) * cos(2 * PI * rand()), slip = 1 - (o.skill ?? .7), to = atan2(h.cup[0] - x, -(h.cup[1] - z)) / D, d = hypot(h.cup[0] - x, h.cup[1] - z);
  if (here.kind === 'green' || here.kind === 'fairway' && d < 16 && h.ground(x + (h.cup[0] - x) * .5, z + (h.cup[1] - z) * .5).kind !== 'sand') {
    const level = GOLF.pace(d), t = (a, v, step) => { const r = GOLF.putt({ speed: v, aim: a, x, z, hole: h.cup, ground: h.ground, help: 0, step }); return r.holed ? abs(r.hits.at(-1)[1] - .75) * .12 : .3 + r.left + max(0, r.near - .054) * .8; }; let best = [1e9, to, level];
    for (const [w, n, q, m, step] of [[16, 8, .5, 7, ROUGH], [2.6, 5, .09, 5, 1 / 120], [.6, 4, .03, 4, 1 / 240]]) { const [, a0, v0] = best; if (step < ROUGH) best = [1e9, a0, v0]; for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) { const a = a0 + w * i / n, v = v0 * (1 + q * j / m), s = t(a, v, step); if (s < best[0]) best = [s, a, v]; } }
    return { putt: true, club: 'putter', aim: best[1] + bell() * slip * 1.5, speed: best[2] * (1 + bell() * slip * .13), d };
  }
  const wind = o.wind || [0, 0], lie = { sand: .82, rough: .93, rock: .8 }[here.kind] || 1, clubs = here.kind === 'sand' || d < 60 ? ['wedge'] : o.bag || (z > -1 && x === 0 ? ['driver', 'iron', 'wedge'] : ['driver', 'iron', 'wedge'].slice(here.kind === 'fairway' ? 0 : 1)), go = (club, a, p, step) => GOLF.fly({ club, start: a, power: p * lie, wind, x, z, ground: h.ground, inTree: h.inTree, hole: h.cup, step });
  const rate = (club, a, p, step) => { const r = go(club, a, p, step), k = r.wet ? 'water' : h.ground(r.x, r.z).kind; let s = r.holed ? 0 : more(h, r.x, r.z, k); if (r.hits.some(q => q[2] === 'leaf')) s += .5; return s + (club === 'driver' ? .05 : 0) + (o.bag ? .12 * (1 - min(1, p)) : 0); };
  // Near misses count too, so that it stays clear of water and sand.
  const safe = (club, a, p, step) => rate(club, a, p, step) * .5 + (rate(club, a - 2.6, p, step) + rate(club, a + 2.6, p, step) + rate(club, a, p * .95, step) + rate(club, a, min(1.04, p * 1.05), step)) * .125;
  const way = h.way.filter(p => hypot(p[0] - x, p[1] - z) > 60 && h.toGo(p[0], p[1]) < h.toGo(x, z)).map(p => atan2(p[0] - x, -(p[1] - z)) / D), turns = [...new Set([0, 4, -4, 8, -8, ...way.filter((_, i) => i % 3 === 0).map(a => a - to)].map(a => Math.round(a / 2) * 2))].filter(a => abs(a) < 75); let best = null;
  for (const club of clubs) for (const a of turns) for (const p of club === 'wedge' ? [.22, .32, .42, .52, .62, .72, .82, .92, 1] : [.62, .72, .82, .91, 1]) { const s = rate(club, to + a, p, ROUGH); if (!best || s < best.s) best = { s, club, a: to + a, p }; }
  best.s = safe(best.club, best.a, best.p, ROUGH); for (const [w, q] of [[4, .07], [2, .035], [1, .018]]) { const b = { ...best }; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = b.a + w * i / 2, p = clamp(b.p * (1 + q * j / 2), .1, 1.02), s = safe(b.club, a, p, 1 / 120); if (s < best.s) best = { s, club: b.club, a, p }; } }
  return { club: best.club, aim: best.a, power: best.p, real: best.p * lie * (1 + bell() * slip * .1), start: bell() * slip * 4.5, bend: clamp(bell() * slip * .4, -.8, .8), lie, d };
}
// Where the next shot is played from after the water: the last dry spot that the ball flew over, a little back.
function drop(h, r, from) { for (let i = r.path.length - 1; i > 0; i -= 2) { const [x, , z] = r.path[i], g = h.ground(x, z); if (g.kind !== 'water' && g.kind !== 'rock' && hypot(g.sx, g.sz) < .45) { const [bx, , bz] = r.path[max(0, i - 6)], b = h.ground(bx, bz); return b.kind !== 'water' && b.kind !== 'rock' && hypot(b.sx, b.sz) < .45 ? [bx, bz] : [x, z]; } } return from; }
root.CADDY = { think, drop, more };
})(globalThis);
