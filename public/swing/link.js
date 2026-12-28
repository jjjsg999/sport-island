// link.js: how a phone and the PC reach each other. Everything can go through the Cloudflare room.
// A direct phone-to-PC link is tried as well. Swings go both ways and the PC uses whichever arrives first.
(function (root) {
'use strict';
const ICE = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }, now = () => performance.now(), parse = d => { try { return JSON.parse(d); } catch { return null; } };

// The phone's end. o: { room, id, hi() -> what to say on joining, on(message), state(text) }
root.phoneLink = function (o) {
  let pc = null, dc = null, seq = 0, best = null, samples = [], burst = 0, timer = 0;
  const direct = () => !!dc && dc.readyState === 'open';
  const net = NET.connect({ role: 'pad', room: o.room, id: o.id, open() { hello(); }, message(m) { got(m, 'relay'); }, down(code) { o.state(code === 4004 ? 'nopc' : code === 4003 ? 'full' : code === 4002 ? 'other' : 'lost'); return code !== 4002; } });
  function hello() { net.send({ k: 'hi', ...o.hi() }); burst = 12; clearTimeout(timer); ping(); }
  function ping() { const m = { k: 'ping', p: now() }; direct() ? dc.send(JSON.stringify(m)) : net.send(m); timer = setTimeout(ping, burst-- > 0 ? 90 : 2000); }
  async function got(m, way) {
    if (!m) return;
    if (m.k === 'pong') { const t = now(), s = { at: t, trip: t - m.p, off: m.t - (m.p + t) / 2 }; samples = samples.filter(q => t - q.at < 60000).slice(-40); samples.push(s); best = samples.reduce((a, b) => b.trip < a.trip ? b : a); return; }
    if (m.k === 'rtc') { try { await rtc(m.d); } catch { /* the room still works */ } return; }
    if (m.k === 'screen') { if (m.on) hello(); o.state(m.on ? 'on' : 'nopc'); return; }
    o.on(m, way);
  }
  async function rtc(d) {
    if (d.offer) {
      if (pc) pc.close(); const mine = pc = new RTCPeerConnection(ICE); dc = null;
      mine.onicecandidate = e => e.candidate && net.send({ k: 'rtc', d: { ice: e.candidate } });
      mine.ondatachannel = e => { dc = e.channel; dc.onmessage = q => got(parse(q.data), 'direct'); dc.onopen = () => { burst = 12; clearTimeout(timer); ping(); }; };
      await mine.setRemoteDescription(d.offer); for (const c of mine.early || []) await mine.addIceCandidate(c); await mine.setLocalDescription(await mine.createAnswer()); net.send({ k: 'rtc', d: { answer: mine.localDescription } });
    } else if (d.ice && pc) { if (pc.remoteDescription) await pc.addIceCandidate(d.ice); else (pc.early = pc.early || []).push(d.ice); }
  }
  const pcTime = (t = now()) => t + (best ? best.off : 0);
  return {
    direct, pcTime, up: () => net.ready(), trip: () => best ? best.trip : null,
    send(m) { net.send(m); },
    // Matters: goes both ways, numbered so the PC can drop the copy.
    sure(m) { const s = JSON.stringify({ ...m, i: ++seq, s: pcTime() }); if (direct()) dc.send(s); net.send(JSON.parse(s)); },
    // Only the newest matters, such as where the racket points.
    fast(m) { if (direct()) { if (dc.bufferedAmount < 2000) dc.send(JSON.stringify(m)); return true; } net.send(m); return false; },
    again: () => net.again(), stop() { clearTimeout(timer); net.stop(); if (pc) pc.close(); }
  };
};

// The PC's end. o: { room, id, on(phone, message, way), join(phone), left(phone), down(code) }
root.screenLink = function (o) {
  const phones = new Map();
  const net = NET.connect({ role: 'screen', room: o.room, id: o.id, open() { o.open && o.open(); }, down: c => o.down(c), message(m) {
    if (Array.isArray(m)) return got(m[0], m[1], 'relay');
    if (m.k === 'left') { const f = phones.get(m.id); if (f) { f.here = false; o.left(f); } }
  } });
  function got(id, m, way) {
    if (!m) return; let f = phones.get(id); const t = now();
    if (m.k === 'hi') { if (!f) phones.set(id, f = { id, seen: new Set(), delay: { relay: [], direct: [] } }); f.here = true; const fresh = f.s !== m.s; f.s = m.s; if (fresh) f.seen.clear(); o.join(f, m); if (fresh || !f.dc || f.dc.readyState !== 'open') call(f); return; }
    if (!f) return;
    if (m.k === 'ping') { reply(f, { k: 'pong', p: m.p, t: now() }, way); return; }
    if (m.k === 'rtc') { answer(f, m.d).catch(() => {}); return; }
    if (m.i) { f.delay[way].push(t - m.s); if (f.seen.has(m.i)) return; f.seen.add(m.i); if (f.seen.size > 400) f.seen = new Set([...f.seen].slice(-200)); }
    o.on(f, m, way);
  }
  function reply(f, m, way) { if (way === 'direct' && f.dc && f.dc.readyState === 'open') f.dc.send(JSON.stringify(m)); else net.send([[f.id, m]]); }
  async function call(f) {
    if (f.calling && now() - f.calling < 4000) return; f.calling = now(); if (f.pc) f.pc.close(); f.early = [];
    try {
      const pc = f.pc = new RTCPeerConnection(ICE), dc = f.dc = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 1 });
      dc.onmessage = e => got(f.id, parse(e.data), 'direct'); pc.onicecandidate = e => e.candidate && net.send([[f.id, { k: 'rtc', d: { ice: e.candidate } }]]);
      await pc.setLocalDescription(await pc.createOffer()); net.send([[f.id, { k: 'rtc', d: { offer: pc.localDescription } }]]);
    } catch { /* the room still works */ }
  }
  async function answer(f, d) { if (!f.pc) return; if (d.answer) { await f.pc.setRemoteDescription(d.answer); for (const c of f.early) await f.pc.addIceCandidate(c); f.early = []; } else if (d.ice) { if (f.pc.remoteDescription) await f.pc.addIceCandidate(d.ice); else f.early.push(d.ice); } }
  return { phones, say(f, m) { reply(f, m, 'relay'); }, // always arrives, in order
    quick(f, m) { reply(f, m, 'direct'); }, // soonest, such as the sound of a hit
    direct: f => !!f.dc && f.dc.readyState === 'open', stop: () => net.stop() };
};
})(globalThis);
