// replay.js: replays for every sport. A replay is not a video: the movements are kept, and shown again in the same scene, slowly and from another side.
// Nothing here knows about any one sport's pictures. Each sport makes its own films: { len, begin(), draw(u, dt, o), end() }, where u is seconds since the film began.
(function (root) {
'use strict';
const { min, max, abs, floor, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

/* ---- slow motion ---- */
// points: [[a time in the game, how fast time goes there: 1 is real speed], ...]. lo, hi: how long the film may last, in seconds.
// Gives len, at(u): which moment of the game to show, when(t): the other way round, and rate(u): how fast time goes just then.
function warp(points, lo = 3, hi = 4.5) {
  const from = points[0][0], to = points.at(-1)[0], N = 480, step = (to - from) / N, us = new Float64Array(N + 1); let k = 0;
  const speed = t => { while (k < points.length - 2 && t > points[k + 1][0]) k++; const [a, p] = points[k], [b, q] = points[k + 1], u = clamp((t - a) / max(1e-6, b - a), 0, 1); return max(.05, lerp(p, q, u * u * (3 - 2 * u))); };
  for (let i = 0; i < N; i++) us[i + 1] = us[i] + step / speed(from + (i + .5) * step); const len = clamp(us[N], lo, hi), f = len / us[N]; for (let i = 0; i <= N; i++) us[i] *= f;
  const seek = u => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; us[m] <= u ? a = m : b = m; } return a; };
  const at = u => { if (u <= 0) return from; if (u >= len) return to; const i = seek(u); return from + step * (i + (u - us[i]) / max(1e-9, us[i + 1] - us[i])); }, when = t => { const x = clamp((t - from) / step, 0, N), i = min(N - 1, floor(x)); return lerp(us[i], us[i + 1], x - i); };
  return { from, to, len, at, when, rate: u => (at(u + .01) - at(u - .01)) / .02 };
}

/* ---- the tape ---- */
// Keeps where some parts of the picture were, for the last few seconds. parts: things with position, quaternion, scale and visible. Each sport may add numbers of its own, such as where the ball is.
const EACH = 11;
function tape(parts, seconds = 9, hz = 60) {
  const ring = [], most = Math.ceil(seconds * hz); let n = 0;
  const copy = f => ({ t: f.t, d: f.d.slice(), x: f.x.slice() });
  return {
    add(t, x = []) {
      const last = n && ring[(n - 1) % most]; if (last && t < last.t) n = 0; else if (last && t - last.t < .8 / hz) return; const i = n++ % most, f = ring[i] ||= { t: 0, d: new Float32Array(parts.length * EACH), x: [] }; f.t = t; f.x = x; const d = f.d;
      for (let k = 0, o = 0; k < parts.length; k++, o += EACH) { const { position: p, quaternion: q, scale: s, visible } = parts[k]; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = q.x; d[o + 4] = q.y; d[o + 5] = q.z; d[o + 6] = q.w; d[o + 7] = s.x; d[o + 8] = s.y; d[o + 9] = s.z; d[o + 10] = visible === false ? 0 : 1; }
    },
    clear() { n = 0; }, get length() { return min(n, most); }, get from() { return n ? ring[n > most ? n % most : 0].t : 0; }, get to() { return n ? ring[(n - 1) % most].t : 0; },
    // The part of the tape between two moments, as a clip of its own that later recording cannot touch.
    cut(from, to) { const out = []; for (let i = max(0, n - most); i < n; i++) { const f = ring[i % most]; if (f.t >= from - 1 / hz && f.t <= to + 1 / hz) out.push(copy(f)); } return { from: max(from, out.length ? out[0].t : from), to: min(to, out.length ? out.at(-1).t : to), frames: out }; }
  };
}
const near = (F, t) => { let a = 0, b = F.length - 1; if (b < 1) return [F[0], F[0], 0]; while (b - a > 1) { const m = (a + b) >> 1; F[m].t <= t ? a = m : b = m; } return [F[a], F[b], clamp((t - F[a].t) / max(1e-6, F[b].t - F[a].t), 0, 1)]; };
// Puts the parts where they were at that moment. Gives back the sport's own numbers.
function pose(clip, t, parts) {
  const [A, B, u] = near(clip.frames, t), a = A.d, b = B.d;
  for (let k = 0, o = 0; k < parts.length; k++, o += EACH) {
    const p = parts[k]; p.position.set(lerp(a[o], b[o], u), lerp(a[o + 1], b[o + 1], u), lerp(a[o + 2], b[o + 2], u)); p.scale.set(lerp(a[o + 7], b[o + 7], u), lerp(a[o + 8], b[o + 8], u), lerp(a[o + 9], b[o + 9], u));
    const dot = a[o + 3] * b[o + 3] + a[o + 4] * b[o + 4] + a[o + 5] * b[o + 5] + a[o + 6] * b[o + 6] < 0 ? -1 : 1, q = [3, 4, 5, 6].map(i => lerp(a[o + i] * dot, b[o + i], u)), l = hypot(...q) || 1; p.quaternion.set(q[0] / l, q[1] / l, q[2] / l, q[3] / l); if (p.visible !== undefined) p.visible = !!(u < .5 ? a : b)[o + 10];
  }
  return numbers(clip, t);
}
function numbers(clip, t) { const [A, B, u] = near(clip.frames, t); return A.x.map((v, i) => B.x[i] == null ? v : lerp(v, B.x[i], u)); }

/* ---- what is worth seeing again ---- */
// Each gives a number: 0 for an ordinary moment, and more the better it was. The best three of a match are its highlights.
// The last moment of a match is not shown on its own, because the highlights follow straight away and end with it.
const RULES = {
  // why: 'ace', 'winner', 'net' or 'out'. people: was the point won by people? own: did a person hit the last stroke? best: was it hit at the perfect moment? game: did it win the game? party: people play against each other.
  tennis: q => !q.people ? 0 : (q.why === 'ace' && q.own ? 3 : q.rally >= 8 ? 1 + min(4, q.rally / 6) : q.why === 'winner' && q.own && (!q.party || q.best || q.game) ? 1.2 : 0) * (q.best ? 1.3 : 1),
  // left: the pins still standing, each with where it is, x. fresh: were all ten standing before this ball?
  bowl: q => !q.people ? 0 : q.kind === 'strike' ? 2.4 + min(3, (q.streak || 1) - 1) * .8 : q.kind === 'spare' ? q.had && split(q.had) ? 4 : 1.6 : q.fresh && split(q.left) ? 1.3 : 0,
  // counter: was it a counter-attack?
  sword: q => !q.people ? 0 : 1 + q.power + (q.counter ? 1 : 0),
  // from, left: how far from the hole the ball was before and after, in metres.
  golf: q => q.holed && q.shots === 1 ? 10 : q.holed && !q.putt ? 6 : q.holed && q.from > 6 ? 2 + q.from / 8 : q.wet ? 1 : !q.putt && !q.holed && q.from > 40 && q.left < 2 ? 4 - q.left : 0
};
// A big split: the front pin is down, and between the pins that are left is a gap of more than one missing pin.
function split(left) { if (!left || left.length < 2 || left.some(p => p.i === 0)) return false; const x = left.map(p => p.x).sort((a, b) => a - b); return x.some((v, i) => i && v - x[i - 1] > .4); }
const MODES = [['best', 'Best moments'], ['every', 'Every time'], ['off', 'Off']], wants = (mode, score) => mode === 'every' || mode !== 'off' && score > 0;
// The highlights of a match. last: the moment that decided it, always kept, and always shown at the end.
function reel(most = 3) { let all = [], k = 0; return { add(film, score, last) { if (score > 0 || last) all.push({ film, score: last ? 1e3 + score : score, k: k++ }); all = all.sort((a, b) => b.score - a.score || b.k - a.k).slice(0, most); }, pick: () => [...all].sort((a, b) => a.k - b.k).map(q => q.film), clear() { all = []; k = 0; }, get length() { return all.length; } }; }

/* ---- showing ---- */
// wipe: a band that sweeps over the picture as it changes. on(yes, films): the replay begins or has ended.
const SWAP = .24;
function show({ wipe, on = () => {}, calm = false } = {}) {
  let list = null, film = null, stage = '', t = 0, u = 0, then = null; const cut = () => calm ? 0 : SWAP, sweep = () => { if (!wipe || calm) return; wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); };
  const over = () => { const f = then; list = film = then = null; stage = ''; on(false); if (f) f(); };
  const S = {
    get on() { return !!list; }, get film() { return film; }, get u() { return u; },
    play(films, done) { films = [films].flat().filter(Boolean); if (list || !films.length) return false; list = films; then = done; stage = 'in'; t = u = 0; film = null; sweep(); on(true, films); return true; },
    // Anybody may skip, but not by the tap or the swing that was already on its way as it began.
    skip() { if (!list || stage === 'out' || film && u < .35 || !film && stage === 'in') return false; list = [film]; stage = 'out'; t = 0; sweep(); return true; },
    // Straight to the end, without a sweep, for example when somebody starts a new match.
    stop() { if (!list) return; if (film && film.end) film.end(); then = null; over(); },
    // Once for every picture. 'live': draw the game itself, standing still. 'film': the replay has been drawn. '': nothing is on.
    frame(dt, o) {
      if (!list) return ''; t += dt;
      if (stage === 'in' && t >= cut()) { if (film && film.end) film.end(); film = list.shift(); if (film.begin) film.begin(); stage = 'play'; u = 0; }
      if (stage === 'out' && t >= cut()) { if (film && film.end) film.end(); over(); return ''; }
      if (!film) return 'live'; u += dt; film.draw(min(u, film.len), dt, o || {}); if (stage === 'play' && u >= film.len) { stage = list.length ? 'in' : 'out'; t = 0; if (!list.length) list = [film]; sweep(); } return 'film';
    }
  };
  return S;
}
root.REPLAY = { warp, tape, pose, numbers, near, RULES, split, MODES, wants, reel, show, SWAP };
})(globalThis);
