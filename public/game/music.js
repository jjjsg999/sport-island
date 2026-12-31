// music.js: plays the music on the TV. The game says what is happening through MUSIC.cue, docs/music.md lists every signal, and everything about what plays when is decided here. All pieces are our own.
// A bed is a piece that goes round and round. A jingle plays once, over the bed, which makes room for it.
(function (root) {
'use strict';
const { min, max, ceil } = Math, PRE = .1; // every loop has a little of its end before it and of its beginning after it, so that it goes round without a gap
// How long once round is, in seconds, how long a bar is, and how loud it plays under the game. Deuce and game point go through once: about as long as anybody takes to serve.
const at = (bars, bpm, loud) => ({ s: bars * 240 / bpm, bar: 240 / bpm, loud }), BEDS = {
  menu: at(32, 124, .8), outro: at(32, 124, .85), 'tennis-intro': at(8, 120, .8), 'tennis-changeover': at(16, 120, .7), 'tennis-win': at(18, 120, .95), 'tennis-lose': at(16, 138, .9),
  'bowl-loop': at(48, 132, .5), 'bowl-results': at(16, 126, .9), 'golf-intro': at(16, 128, .6), 'golf-results': at(24, 130, .9), 'tennis-deuce': { loud: .85 }, 'tennis-game-point': { loud: .85 }, 'sword-win': at(16, 120, 1), 'sword-lose': at(16, 80, 1)
}, DUEL = at(24, 138, .95), LAYERS = [1, 2, 3, 4].map(n => 'sword-layer' + n), READY = 6 * 60 / 138; // READY: "ready" lands its blow on beat 6, just as the round begins, and the contest goes on from there in time
const NEED = {
  tennis: ['tennis-intro', 'tennis-game-point', 'tennis-deuce', 'tennis-changeover', 'tennis-win', 'tennis-lose'], bowl: ['bowl-loop', 'bowl-strike', 'bowl-spare', 'bowl-double', 'bowl-turkey', 'bowl-results'], sword: ['sword-ready', ...LAYERS, 'sword-round-won', 'sword-round-lost', 'sword-win', 'sword-lose'],
  golf: ['golf-par', 'golf-birdie', 'golf-bogey', 'golf-double-bogey', 'golf-eagle', 'golf-hole-in-one', 'golf-albatross', 'golf-results'], all: ['menu', 'join-1', 'join-2', 'join-3', 'join-4', 'outro']
}, LOUD = { on: .62, quiet: .24, off: 0 }, JINGLE = { on: .62, quiet: .38, off: .62 }; // JINGLE: how loud a jingle is next to music that is on, quiet or off
// Two switches. set: the music. jin: the jingles, which are the short pieces for a moment: somebody joins, a strike, a birdie, a round won.
let set = 'on', jin = true; try { const v = localStorage.getItem('si.music'); if (v in LOUD) set = v; jin = localStorage.getItem('si.jingles') !== 'off'; } catch { /* a private window */ }
let ac = null, main = null, duckG = null, bedG = null, tuneG = null; const got = {}, log = [], note = x => { log.push(x); if (log.length > 400) log.shift(); };
const now = () => ac.currentTime, ramp = (p, v, t, from = now()) => { p.cancelScheduledValues(from); p.setValueAtTime(p.value, from); p.linearRampToValueAtTime(v, from + max(.01, t)); };

/* ---- the files: the menu tune first, then what the chosen sport needs. Another sport's are let go, since they take a lot of memory once unpacked ---- */
const file = n => got[n] ||= { n, buf: null, p: fetch(`../audio/${n}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { if (got[n]) got[n].buf = b; return b; }).catch(e => { delete got[n]; console.warn('music', n, e); return null; }) }, buf = n => got[n] && got[n].buf;
let turn = 0; async function fetchFor(sport) { const me = ++turn, keep = new Set([...NEED.all, ...(NEED[sport] || [])]); for (const n in got) if (!keep.has(n)) delete got[n]; for (const n of [...NEED.all.slice(0, 5), ...(NEED[sport] || []), 'outro']) { await file(n).p; if (me !== turn) return; } }

/* ---- the bed ---- */
let bed = null, want = null; // bed: what plays: { name, g, src, t0, layers }. want: what should
const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
function hush(b, t = .8, from = now()) { if (!b) return; b.g.gain.cancelScheduledValues(from); b.g.gain.setValueAtTime(b.g.gain.value, from); b.g.gain.linearRampToValueAtTime(0, from + t); for (const s of b.src) s.stop(from + t + .05); }
// name: which piece, or null for none. over: how long the change takes. rise: how long the new one takes to come in.
function play(name, over = .8, rise = .05) {
  want = name; if (!ac || (bed ? bed.name === name : !name)) return; note(['bed', name]); const old = bed; bed = null; hush(old, over); if (!name) return;
  file(name).p.then(b => { if (!b || want !== name || bed) return; const o = BEDS[name], s = ac.createBufferSource(), g = gain(0), t = now() + .02; s.buffer = b; if (o.s) { s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + o.s; } s.connect(g).connect(bedG); s.start(t, o.s ? PRE : 0); ramp(g.gain, o.loud, rise, t); bed = { name, g, src: [s], t0: t, bar: o.bar }; });
}
// The next bar line, so that one piece follows another in time.
const barline = (b, early = .15) => { const n = now() + early; return b.t0 + ceil((n - b.t0) / b.bar) * b.bar; };
// Quieter for a while, for a jingle or for something that ought to be heard. The bed itself goes on.
let ducks = {}, low = 1; function duck(why, v, over = .15) { if (v == null) delete ducks[why]; else ducks[why] = v; const q = min(1, ...Object.values(ducks)); if (!ac || q === low) return; low = q; ramp(duckG.gain, q, over); }
/* ---- jingles: one at a time, and a lesser one never cuts off a greater ---- */
let tune = null; function jingle(name, { rank = 1, loud = 1, room = .3, over = false, music = false } = {}) { // music: it belongs to the music, and only sounds once
  if (!ac || (music ? set === 'off' : !jin)) return; if (!over && tune && tune.end > now() && tune.rank > rank) return; const b = buf(name); if (!b) { file(name); return; } note(['jingle', name]); const g = gain(loud), s = ac.createBufferSource(), t = now(); s.buffer = b; s.connect(g).connect(music ? bedG : tuneG); s.start(t); if (over) { duck('j' + name, room, .08); setTimeout(() => duck('j' + name, null, .5), b.duration * 600); return { t, s, g }; }
  if (tune && tune.end > t) { ramp(tune.g.gain, 0, .08); tune.s.stop(t + .1); } const me = tune = { s, g, rank, t, end: t + b.duration }; duck('tune', room, .08); setTimeout(() => tune === me && duck('tune', null, .7), max(200, b.duration * 1000 - 700)); return me;
}
const cut = (t = .3) => { if (tune && tune.end > now()) { ramp(tune.g.gain, 0, t); tune.s.stop(now() + t + .05); tune.end = 0; } duck('tune', null, t); };

/* ---- the duel: four recordings of one piece that run side by side. The tenser the round, the more of them are heard ---- */
let level = 0, surge = 0, ready = null;
function contest() { // starts in step with the blow that ends "ready"
  want = 'contest'; const old = bed, all = LAYERS.map(buf); bed = null; hush(old, .3); if (!all.every(Boolean)) return; const n = now() + .01, due = ready ? ready.t + READY : 0, near = due > n - .5 && due < n + .3, t = near ? max(n, due) : n, off = near ? t - due : 0; note(['bed', 'contest', +off.toFixed(3)]);
  const g = gain(DUEL.loud), layers = [], src = all.map((b, i) => { const s = ac.createBufferSource(), v = gain(i ? 0 : 1); s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + DUEL.s; s.connect(v).connect(g); s.start(t, PRE + off); layers.push(v); return s; }); g.connect(bedG); bed = { name: 'contest', g, src, t0: t - off, bar: DUEL.bar, layers }; level = 0; surge = 0;
}
// Louder on the next beat, quieter over a couple of seconds.
function mix() { if (!bed || !bed.layers) return; const top = surge > now() ? 3 : level; const beat = DUEL.bar / 4, t = bed.t0 + ceil((now() + .02 - bed.t0) / beat) * beat; bed.layers.forEach((v, i) => { const to = i <= top ? 1 : 0; if (v.to === to) return; v.to = to; ramp(v.gain, to, to ? .16 : 1.6, to ? t : now()); }); }
function burst() { if (!bed || !bed.layers) return; duck('open', null, .05); surge = now() + DUEL.bar * 2; mix(); setTimeout(mix, DUEL.bar * 2000 + 60); }

/* ---- the end of a game: that sport's own piece under the best moments, then the outro until somebody plays on ---- */
// With the music off and the jingles on, the piece begins and fades out after a few bars.
function flourish(name) { file(name).p.then(b => { if (!b || !scene.phase || scene.phase !== 'end' && scene.phase !== 'match') return; const o = BEDS[name], L = o.bar * ceil(5.5 / o.bar), s = ac.createBufferSource(), g = gain(o.loud), t = now(); note(['jingle', name]); s.buffer = b; s.connect(g).connect(tuneG); g.gain.setValueAtTime(o.loud, t + L - 1.4); g.gain.linearRampToValueAtTime(0, t + L); s.start(t, PRE, L); tune = { s, g, rank: 5, t, end: t + L }; }); }
let ending = null; function finale(name) { cut(.4); if (ac && set === 'off' && jin) flourish(name); play(name, .5, .05); ending = { name, t: ac ? now() : 0 }; clearInterval(finale.timer); finale.timer = setInterval(later, 250); }
function later() { if (!ending) { clearInterval(finale.timer); return; } if (!ac || scene.highlights || !bed || bed.name !== ending.name || now() - bed.t0 < 14 || !buf('outro')) return; const t = barline(bed), old = bed; ending = null; clearInterval(finale.timer); setTimeout(() => { if (bed !== old || want !== old.name) return; play('outro', 1.6, 1.2); }, max(0, (t - now()) * 1000)); }

/* ---- what to play when ---- */
const ROUND = null; // a tune during a round of golf. 'golf-intro' is ready for it, but the owner wants none: only the course, the club and the jingles
let scene = {}; const before = /^menu$|^outro$|-(win|lose|results)$/; // what never goes on into a match
const wait = {}, ON = {
  scene(s) { const was = scene; scene = s; if (s.sport !== was.sport || !was.phase) ac && fetchFor(s.sport); duck('pause', s.paused ? .35 : null, .3); if (s.phase === 'pick' || s.phase === 'menu') { ending = null; cut(); duck('open', null); play('menu', .7, .4); } else if (s.phase === 'warm') play('tennis-intro', .7); else if (s.phase === 'match' && was.phase !== 'match') { ending = null; if (before.test(want)) play(null, .6); } },
  join({ n }) { jingle('join-' + n, { rank: 1, loud: .9, room: .55, over: true }); },
  'tennis.start'() { play('tennis-intro', .5); }, 'tennis.serve'(d) { if (d.gamePoint) play('tennis-game-point', .3); else if (d.deuce) play('tennis-deuce', .3); }, 'tennis.rally'() { play(null, .45); }, 'tennis.game'() { play('tennis-changeover', .3, .5); }, 'tennis.end'({ won }) { finale(won ? 'tennis-win' : 'tennis-lose'); },
  // The lounge plays on under the bowling. It draws back while a ball is rolling.
  'bowl.start'() { play('bowl-loop', .6); }, 'bowl.release'() { duck('roll', .5, .5); clearTimeout(wait.roll); wait.roll = setTimeout(() => duck('roll', null, .8), 5200); }, 'bowl.result'({ kind, streak }) { duck('roll', null, .8); if (kind === 'strike') streak > 2 ? jingle('bowl-turkey', { rank: 4 }) : streak > 1 ? jingle('bowl-double', { rank: 3 }) : jingle('bowl-strike', { rank: 2 }); else if (kind === 'spare') jingle('bowl-spare', { rank: 1 }); }, 'bowl.end'() { finale('bowl-results'); },
  'sword.round'() { surge = level = 0; duck('open', null); play(null, .3); cut(.2); duck('tune', null, .05); ready = jingle('sword-ready', { rank: 3, room: 1, music: true }) || null; }, 'sword.fight'() { contest(); }, 'sword.level'(d) { level = d.level; mix(); }, 'sword.open'() { duck('open', .45, .12); clearTimeout(wait.open); wait.open = setTimeout(() => duck('open', null, .5), 1250); }, 'sword.counter'() { burst(); },
  'sword.fall'({ mine }) { duck('open', null); play(null, .25); jingle(mine ? 'sword-round-won' : 'sword-round-lost', { rank: 3, room: 1 }); }, 'sword.end'({ won }) { finale(won ? 'sword-win' : 'sword-lose'); },
  // Out on the course the tune waits while a ball is in the air, and goes on from where it was.
  'golf.hole'() { duck('shot', null); play(ROUND, .6, .3); }, 'golf.shot'() { duck('shot', 0, .4); clearTimeout(wait.back); }, 'golf.landed'({ holed }) { clearTimeout(wait.back); wait.back = setTimeout(() => duck('shot', null, 1.4), holed ? 400 : 1100); },
  'golf.holed'({ shots, par }) { clearTimeout(wait.back); duck('shot', null, 1); const d = shots - par; jingle(shots === 1 ? 'golf-hole-in-one' : d <= -3 ? 'golf-albatross' : d === -2 ? 'golf-eagle' : d === -1 ? 'golf-birdie' : d === 0 ? 'golf-par' : d === 1 ? 'golf-bogey' : 'golf-double-bogey', { rank: 2 + max(0, -d), room: .12 }); }, 'golf.card'() { clearTimeout(wait.back); duck('shot', null, 1); }, 'golf.end'() { duck('shot', null, .2); finale('golf-results'); }
};
function volume() { if (!main) return; ramp(main.gain, document.hidden ? 0 : 1, .25); ramp(bedG.gain, LOUD[set], .25); ramp(tuneG.gain, jin ? JINGLE[set] : 0, .2); }
document.addEventListener('visibilitychange', volume);
root.MUSIC = {
  cue(name, d = {}) { if (ON[name]) ON[name](d); },
  audio(c) {
    if (ac) return; ac = c; main = gain(0); duckG = gain(1); bedG = gain(0); tuneG = gain(0); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .16; bedG.connect(duckG).connect(main); tuneG.connect(main); main.connect(lim).connect(ac.destination); volume(); fetchFor(scene.sport); const w = want; want = null; if (w && w !== 'contest') play(w, 0, .6);
  },
  rows: () => [['Music', [['music.on', 'On', set === 'on'], ['music.quiet', 'Quiet', set === 'quiet'], ['music.off', 'Off', set === 'off']]], ['Jingles', [['music.jingles.on', 'On', jin], ['music.jingles.off', 'Off', !jin]]]],
  press(c) { const v = c.slice(6), j = /^jingles\.(on|off)$/.exec(v), keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* a private window */ } }; if (j) { const was = jin; jin = j[1] === 'on'; volume(); keep('si.jingles', j[1]); if (jin && !was) jingle('join-2', { loud: .8, room: .6, over: true }); } else if (v in LOUD) { set = v; volume(); keep('si.music', v); } }, // turning the jingles on plays a short one
  get jingles() { return !!ac; }, // the game's own few notes stay away: either the real jingles play, or nobody wants any
  // For the tests: what is playing, and what has been played.
  get state() { return { set, jingles: jin, loud: main ? [bedG.gain.value, tuneG.gain.value] : null, bed: bed && bed.name, want, layers: bed && bed.layers ? bed.layers.map(v => +(v.to ?? v.gain.value)) : null, low, tune: !!(tune && ac && tune.end > now()), log, files: Object.keys(got).filter(buf) }; }
};
})(globalThis);
