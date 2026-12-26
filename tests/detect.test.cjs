require('../public/swing/detect.js'); const assert = require('assert'), { play, stroke, axis } = require('./motion.cjs');
// Everyone starts by turning the phone about for a moment, as the phone page asks.
const warm = [{ at: -100, ms: 700, turn: [140, 60, 0] }, { at: 300, ms: 700, turn: [-100, 90, 130] }];
const run = (parts, o, set = {}) => { parts = [...warm, ...parts]; const d = swingDetector(set), got = []; play(parts, o, (t, r, e) => { d.orient(t, ...e); const m = d.motion(t, r); if (m) got.push(m); }); return { got, swings: got.filter(m => m.k === 'swing'), peaks: got.filter(m => m.k === 'peak'), info: d.info() }; };
const many = (kind, n, s) => { const p = []; for (let i = 0; i < n; i++) p.push(...stroke(1500 + i * 2000, kind, s * (.85 + .3 * ((i * 37) % 10) / 10))); return p; };
let bad = 0; const row = (n, ok, more) => { console.log(ok ? 'ok ' : 'BAD', n, more || ''); if (!ok) bad++; };
for (const order of ['zxy', 'xyz']) for (const unit of [1, Math.PI / 180]) for (const kind of ['forehand', 'backhand', 'overhead']) for (const s of [.75, 1, 1.6]) {
  const r = run(many(kind, 20, s), { ms: 42500, order, unit }), sides = r.peaks.filter(p => p.side === kind).length, early = r.swings.filter(p => p.side === kind).length;
  const late = r.swings.map((w, i) => w.t - (1500 + i * 2000)); row(`${order} ${unit === 1 ? 'deg' : 'rad'} ${kind} x${s}`, r.swings.length === 20 && r.peaks.length === 20 && sides >= 19, `${r.swings.length}/20, side ${early} then ${sides}, ${r.info.way}, start ${Math.min(...late).toFixed(0)}..${Math.max(...late).toFixed(0)} ms`);
}
{ const r = run(many('forehand', 10, 1), { ms: 22500 }, { left: true }); row('left-handed turns forehand into backhand', r.peaks.every(p => p.side === 'backhand')); }
{ const p = []; for (let t = 0; t < 30000; t += 520) p.push({ at: t, ms: 500, turn: [(t / 520) % 2 ? 170 : -170, 40, (t / 520) % 2 ? 120 : -120] }); const r = run(p, { ms: 30000, noise: 60 }); row('30 s of walking about gives no swings', !r.swings.length, r.swings.length); }
{ const p = []; for (let t = 1000; t < 25000; t += 1500) p.push({ at: t, ms: 500, turn: [0, 0, 0] }); const r = run([{ at: 2000, ms: 400, turn: [0, 700, 0] }], { ms: 6000, start: axis(1, 0, 0, 0) }); row('rolling the wrist is not a swing', !r.swings.length, r.swings.length); }
for (const start of [axis(1, 0, 0, 80), axis(1, 0, 0, -30), axis(0, 1, 0, 90)]) { const r = run(many('forehand', 10, 1), { ms: 22500, start }); row('held another way', r.swings.length === 10 && r.peaks.filter(p => p.side === 'forehand').length >= 9, r.swings.length + ' ' + r.peaks.map(p => p.side[0]).join('')); }
{ const p = []; for (let i = 0; i < 12; i++) p.push({ at: 1000 + i * 700, ms: 240, turn: [0, 0, i % 2 ? -800 : 800] }); const r = run(p, { ms: 10500 }); row('quick rally, no pause between strokes', r.swings.length === 12, r.swings.length + '/12'); }
if (bad) { console.log(bad + ' failed'); process.exit(1); } console.log('all passed');
