// sound.js: pins, ball and room, all worked out from numbers: no recordings. The same code plays in the game and makes the samples.
// Every knock in the physics sounds one pin. What makes it heavy is the rest: a seven-kilo ball, the plywood walls beside the pins, and the pit behind them.
// What makes it far away is the room: at 18 metres most of what reaches the ear has bounced first.
(function (root) {
'use strict';
const { sin, cos, exp, PI, min, max, abs, random: Q, tanh, pow } = Math, clamp = (v, a, b) => max(a, min(b, v));
// pitch: of the wood. tilt: how dull. low: ball, walls and pit. dry and wet: straight from the pins, and off the room. time: how long the room rings, in seconds. far: the straight sound loses its top above this. echo: how clear the single echoes are. dark: how dull the room is. vol: evens out the loudness.
const STYLES = {
  real: { label: 'Real alley', note: 'Natural, heard from the bowler’s end', pitch: 1, tilt: .4, low: 1, dry: .62, wet: .8, time: 1.15, gap: .012, far: 6200, echo: .55, dark: .5, vol: 0.92 },
  heavy: { label: 'Heavy', note: 'Deep boom from the ball and walls', pitch: .84, tilt: .7, low: 1.9, dry: .72, wet: .7, time: 1, gap: .01, far: 5000, echo: .45, dark: .6, vol: 0.9 },
  hall: { label: 'Big hall', note: 'Far away, with a long echo', pitch: .96, tilt: .55, low: 1.25, dry: .34, wet: 1.25, time: 2.1, gap: .03, far: 4200, echo: 1, dark: .5, vol: 0.8 },
  wood: { label: 'Old wooden alley', note: 'Warm and hollow, short echo', pitch: .74, tilt: .95, low: 1.35, dry: .6, wet: .85, time: .8, gap: .008, far: 3600, echo: .5, dark: .8, vol: 0.83 },
  crisp: { label: 'Close and crisp', note: 'Sharp crack, small room', pitch: 1.08, tilt: .05, low: 1.05, dry: 1, wet: .42, time: .7, gap: .006, far: 11000, echo: .35, dark: .35, vol: 1.22 }
};
const buf = (ac, s, f, ch = 1) => { const n = Math.ceil(s * ac.sampleRate), b = ac.createBuffer(ch, n, ac.sampleRate); for (let c = 0; c < ch; c++) f(b.getChannelData(c), n, ac.sampleRate, c); return b; };
// A struck thing: [pitch, seconds until silent, loudness] for every way it rings.
const ring = (d, sr, modes) => { for (const [f, t, a] of modes) { const w = 2 * PI * f / sr, k = exp(-6.9 / (t * sr)); let y1 = 0, y2 = 0, c = 2 * k * cos(w), kk = k * k; const p = a * sin(w); y1 = p; d[0] += 0; for (let i = 1; i < d.length; i++) { d[i] += y1; const y = c * y1 - kk * y2; y2 = y1; y1 = y; } } };
const puff = (d, sr, len, a, cut, at = 0) => { const n = min(d.length, (len * 5 * sr) | 0), k = 1 - exp(-2 * PI * cut / sr); let y = 0, z = 0; for (let i = 0; i < n; i++) { y += k * (Q() * 2 - 1 - y); z += k * (y - z); d[i] += z * a * exp(-i / (len * sr)) * min(1, i / (at * sr + 1)); } };
const drop = (d, sr, f0, f1, slide, len, a) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * PI * (f1 + (f0 - f1) * exp(-t / slide)) / sr; d[i] += sin(ph) * a * exp(-t / len) * min(1, t / .0015); } };
const level = d => { let m = 0; for (const v of d) m = max(m, abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] /= m; };

function bank(ac, S) {
  const dull = f => pow(f / 900, -S.tilt), r = (a, b) => a + Q() * (b - a), P = S.pitch, B = { pin: [], wall: [], ball: [], pit: [] };
  // A pin is a 38 cm maple club in a plastic skin. It bends at about 1.3, 2.7 and 4.2 kHz, and dies away within a tenth of a second. Below that it is simply a block of wood being shoved: the 'tock'.
  for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) { const u = P * (1 + (i - 4.5) * .013 + r(-.01, .01)); B.pin.push(buf(ac, .24, (d, n, sr) => { ring(d, sr, [[455 * u, .08, .72 * r(.8, 1.2)], [690 * u, .07, .5 * r(.6, 1.3)], [1290 * u, .1, 1.05 * dull(1290) * r(.75, 1.2)], [2310 * u, .055, .45 * dull(2310) * r(.3, 1.4)], [2720 * u, .06, .85 * dull(2720) * r(.6, 1.2)], [4180 * u, .038, .65 * dull(4180) * r(.4, 1.2)], [5900 * u, .024, .42 * dull(5900) * r(.3, 1.2)]]); puff(d, sr, .0032, 3.2 * dull(3000), 5200); level(d); })); }
  // The walls beside the pins are big sheets of plywood: they boom.
  for (let i = 0; i < 4; i++) { const u = r(.93, 1.07); B.wall.push(buf(ac, .6, (d, n, sr) => { ring(d, sr, [[98, .3, .3], [142, .27, .55], [191, .24, .8], [247, .2, .95], [322, .17, 1], [428, .13, .85], [571, .1, .6], [805, .07, .34]].map(([f, t, a]) => [f * u, t, a * r(.7, 1.2)])); puff(d, sr, .012, 4, 900); level(d); })); }
  // The ball: hard, solid and very heavy. Its own knock, and the deck giving way under the blow.
  for (let i = 0; i < 3; i++) { const u = r(.96, 1.04); B.ball.push(buf(ac, .8, (d, n, sr) => { drop(d, sr, 210 * u, 72 * u, .03, .075, .62); ring(d, sr, [[128 * u, .26, .3], [184 * u, .22, .5], [268 * u, .18, .75], [396 * u, .14, .8], [590 * u, .1, .62], [960 * u, .07, .42 * dull(960)]]); puff(d, sr, .013, 8, 1500); puff(d, sr, .004, 2.4 * dull(2600), 4200); level(d); })); }
  B.pit.push(buf(ac, 1, (d, n, sr) => { drop(d, sr, 120, 56, .05, .11, .8); ring(d, sr, [[88, .3, .3], [134, .26, .4], [212, .2, .42], [330, .14, .26]]); puff(d, sr, .05, 7, 420, .006); level(d); })); return B;
}
// The room: first the box around the pins, then a few single echoes off walls and ceiling, then everything at once, dying away and growing duller.
function room(ac, S) {
  return buf(ac, S.time * 1.15 + .1, (d, n, sr, c) => {
    const from = S.gap * sr | 0; for (let i = 0; i < 46; i++) { const t = .0012 + Q() * .03; d[(t * sr) | 0] += (Q() < .5 ? -1 : 1) * .3 * exp(-t / .012); }
    for (const [t, a] of c ? [[.0231, .5], [.0382, .55], [.0611, .4], [.0873, .42], [.1294, .3], [.1862, .2]] : [[.0197, .52], [.0413, .5], [.0574, .44], [.0921, .38], [.1217, .32], [.1743, .22]]) { const at = ((t + S.gap) * sr) | 0, w = (.0011 * sr) | 0; for (let k = 0; k < w * 3 && at + k < n; k++) d[at + k] += a * S.echo * exp(-k / w) * .32 * (.55 + .9 * Q()); }
    let y = 0, z = 0; for (let i = from; i < n; i++) { const t = (i - from) / sr, u = t / S.time, cut = 7000 * (1 - S.dark * .75) * exp(-u * 1.9) + 420, k = 1 - exp(-2 * PI * cut / sr); y += k * (Q() * 2 - 1 - y); z += k * (y - z); d[i] += z * exp(-6.9 * u) * min(1, t / .018) * .62 * pow(1 + u * 2.2, .6); }
    let p = 0, q = 0; const h = exp(-2 * PI * 130 / sr); for (let pass = 0; pass < 2; pass++) { p = q = 0; for (let i = 0; i < n; i++) { const x = d[i]; q = h * (q + x - p); p = x; d[i] = q; } } let e = 0; for (const v of d) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e;
  }, 2);
}

root.LANESOUND = {
  STYLES,
  make(ac, id, to = ac.destination) {
    const S = STYLES[id] || STYLES.real, B = bank(ac, S), G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, filt = (type, f, q, v) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (v != null) b.gain.value = v; return b; };
    const all = G(1), hits = G(1.15), low = G(.3 * S.low), near = G(1), far = filt('lowpass', S.far, .5), dry = G(S.dry), send = G(S.wet), verb = ac.createConvolver(), push = ac.createWaveShaper(), glue = ac.createDynamicsCompressor(), stop = ac.createDynamicsCompressor(), end = G(S.vol);
    verb.normalize = false; verb.buffer = room(ac, S); // the low part is pushed a little, which adds overtones that a small speaker can still play
    { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = tanh(x * 2.1) / tanh(2.1) * .86 + .07 * x * x; } push.curve = c; push.oversample = '2x'; }
    hits.connect(all); low.connect(push).connect(all); all.connect(far).connect(dry).connect(glue); all.connect(send).connect(verb).connect(glue); near.connect(glue); const some = G(.22); near.connect(some).connect(verb);
    glue.threshold.value = -20; glue.ratio.value = 2.6; glue.attack.value = .006; glue.release.value = .22; glue.knee.value = 10; stop.threshold.value = -3; stop.ratio.value = 18; stop.attack.value = .001; stop.release.value = .08; stop.knee.value = 2; glue.connect(end).connect(stop).connect(to);
    const one = (list, v, when, into, x = 0, rate = 1, at) => { const s = ac.createBufferSource(), g = G(v); s.buffer = list[at ?? Q() * list.length | 0]; s.playbackRate.value = rate * (.985 + Q() * .03); if (ac.createStereoPanner && x) { const p = ac.createStereoPanner(); p.pan.value = clamp(x * .55, -.5, .5); s.connect(g).connect(p).connect(into); } else s.connect(g).connect(into); s.start(when); };
    let rumble = null; const API = {
      id: STYLES[id] ? id : 'real', near, S,
      // The whole crash of one ball, from the moment it reaches the pins. r comes from BOWL.roll.
      crash(r, when = ac.currentTime + .01) {
        if (r.gutter || !r.hits.length) return; const t0 = when, v = clamp(r.speed / 9, .5, 1.25), many = clamp(r.hits.filter(h => h[0] < .35).length / 28, .22, 1), first = r.hits[0][0]; one(B.ball, (.62 + .5 * many) * v, t0 + first, low, r.at); let last = {}, n = 0;
        for (const [t, dv, on, pin, x] of r.hits) { if (n > 150 || last[pin] && t - last[pin] < .024) continue; last[pin] = t; n++; const a = pow(clamp(dv / 5.5, .05, 1.5), .85), late = t0 + t + Q() * .006; one(B.pin, a * (on === 'pit' ? .4 : .78), late, hits, x, 1, pin * 2 + (Q() * 2 | 0)); if (on !== 'pit' && dv > .9) for (let k = 0, w = late, z = a; k < 2; k++) { w += .013 + Q() * .034; z *= .3 + Q() * .25; one(B.pin, z * .7, w, hits, x, .97 + Q() * .08); } if (on === 'ball' && t - first > .015) one(B.ball, a * .5 * v, late, low, x, 1.06); if (on === 'wall') one(B.wall, a * .85, late, low, x); else if (on === 'pit') one(B.wall, a * .3, late, low, x, .82); else if (on === 'pin' && dv > 1.4) one(B.wall, a * .22, late, low, x, 1.25); }
        const deck = r.ball.findIndex(b => b[1] < .02); if (deck > 0) one(B.pit, .95 * v, t0 + deck / 60, low); // the ball drops into the pit
      },
      rumble(v, away = 0) { if (!rumble) { const s = ac.createBufferSource(), b = filt('lowpass', 240, .6), h = filt('highpass', 48), g = G(0); s.buffer = buf(ac, 2.7, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { y += .06 * (Q() * 2 - 1 - y); d[i] = y * 3 * (1 + .35 * sin(i / sr * 2 * PI * 7.03) + .2 * sin(i / sr * 2 * PI * 17.4)); } for (let i = 0; i < 2000; i++) { const u = i / 2000; d[n - 2000 + i] = d[n - 2000 + i] * (1 - u) + d[i] * u; } }); s.loop = true; s.loopStart = 2000 / ac.sampleRate; s.connect(b).connect(h).connect(g).connect(near); s.start(); rumble = { s, g, b }; } rumble.g.gain.setTargetAtTime(v * 1.5, ac.currentTime, .06); rumble.b.frequency.setTargetAtTime(330 - 150 * away, ac.currentTime, .1); }
      , close() { try { if (rumble) rumble.s.stop(); stop.disconnect(); } catch { /* already gone */ } }
    }; return API;
  }
};
})(globalThis);
