// club.js: turns a phone's motion into golf shots. No page, no network, so it can be tested on its own.
// The phone is the shaft: its top end is the club head, and hangs down towards the ball. Both hands hold the other end.
// First the club rests behind the ball for a moment. That is the address, and everything after it is measured against it: how far the club goes back, how fast it comes through, and how far the hands have rolled by the time it meets the ball.
(function (root) {
'use strict';
const D = Math.PI / 180, { abs, min, max, hypot, acos, atan2, round, sign } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, wrap = a => ((a % 360) + 540) % 360 - 180;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (p, n, u) => { const s = p.reduce((m, v, i) => m + v * n[i], 0) < 0 ? -1 : 1, o = p.map((v, i) => v * (1 - u) + n[i] * s * u), k = hypot(...o) || 1; return o.map(v => v / k); }, apart = (a, b) => acos(clamp(dot(a, b), -1, 1)) / D;
// Speeds are those of the club head round the hands, in degrees a second.
// still, calm: slower than this for so many ms, with the club pointing down, is an address. again: how long it takes to change an address that has been taken already, so that a pause at the top of a putt is not one.
// top: a club that rests further back than it must go for a swing is waiting at the top of one. It may do so for this many ms before it counts as a new address. 0: a rest there is always a new address, which lost every putt with a pause of .4 s.
// low: a putter hangs lowest at the ball, and higher everywhere else on its way. So when it comes to rest lower than at the address it has, by this much, that is the new address, and at once. Without this, a practice stroke first and then only a short rest left the ball where it was before, and the stroke was read long after its fastest point.
// down: how far down the club must point, -1 is straight down. lead: how many ms before the club reaches the ball the shot is called, so that the sound comes on time. after: how long the hands are still watched.
// turn: how far the club must move from the ball before it shows which way it swings.
// look: how far past the ball, in degrees, the hands are read to see which way the ball should bend. own: how far a straight swing has turned them by then.
// back, least: how far back and how fast a swing must be, for a full shot and for a putt. slip: a thumb that slips off the button this many ms before the ball still counts.
const FEEL = { putt: false, hand: 1, still: [22, 6.5], calm: 190, again: 420, top: 2500, low: .02, down: -.3, lead: 26, after: 260, back: [18, 3.5], least: [90, 13], slip: 900, turn: [14, 2.6], look: 100, own: 22 };

root.clubReader = function (o = {}) {
  const S = { ...FEEL, ...o }; let trace = [], rest = null, home = null, calm = 0, last = 0, u = 0, was = null, deep = 0, deepAt = 0, hit = null, held = false, letAt = -1e9, blocked = 0, told = false;
  const both = k => S[k][S.putt ? 1 : 0];
  // Which way the player faces, seen from above: the club hangs out in front of them, unless it hangs almost straight down. to: where the ball should go. line: the way the club really swings, first a guess and then taken from how it sets off backwards.
  function address(t, q) { const a = turn(q, [0, 1, 0]), n = hypot(a[0], a[1]) || 1, f = [a[0] / n, a[1] / n, 0], to = [-f[1] * S.hand, f[0] * S.hand, 0]; home = { t, q, a, f, to, line: to, sure: n > .2, set: false, from: home && t - home.t < 80 ? home.from : t }; rest = null; u = 0; was = 0; deep = 0; }
  function settle(a) { const k = dot(a, home.a), m = a.map((v, i) => home.a[i] * k - v), n = hypot(...m) || 1, l = m.map(v => v / n); if (home.sure && dot(l, home.to) < .2) return; home.line = l; home.set = true; if (!home.sure) { const h = hypot(l[0], l[1]) || 1; home.to = [l[0] / h, l[1] / h, 0]; home.f = [home.to[1] * S.hand, -home.to[0] * S.hand, 0]; } u = was = where(a); deep = max(0, -u); }
  // Where the club head is on its way round: 0 at the ball, minus behind it, plus past it.
  const where = a => atan2(dot(a, home.line), dot(a, home.a)) / D;
  const at = t => { let i = trace.findIndex(p => p.t >= t); if (i < 0) i = trace.length - 1; if (!i) return trace[0]; const a = trace[i - 1], b = trace[i], k = clamp((t - a.t) / max(1, b.t - a.t), 0, 1), q = mix(a.q, b.q, k); return { t, q, a: turn(q, [0, 1, 0]) }; }, speed = (t, h) => { const a = at(t - h), b = at(t + h); return apart(a.a, b.a) / (2 * h) * 1000; };
  const rolled = q => { const r = mul(q, inv(home.q)), c = dot(r, home.a); return wrap(2 * atan2(c, r[3]) / D); }; // the hands, about the shaft: plus opens the face to the right
  // How far a putt was taken back: from the ball, back in time along the way the club came, until it is nearly at the ball again. This needs no line and no address, which a small waggle before the stroke can spoil.
  function stretch(t) { let i = trace.length - 1; while (i > 0 && trace[i].t > t) i--; const ball = at(t).a; let top = 0; for (; i >= 0; i--) { const d = apart(trace[i].a, ball); if (d > top) top = d; else if (top > 1.5 && d < top * .4) break; } return round(top * 10) / 10; }
  // Everything about a swing, once it is over. ball: when the club met the ball.
  function measure(ball) {
    let c = ball; for (let i = 1; i < trace.length; i++) { const p = trace[i - 1], n = trace[i]; if (n.t < ball - 160 || p.t > ball + 160) continue; const x = where(p.a), y = where(n.a); if (x < 0 && y >= 0 && y - x < 120) { c = lerp(p.t, n.t, -x / (y - x)); break; } }
    // Over a good stretch of the swing, because the readings of a phone never come quite on time.
    const h = S.putt ? 48 : 34; let peak = 0; for (let t = c - (S.putt ? 40 : 70); t <= c + 10; t += 10) peak = max(peak, speed(t, h)); const g = S.putt ? 60 : 24, a = at(c - g).a, b = at(c + g).a, v = [b[0] - a[0], b[1] - a[1], 0], right = home.f.map(k => k * S.hand), face = rolled(at(c).q);
    // What the hands did on the way through. At the ball itself, hands that mean to bend it look much like hands that do not. A moment later they are far apart. So they are read again once the club is well past the ball, less what everybody's arms turn by themselves up there.
    let far = 0, hands = rolled(at(c).q); for (let i = 1; i < trace.length; i++) { const p = trace[i - 1], n = trace[i]; if (n.t <= c) continue; const x = apart(p.a, home.a), y = apart(n.a, home.a); if (y >= S.look) { hands = rolled(at(lerp(p.t, n.t, clamp((S.look - x) / (y - x || 1), 0, 1))).q); far = S.look; break; } if (y > far) { far = y; hands = rolled(n.q); } }
    return { t: c, peak: round(peak), back: S.putt ? stretch(c) : round(deep), took: round(c - deepAt), thru: round(wrap(hands - max(0, far - 50) / 50 * S.own) * 10) / 10, face: round(face * 10) / 10, path: round(atan2(dot(v, right), dot(v, home.to)) / D * 10) / 10, roll: round((rolled(at(c + 40).q) - rolled(at(c - 40).q)) / .08), sure: home.sure, low: round(Math.asin(clamp(-home.a[2], -1, 1)) / D) };
  }
  return {
    set: k => Object.assign(S, k), get feel() { return S; }, get ready() { return !!home && !hit; }, get home() { return home; }, get now() { return { where: was, back: deep, way: home ? u : null }; },
    // The thumb on the button.
    hold(on, t) { if (held && !on) letAt = t; held = on; if (on) told = false; }, get held() { return held; },
    forget() { home = hit = null; calm = 0; told = false; },
    // One reading. Returns nothing, or: ready, the club rests behind the ball and the thumb is on the button. hit or whoosh, the club reaches the ball, with or without the button. shot or practice, everything about it, a moment later.
    orient(t, q) {
      const a = turn(q, [0, 1, 0]), p = trace.find(k => t - k.t < 34) || trace[trace.length - 1], dt = last ? t - last : 16; last = t; trace.push({ t, q, a }); while (trace.length > 2 && t - trace[0].t > 3200) trace.shift(); if (!p || t - p.t < 8) return null; const v = apart(p.a, a) / (t - p.t) * 1000;
      if (hit) { if (t - hit.t < S.after) return null; const m = { ...measure(hit.t), k: hit.real ? 'shot' : 'practice', putt: S.putt }; m.looked = home.q; hit = null; blocked = t + 350; deep = 0; u = where(a); was = u; return m; }
      const far = S.putt ? trace.find(k => t - k.t < 110) || p : p; const lower = S.putt && S.low && home && a[2] < home.a[2] - S.low && t - home.t > 150; calm = apart(far.a, a) / max(8, t - far.t) * 1000 < both('still') * (home && t - home.t < 9000 ? lower ? 1.5 : 1 : 2) ? calm + dt : 0; /* a putt goes back so slowly that it takes a longer look to tell it from standing still */ const waits = !lower && S.top && home && home.set && home.t - home.from > 120 && calm < S.top && where(a) < -both('back'); // the club rested at the ball before, and now rests at the top of a swing
      // Unless it goes back from there again, by as much as a swing: then that was the ball after all.
      if (waits && calm > S.again) rest = { t, q, a }; else if (rest && t - rest.t < 2600 && where(a) < where(rest.a) - both('back') - 1) address(rest.t, rest.q); else if (rest && t - rest.t >= 2600) rest = null;
      if (a[2] < S.down && !waits && calm > (home && t - home.t < 9000 && deep > 1.5 && !lower ? S.again : S.calm)) { address(t, q); if (held && !told) { told = true; return { k: 'ready', t }; } return null; }
      if (!home) return null; if (!home.set) { if (apart(a, home.a) > S.turn[S.putt ? 1 : 0]) settle(a); if (!home.set && !home.sure) return null; } const w = where(a), step = wrap(w - was); u += step; was = w; if (-u > deep) { deep = -u; deepAt = t; } const x = where(p.a), rate = wrap(w - x) / (t - p.t) * 1000;
      if (t > blocked && deep >= both('back') && dot(a, home.a) > .3 && x < 0 && rate >= both('least') && w + rate * S.lead / 1000 >= 0 && w < 60) { hit = { t: t - w / rate * 1000, real: held || t - letAt < S.slip }; return { k: hit.real ? 'hit' : 'whoosh', t, peak: round(v), back: S.putt ? stretch(t) : round(deep) }; }
      return null;
    }
  };
};

// What a swing asks of the ball. full: the speed that sends it the whole way for this player. real: the harder way of playing, where the path of the swing and the face of the club both count too.
// mid: where this player's hands go when nothing is meant. bend, most: how far they must go beyond that before the ball bends at all, and for the most. need: on a putt, the speed that would just do.
const SHOT = { full: 850, mid: 0, bend: 18, most: 64, need: 0, ease: .6 };
// How fast a putt leaves. A flick of the wrists can be quick over a very short way, and that is a small stroke, not a strong one: so how far the club went back counts as well as its speed. swing: the usual speed for each degree of that.
// at, speed: a stroke of 130 degrees a second is a putt of 10 metres. Smaller ones fall away faster than in a straight line, because hands cannot make the smallest strokes as slowly as the ball would need.
const PUTT = { swing: 3, at: 130, speed: 3.85, curve: 1.4 }, stroke = m => { const e = m.back == null ? m.peak : min(m.peak, Math.sqrt(m.peak * PUTT.swing * m.back)), k = e / PUTT.at; return PUTT.speed * (k < 1 ? k ** PUTT.curve : k); };
// Nobody swings twice at the same speed. The easier way of playing evens out swings that are nearly full, so that a full swing goes the club's distance.
const EVEN = [[0, 0], [.6, .6], [.7, .725], [.8, .855], [.9, .95], [1, 1], [1.12, 1.03]], even = p => { if (p <= .6) return p; let i = 1; while (i < EVEN.length - 1 && p > EVEN[i][0]) i++; const [a, b] = EVEN[i - 1], [c, d] = EVEN[i]; return b + (d - b) * min(1, (p - a) / (c - a)); };
root.clubShot = function (m, o = {}) {
  const S = { ...SHOT, ...o };
  // On an easy putt, whatever is too much or too little counts for less.
  if (m.putt) { const v = stroke(m); return { putt: true, speed: S.need && !S.real ? S.need * (v / S.need) ** S.ease : v, start: S.real ? clamp((m.face - S.mid) * .12 + m.path * .06, -5, 5) : 0, bend: 0 }; }
  const f = wrap((m.thru ?? m.face) - S.mid), power = clamp(m.peak / S.full, .08, 1.12), bend = sign(f) * clamp((abs(f) - S.bend) / (S.most - S.bend), 0, 1); if (!S.real) return { power: even(power), start: 0, bend };
  return { power, start: clamp(wrap(m.face) * .16 + m.path * .12, -14, 14), bend: clamp((f - m.path * .4) / S.most, -1, 1) };
};
root.clubMaths = { mul, inv, turn, mix, wrap, apart };

// A whole swing as a short piece of text, so that a real one can be pasted into a chat and played back: the address, then the phone's position from 2.2 s before the ball to .4 s after, every 40 ms at first and every 20 ms from .7 s before. Six letters each.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', TIMES = []; for (let t = -2200; t <= 400; t += t < -700 ? 40 : 20) TIMES.push(t);
const write = q => { const s = q[3] < 0 ? -1 : 1, n = hypot(...q) || 1; return [0, 1, 2].map(i => { const v = clamp(round((q[i] / n * s + 1) / 2 * 3843), 0, 3843); return ABC[v / 62 | 0] + ABC[v % 62]; }).join(''); }, read = s => { const v = [0, 2, 4].map(i => (ABC.indexOf(s[i]) * 62 + ABC.indexOf(s[i + 1])) / 3843 * 2 - 1); return [...v, Math.sqrt(max(0, 1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2))]; };
root.clubTrace = {
  // raw: [{ t, q }, ...]. ball: when the club met it. looked: the address. times: when to look, in ms from the ball. LONG reaches further back, for a putt with a pause in it, and MISS for one that was not read at all.
  LONG: Array.from({ length: 134 }, (_, i) => i < 82 ? -5000 + i * 50 : -900 + (i - 82) * 25.5), MISS: Array.from({ length: 150 }, (_, i) => -7450 + i * 50),
  pack(raw, ball, looked, times = TIMES) { let out = write(looked), i = 0; for (const d of times) { const t = ball + d; while (i < raw.length - 2 && raw[i + 1].t < t) i++; const a = raw[i], b = raw[i + 1] || a; out += write(mix(a.q, b.q, clamp((t - a.t) / max(1, b.t - a.t), 0, 1))); } return out; },
  unpack(text, times = TIMES) { const q = text.match(/.{6}/g).map(read); return { looked: q[0], raw: q.slice(1).map((q, i) => ({ t: 10000 + times[i], q })), ball: 10000 }; },
  // What the reader makes of it now, with the phone resting at the address first.
  replay(text, feel, times) { const { looked, raw } = root.clubTrace.unpack(text, times), d = root.clubReader(feel); d.hold(true, 0); const got = {}; for (let t = raw[0].t - 700; t < raw[0].t - 100; t += 16) d.orient(t, looked); for (let i = 1; i < raw.length; i++) for (let k = 0; k < 2; k++) { const u = k / 2, g = d.orient(lerp(raw[i - 1].t, raw[i].t, u), mix(raw[i - 1].q, raw[i].q, u)); if (g) got[g.k] = got[g.k] || g; } return got; }
};
})(globalThis);
