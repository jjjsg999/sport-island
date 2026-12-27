// roller.js: works out what the pins do, away from the picture, so that nothing on the screen ever stutters. Used as a worker, and as a plain script on the page that starts it.
(function (root) {
'use strict';
if (typeof document === 'undefined') { // the worker
  importScripts('pins.js'); const up = import('../vendor/rapier.mjs').then(m => BOWL.load(m.default));
  onmessage = async e => { try { await up; if (e.data.o) { const r = BOWL.roll(e.data.o, e.data.pins || undefined); postMessage({ id: e.data.id, r }, r.frames.map(f => f.buffer)); } else postMessage({ id: e.data.id, ready: true }); } catch (err) { postMessage({ id: e.data.id, bad: String(err) }); } }; return;
}
const here = document.currentScript.src, at = f => new URL(f, here).href; let w = null, n = 0, plain = null; const waiting = new Map();
// If workers are not possible, the page does the sums itself.
const own = () => plain ||= import(at('../vendor/rapier.mjs')).then(m => BOWL.load(m.default));
const ask = m => new Promise((yes, no) => { const id = ++n; waiting.set(id, { yes, no }); w.postMessage({ id, ...m }); });
root.ROLLER = {
  load() { return this.up ||= (async () => { try { w = new Worker(here); w.onmessage = e => { const q = waiting.get(e.data.id); waiting.delete(e.data.id); if (q) e.data.bad ? q.no(e.data.bad) : q.yes(e.data.r); }; w.onerror = () => { for (const q of waiting.values()) q.no('worker'); waiting.clear(); }; await Promise.race([ask({}), new Promise((_, no) => setTimeout(() => no('slow'), 15000))]); } catch { w = null; await own(); } })(); },
  roll(o, pins, done) { (w ? ask({ o, pins }).catch(() => own().then(() => BOWL.roll(o, pins))) : own().then(() => BOWL.roll(o, pins))).then(done); }
};
})(globalThis);
