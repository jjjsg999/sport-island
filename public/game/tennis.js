// tennis.js: the rules and the ball. No page and no pictures, so whole matches can be tested on their own.
// Team 0 plays from the near end (z above 0), team 1 from the far end. Distances are metres, times are seconds.
(function (root) {
'use strict';
const W1 = 4.115, W2 = 5.485, L = 11.885, SV = 6.4, OF = 1.38, OB = .84, { abs, min, max, hypot, sign, ceil } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
// reach: how early or late, in seconds, sends the ball to the edge. Set from real swings, which vary by about 0.075 s.
// sp, d, err, tf, wide are the computer's running speed, thinking time, mistakes, shot time and how often it picks the open side.
const LEVELS = [
  { name: 'Easy', reach: .25, sp: 4, d: .28, err: .055, tf: 1.34, wide: .3 },
  { name: 'Medium', reach: .21, sp: 5, d: .22, err: .03, tf: 1.17, wide: .55 },
  { name: 'Hard', reach: .17, sp: 5.9, d: .17, err: .018, tf: 1.03, wide: .7 }];
// A low, floating toss. The ball stays within reach from 'from' to 'to', so it can be hit at once or after a pause. 'hit' is the top, and the best moment.
const TOSS = { g: 5, v: 3.75, hit: .75, from: .28, to: 1.32, wide: .42 };
// How easily the phone notices a movement: a toss can be a gentle lift, a stroke is a real swing.
const FEEL = { serve: { on: 250, snap: 1.7, roll: true }, toss: { on: 320, snap: 2.4, roll: true }, rally: { on: 380, snap: 3.4, roll: false } };

root.TENNIS = { FEEL, LEVELS, W1, W2, L, SV, OF, OB };
// o: { teams: [[{ human, left, level }], [...]], level, games, first, random, on(type, data) }
root.tennisMatch = function (o) {
  const R = o.random || Math.random, level = o.level || 0, LV = LEVELS[level], dbl = max(o.teams[0].length, o.teams[1].length) > 1, HW = dbl ? W2 : W1, WIDE = dbl ? 4.55 : 3.35, need = o.games || 1, on = o.on || (() => {});
  const actors = [], teams = o.teams.map((t, i) => t.map((p, slot) => { const a = { i: actors.length, team: i, side: i ? -1 : 1, slot, human: !!p.human, left: !!p.left, lv: LEVELS[p.level ?? level], x: 0, z: 0, tx: 0, tz: 0, home: 0, from: 0, kind: 'F', sw: null, pend: null, perfect: 0, hits: 0 }; actors.push(a); return a; }));
  const M = { actors, teams, dbl, HW, T: 0, state: 'idle', shot: null, pts: [0, 0], games: [0, 0], rally: 0, best: 0, server: null, ball: { x: 0, y: 1, z: 0 }, last: null, winner: null };
  let gameNo = o.first || 0, until = 0, tossAt = 0;
  const foes = a => teams[1 - a.team], hold = a => ({ x: a.x - a.side * .3 * (a.left ? -1 : 1), y: 1.32, z: a.z - a.side * .5 });

  const at = t => { let s = M.shot.segs[0]; for (const q of M.shot.segs) if (q.t <= t) s = q; const u = t - s.t; return { x: s.p.x + s.v.x * u, y: s.p.y + s.v.y * u - .5 * s.g * u * u, z: s.p.z + s.v.z * u }; };
  M.at = at;
  // Early sends a right-hander's forehand to the left, late to the right. A backhand is the other way round, and so is a left-hander.
  // A long rally heats up: the timing gets tighter with every shot, for everyone. Having to run for the ball tightens it too, so good placing pays.
  const LATE = 1.35, HEAT = actors.every(a => a.human) ? .05 : .042, reach = a => M.state === 'toss' ? TOSS.wide : LV.reach * (max(.14, 1 - max(0, M.rally - 2) * HEAT) * (1 - .32 * (M.shot && M.shot.to === a && M.shot.run || 0))), aimAt = (a, e, kind = a.kind) => clamp(e / reach(a), -1, 1) * ((kind === 'B') !== a.left ? -1 : 1);
  M.aimAt = aimAt; M.reach = reach;
  // Where a ball aimed this way lands, for the arrow on the court.
  M.spot = (a, aim) => { if (M.state === 'toss') { const sg = -sign(a.x); return { x: sg * lerp(.7, 3.5, clamp(.5 + aim * a.side * sg * .5, 0, 1)), z: -a.side * 5.4 }; } return { x: aim * a.side * WIDE, z: -a.side * 9.3 }; };

  function fire(by, p0, bx, bz, tf, { serve, net } = {}) {
    const segs = [], T = M.T, to = 1 - by.team;
    if (net) {
      const k = .5 * abs(p0.z) / 12 + .1, q = { x: lerp(p0.x, bx, .5), y: .55, z: by.side * .12 }, v = { x: (q.x - p0.x) / k, y: (q.y - p0.y + 4.5 * k * k) / k, z: (q.z - p0.z) / k };
      segs.push({ t: T, p: p0, v, g: 9 }, { t: T + k, p: q, v: { x: 0, y: 0, z: by.side * .7 }, g: 9 }, { t: T + k + .33, p: { x: q.x, y: .1, z: by.side * .35 }, v: { x: 0, y: 1.2, z: by.side * .5 }, g: 9 }, { t: T + k + .6, p: { x: q.x, y: .1, z: by.side * .5 }, v: { x: 0, y: 0, z: 0 }, g: 0 });
      M.shot = { by, team: to, to: null, segs, tb: T + k, tc: 1e9, net: true, inn: false }; return;
    }
    const tn = tf * abs(p0.z) / (abs(p0.z) + abs(bz)), g = max(11, (1.28 - lerp(p0.y, .1, tn / tf)) * 2 / (tn * (tf - tn)));
    const v = { x: (bx - p0.x) / tf, y: (.1 - p0.y + .5 * g * tf * tf) / tf, z: (bz - p0.z) / tf }, tb = T + tf, keep = .74; segs.push({ t: T, p: p0, v, g });
    let q = { t: tb, p: { x: bx, y: .1, z: bz }, v: { x: v.x * keep, y: clamp((g * tf - v.y) * (serve ? .66 : .7), 2.9, 6), z: v.z * keep }, g: 11 }; segs.push(q);
    for (let i = 0; i < 3; i++) { const d = 2 * q.v.y / q.g; q = { t: q.t + d, p: { x: q.p.x + q.v.x * d, y: .1, z: q.p.z + q.v.z * d }, v: { x: q.v.x * .7, y: q.v.y * .6, z: q.v.z * .7 }, g: 11 }; segs.push(q); }
    const inn = serve ? abs(bz) <= SV + .05 && abs(bx) <= W1 + .05 && bx * p0.x <= .02 : abs(bx) <= HW + .06 && abs(bz) <= L + .06;
    const s = M.shot = { by, team: to, to: null, segs, tb, tc: tb + clamp((12.3 - abs(bz)) / abs(segs[1].v.z), .27, (segs[2].t - tb) * .82), inn, t2: segs[2].t, serve, tf };
    s.C = at(s.tc);
    if (inn) {
      const side = teams[to]; let a = side[0];
      if (side.length > 1) { const own = side.find(q => sign(q.home) === sign(s.C.x)) || a; a = abs(s.C.x) < .7 && !serve ? side.find(q => q !== M.last[to]) || own : own; if (serve) a = side.find(q => q.receives) || own; }
      s.to = a; const h = a.left ? -1 : 1, xf = s.C.x - a.side * h * OF, xb = s.C.x + a.side * h * OB, f = abs(xf - a.x) <= abs(xb - a.x) + .9;
      a.kind = f ? 'F' : 'B'; a.tx = f ? xf : xb; a.tz = s.C.z + a.side * (f ? .34 : .63); s.run = serve ? 0 : clamp((abs(a.tx - a.x) - 1.5) / 3.5, 0, 1); a.from = T + (a.human ? .05 : a.lv.d);
    }
    by.tx = dbl ? by.home : clamp(-bx * .12, -1, 1); by.tz = by.side * 12.7; by.from = T + .3;
  }
  const swing = (a, th, kind, whiff) => { a.sw = { t0: M.T, th, kind, whiff }; };
  // k: { aim or wx, pw 0-1, q: 0 weak, 1 good, 2 perfect, net, out }
  function strike(a, k) {
    const p = { ...M.ball }, s = a.side, quick = max(.76, 1 - M.rally * .018), serve = M.state === 'toss'; let bx, bz, tf;
    if (serve) { const sg = -sign(a.x), wx = k.wx ?? k.aim * s; bx = sg * lerp(.7, 3.5, clamp(.5 + wx * sg * .5, 0, 1)); bz = -s * (k.q === 2 ? 6 : 5.2); tf = lerp(1.05, .7, k.pw * (.55 + k.q * .225)); M.state = 'rally'; M.rally = 0; }
    else { bx = (k.wx ?? k.aim * s) * WIDE + (R() - .5) * (k.q ? .24 : .9); bz = -s * (lerp(7.6, 10.7, k.pw) + (R() - .5) * .3); tf = (k.tf ?? lerp(1.42, .98, k.pw * (k.q ? 1 : .5))) * (k.q === 2 ? .92 : 1) * quick; if (k.out) bx = sign(bx || 1) * (HW + .5 + R()); }
    M.rally++; M.best = max(M.best, M.rally); a.hits++; if (k.q === 2) a.perfect++; M.last[a.team] = a; a.pend = null;
    fire(a, p, bx, bz, tf, { serve, net: k.net }); M.shot.hot = k.q === 2; on('hit', { a, p, q: k.q, pw: k.pw, aim: k.aim, serve });
  }
  function award(team, why) {
    if (M.state === 'over' || M.state === 'end') return; M.state = 'over'; M.shot.done = true; M.winner = team; until = M.T + 2.3;
    const p = ++M.pts[team]; let game = false; if (p >= 4 && p - M.pts[1 - team] >= 2) { game = true; M.games[team]++; }
    on('point', { team, why, by: M.shot.by, game, rally: M.rally, soon: !!M.shot.soon }); if (game) { if (M.games[team] >= need) { M.state = 'end'; on('match', { team }); } else { until += .9; on('game', { team }); } M.newGame = true; }
  }
  function setServe() {
    if (M.newGame) { M.pts = [0, 0]; gameNo++; M.newGame = false; }
    const t = gameNo % 2, side = teams[t], s = side[(gameNo >> 1) % side.length], k = (M.pts[0] + M.pts[1]) % 2 ? -1 : 1, g = s.side, r = teams[1 - t]; M.server = s; M.last = [null, null]; M.last[t] = s;
    for (const a of actors) { a.sw = a.pend = null; a.from = M.T; a.receives = false; }
    s.x = s.tx = s.home = g * k * (dbl ? 2.2 : 1.3); s.z = s.tz = g * 12.15; const mate = side.find(a => a !== s); if (mate) { mate.home = mate.tx = -g * k * 2.7; mate.tz = g * 11.4; }
    const get = r.length > 1 ? r[k === 1 ? 0 : 1] : r[0]; get.receives = true; get.home = get.tx = -g * k * (dbl ? 2.9 : 2.3); get.tz = -g * 12.7; const other = r.find(a => a !== get); if (other) { other.home = other.tx = g * k * 2.7; other.tz = -g * 12; }
    if (!dbl) { s.home = get.home = 0; } M.state = 'serve'; M.shot = null; tossAt = M.T + (s.human ? 1e9 : 1.5); on('serve', { a: s });
  }
  function toss() { const a = M.server; M.state = 'toss'; M.shot = { by: null, team: a.team, to: a, segs: [{ t: M.T, p: hold(a), v: { x: a.side * .95 * (a.left ? -1 : 1), y: TOSS.v, z: 0 }, g: TOSS.g }], tb: 1e9, tc: M.T + TOSS.hit, inn: true }; M.shot.C = at(M.shot.tc); on('toss', { a }); }
  // A person swings. t: when they meant to hit, in match time. That can be a moment ahead, because a swing is noticed as it starts.
  // Forgiving on purpose. Until the strings meet the ball, a new swing replaces the one before, so a movement mistaken for a swing costs nothing.
  M.swing = function (a, t, pw = .6) {
    const T = M.T, s = M.shot;
    if (M.state === 'serve') { if (a === M.server && T - a.from > .5) toss(); return 'toss'; }
    if (M.state === 'toss') { // any swing after the toss serves, as soon as the ball has left the hand
      if (a !== M.server) return null; const t0 = s.segs[0].t; if (T - t0 < .2 || weaker(a, pw)) return null;
      const th = clamp(t, max(T + .05, t0 + TOSS.from), max(T + .05, t0 + TOSS.to)), e = th - s.tc; swing(a, th, 'S'); a.pend = { th, k: { aim: aimAt(a, e, 'S'), pw, q: abs(e) < .13 ? 2 : 1 } }; on('judge', { a, e }); return a.pend.k.q;
    }
    if (!s || s.to !== a || M.state !== 'rally') { if (!a.sw || T > a.sw.th + .3) swing(a, T + .15, 'F', true); return null; }
    const e = t - s.tc, r = reach(a); if (weaker(a, pw)) return null;
    if (e < -max(.24, r * 1.9)) { if (!a.pend) { swing(a, T + .15, a.kind, true); s.soon = true; } return 'early'; } // too soon to reach the ball. Nothing is lost: swing again
    if (e > r * LATE) { if (!a.pend) { swing(a, T + .15, a.kind, true); on('judge', { a, e, miss: true }); } return 'miss'; }
    const q = abs(e) < r * .3 ? 2 : abs(e) < r * 1.2 ? 1 : 0, th = max(T + .05, s.tc + clamp(e, 0, .05));
    swing(a, th, a.kind); a.pend = { th, k: { aim: aimAt(a, e), pw, q } }; on('judge', { a, e }); return q;
  };
  // The arm coming home after a full swing is not a new swing.
  const weaker = (a, pw) => a.pend && a.pend.k.pw >= .45 && pw < a.pend.k.pw * .55;
  M.power = (a, pw) => { if (a.pend) a.pend.k.pw = pw; }; // the swing's real speed, known a moment after it starts
  function robot(a) {
    const s = M.shot, c = a.lv; if (s.did || !s.inn) return; if (!s.sw && M.T > s.tc - .22) { s.sw = 1; swing(a, s.tc, a.kind); } if (M.T < s.tc) return; s.did = 1;
    const far = hypot(a.x - a.tx, (a.z - a.tz) * .7); if (far > .95) return; const late = far > .35, ex = R() < c.err + max(0, M.rally - 8) * .008 + (s.hot ? .07 : 0);
    let wx = R() * 1.2 - .6; if (!late && R() < c.wide) { let far = -1; for (let i = 0; i < 5; i++) { const w = R() * 1.8 - .9, d = min(...foes(a).map(f => abs(f.x - w * WIDE))); if (d > far) { far = d; wx = w; } } }
    strike(a, { wx: late ? wx * .5 : wx, pw: late ? .2 : .55 + R() * .3, tf: late ? 1.45 : c.tf * (.94 + R() * .12), q: late ? 0 : 1, net: ex && R() < .45, out: ex });
  }
  function serveBot(a) { const s = M.shot; if (!s.sw && M.T > s.tc - .2) { s.sw = 1; swing(a, s.tc, 'S'); } if (M.T >= s.tc) strike(a, { wx: R() * 1.6 - .8, pw: clamp(.15 + a.lv.wide * .7 + R() * .2, 0, 1), q: 1 }); }
  M.step = function (dt) {
    const T = M.T += dt; for (const a of actors) { const x0 = a.x; if (T > a.from) { const dx = a.tx - a.x, dz = a.tz - a.z, d = hypot(dx, dz); if (d > .001) { const f = min(1, min(M.state === 'rally' || M.state === 'toss' ? a.human ? 8.5 : a.lv.sp * (dbl ? .66 : 1) : 5, d * 9) * dt / d); a.x += dx * f; a.z += dz * f; } } a.vx = lerp(a.vx || 0, (a.x - x0) / max(dt, .001), 1 - Math.exp(-12 * dt)); }
    if (M.state === 'serve') { M.ball = hold(M.server); if (T > tossAt) toss(); }
    else if (M.shot) {
      const s = M.shot; M.ball = at(T);
      const p = s.to && s.to.pend; if (p && T >= p.th && (M.state === 'toss' || M.state === 'rally')) { M.ball = at(p.th); strike(s.to, p.k); }
      else if (M.state === 'toss') { const a = M.server; if (!a.human) serveBot(a); else if (T > s.segs[0].t + TOSS.to + .22 && !a.pend) { M.state = 'serve'; M.shot = null; a.from = T; tossAt = 1e9; on('serve', { a, again: true }); } }
      else if (M.state === 'rally') {
        if (!s.b && T >= s.tb) { s.b = 1; if (!s.net) on('bounce', { p: s.segs[1].p }); if (s.net) award(s.team, 'net'); else if (!s.inn) award(s.team, 'out'); }
        if (M.state === 'rally' && M.shot === s && s.to) { if (!s.to.human) robot(s.to); if (M.shot === s && !s.to.pend && T > s.tc + reach(s.to) * LATE + .06 && T > min(s.t2, s.tc + .5)) award(s.by.team, s.serve ? 'ace' : 'winner'); }
      }
    }
    if (M.state === 'over' && T > until) setServe();
  };
  M.takeOver = (a, human) => { a.human = human; if (M.state === 'serve' && M.server === a) tossAt = M.T + (human ? 1e9 : 1.5); };
  M.score = () => M.pts.map((p, i) => { const q = M.pts[1 - i]; return p >= 3 && q >= 3 ? p > q ? 'Ad' : p < q ? '–' : '40' : ['0', '15', '30', '40'][min(p, 3)]; });
  for (const a of actors) { a.z = a.tz = a.side * 12.6; a.x = dbl ? (a.slot ? -2.7 : 2.7) * a.side : 0; } setServe(); return M;
};
})(globalThis);
