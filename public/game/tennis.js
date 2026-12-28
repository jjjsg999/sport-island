// tennis.js: the rules and the ball. No page and no pictures, so whole matches can be tested on their own.
// Team 0 plays from the near end (z above 0), team 1 from the far end. Distances are metres, times are seconds.
(function (root) {
'use strict';
const W1 = 4.115, W2 = 5.485, L = 11.885, SV = 6.4, OF = 1.38, OB = .84, { abs, min, max, hypot, sign, ceil } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
// Aiming is three targets. A swing within 'mid' seconds of the right moment goes to the middle, an earlier one across the body, a later one the other way.
// from, to: the earliest and latest that still reach the ball. pf: how close to the best moment of its target a perfect hit is.
// Set from real swings, which vary by about 0.075 s. keep: how much speed the ball keeps when it bounces in front of a person.
// sp, d, err, tf, wide are the computer's running speed, thinking time, mistakes, shot time and how often it picks the open side.
const LEVELS = [
  { name: 'Easy', mid: .13, from: .6, to: .4, pf: .07, keep: .64, sp: 4.3, d: .26, err: .055, tf: 1.34, wide: .3 },
  { name: 'Medium', mid: .12, from: .5, to: .35, pf: .058, keep: .68, sp: 5, d: .22, err: .034, tf: 1.17, wide: .55 },
  { name: 'Hard', mid: .11, from: .42, to: .3, pf: .048, keep: .72, sp: 5.9, d: .17, err: .018, tf: 1.03, wide: .7 }];
// A low, floating toss. The ball stays within reach from 'from' to 'to', so it can be hit at once or after a pause. 'hit' is the top, and the best moment.
const TOSS = { g: 5, v: 3.75, hit: .75, from: .28, to: 1.32, mid: .15, pf: .1 };
// How far out the side targets are: with timing alone, and when the direction of the swing can move the ball by up to PUSH more. There the swing has the bigger say.
// SENSE: how much of the middle is left at each timing sensitivity. The more sensitive, the nearer to the right moment a swing must be to go to the middle.
// What earlier versions used, and how to go back: docs/aiming.md
const EDGE = .84, SIDE = .4, PUSH = .76, SENSE = [1, .65, .42];
// How easily the phone notices a movement: a toss can be a gentle lift, a stroke is a real swing.
const FEEL = { serve: { on: 250, snap: 1.7, roll: true }, toss: { on: 320, snap: 2.4, roll: true }, rally: { on: 380, snap: 3.4, roll: false } };

root.TENNIS = { FEEL, SENSE, LEVELS, W1, W2, L, SV, OF, OB };
// o: { teams: [[{ human, left, level }], [...]], level, games, first, aim: 'time' or 'swing', sense: 0-2, random, on(type, data) }
root.tennisMatch = function (o) {
  const R = o.random || Math.random, level = o.level || 0, LV = LEVELS[level], dbl = max(o.teams[0].length, o.teams[1].length) > 1, HW = dbl ? W2 : W1, WIDE = dbl ? 4.55 : 3.35, need = o.games || 1, on = o.on || (() => {});
  const actors = [], teams = o.teams.map((t, i) => t.map((p, slot) => { const a = { i: actors.length, team: i, side: i ? -1 : 1, slot, human: !!p.human, left: !!p.left, lv: LEVELS[p.level ?? level], x: 0, z: 0, tx: 0, tz: 0, home: 0, from: 0, kind: 'F', sw: null, pend: null, perfect: 0, hits: 0 }; actors.push(a); return a; }));
  const M = { actors, teams, dbl, HW, T: 0, state: 'idle', shot: null, pts: [0, 0], games: [0, 0], rally: 0, best: 0, server: null, ball: { x: 0, y: 1, z: 0 }, last: null, winner: null };
  let gameNo = o.first || 0, until = 0, tossAt = 0;
  const foes = a => teams[1 - a.team], hold = a => ({ x: a.x - a.side * .3 * (a.left ? -1 : 1), y: 1.32, z: a.z - a.side * .5 });

  const at = t => { let s = M.shot.segs[0]; for (const q of M.shot.segs) if (q.t <= t) s = q; const u = t - s.t; return { x: s.p.x + s.v.x * u, y: s.p.y + s.v.y * u - .5 * s.g * u * u, z: s.p.z + s.v.z * u }; };
  M.at = at;
  // Early sends a right-hander's forehand to the left, late to the right. A backhand is the other way round, and so is a left-hander.
  // A long rally heats up: with every shot there is less room for a very early or very late swing. Having to run for the ball does the same, so good placing pays.
  // The targets themselves stay as wide as they were, so aiming never gets harder.
  const HEAT = .038, across = (a, kind) => (kind === 'B') !== a.left ? -1 : 1;
  function zone(a) {
    const k = SENSE[M.sense]; if (M.state === 'toss') { const mid = TOSS.mid * k; return { mid, from: TOSS.hit - TOSS.from, to: TOSS.to - TOSS.hit, pf: TOSS.pf, best: [-mid - .14, 0, mid + .14] }; }
    const h = max(.4, 1 - max(0, M.rally - 4) * HEAT), run = 1 - .18 * (M.shot && M.shot.to === a && M.shot.run || 0), mid = min(LV.mid * k, LV.to * h), to = max(mid + .075, (LV.to * h - LV.mid + LV.mid * k) * run); // a smaller middle does not make the late target any longer, and a long rally always leaves some of it
    return { mid, from: max(mid + .06, LV.from * h), to, pf: LV.pf * max(.6, h), best: [-mid - .12, 0, min(mid + .1, (mid + to) / 2)] };
  }
  // -1 early, 0 on time, 1 late: which target a swing goes for, in the order they come up.
  const lane = (z, e) => e < -z.mid ? -1 : e > z.mid ? 1 : 0, aimOf = (a, n, dir = 0, kind = a.kind) => clamp(n * across(a, kind) * (M.steer ? SIDE : EDGE) + (M.steer ? dir * PUSH : 0), -.97, .97);
  Object.assign(M, { zone, lane, aimOf, steer: o.aim === 'swing', sense: o.sense ?? 1 });
  // Where a ball aimed this way lands, for the arrow on the court.
  M.spot = (a, aim) => { if (M.state === 'toss') { const sg = -sign(a.x); return { x: sg * lerp(.7, 3.5, clamp(.5 + aim * a.side * sg * .5, 0, 1)), z: -a.side * 5.4 }; } return { x: aim * a.side * WIDE, z: -a.side * 9.3 }; };

  // Where to stand so that the strings meet a ball at p.
  const place = (a, p) => { const h = a.left ? -1 : 1, f = a.kind === 'F'; a.tx = p.x - a.side * h * (f ? OF : -OB); a.tz = p.z + a.side * (f ? .34 : .63); };
  function fire(by, p0, bx, bz, tf, { serve, net } = {}) {
    const segs = [], T = M.T, to = 1 - by.team;
    if (net) {
      const k = .5 * abs(p0.z) / 12 + .1, q = { x: lerp(p0.x, bx, .5), y: .55, z: by.side * .12 }, v = { x: (q.x - p0.x) / k, y: (q.y - p0.y + 4.5 * k * k) / k, z: (q.z - p0.z) / k };
      segs.push({ t: T, p: p0, v, g: 9 }, { t: T + k, p: q, v: { x: 0, y: 0, z: by.side * .7 }, g: 9 }, { t: T + k + .33, p: { x: q.x, y: .1, z: by.side * .35 }, v: { x: 0, y: 1.2, z: by.side * .5 }, g: 9 }, { t: T + k + .6, p: { x: q.x, y: .1, z: by.side * .5 }, v: { x: 0, y: 0, z: 0 }, g: 0 });
      M.shot = { by, team: to, to: null, segs, tb: T + k, tc: 1e9, net: true, inn: false }; return;
    }
    const tn = tf * abs(p0.z) / (abs(p0.z) + abs(bz)), g = max(11, (1.28 - lerp(p0.y, .1, tn / tf)) * 2 / (tn * (tf - tn)));
    const v = { x: (bx - p0.x) / tf, y: (.1 - p0.y + .5 * g * tf * tf) / tf, z: (bz - p0.z) / tf }, tb = T + tf, keep = teams[to].some(q => q.human) ? LV.keep : .74; segs.push({ t: T, p: p0, v, g });
    let q = { t: tb, p: { x: bx, y: .1, z: bz }, v: { x: v.x * keep, y: clamp((g * tf - v.y) * (serve ? .66 : .7), 2.9, 6), z: v.z * keep }, g: 11 }; segs.push(q);
    for (let i = 0; i < 3; i++) { const d = 2 * q.v.y / q.g; q = { t: q.t + d, p: { x: q.p.x + q.v.x * d, y: .1, z: q.p.z + q.v.z * d }, v: { x: q.v.x * .7, y: q.v.y * .6, z: q.v.z * .7 }, g: 11 }; segs.push(q); }
    const inn = serve ? abs(bz) <= SV + .05 && abs(bx) <= W1 + .05 && bx * p0.x <= .02 : abs(bx) <= HW + .06 && abs(bz) <= L + .06;
    const s = M.shot = { by, team: to, to: null, segs, tb, tc: tb + clamp((12.3 - abs(bz)) / abs(segs[1].v.z), .27, (segs[2].t - tb) * .82), inn, t2: segs[2].t, serve, tf };
    s.C = at(s.tc);
    if (inn) {
      const side = teams[to]; let a = side[0];
      if (side.length > 1) { const own = side.find(q => sign(q.home) === sign(s.C.x)) || a; a = abs(s.C.x) < .7 && !serve ? side.find(q => q !== M.last[to]) || own : own; if (serve) a = side.find(q => q.receives) || own; }
      s.to = a; const h = a.left ? -1 : 1, xf = s.C.x - a.side * h * OF, xb = s.C.x + a.side * h * OB, f = abs(xf - a.x) <= abs(xb - a.x) + .9;
      a.kind = f ? 'F' : 'B'; place(a, s.C); s.run = serve ? 0 : clamp((abs(a.tx - a.x) - 1.5) / 3.5, 0, 1); a.from = T + (a.human ? .05 : a.lv.d);
    }
    by.tx = dbl ? by.home : clamp(-bx * .12, -1, 1); by.tz = by.side * 12.7; by.from = T + .3;
  }
  const swing = (a, th, kind, whiff) => { a.sw = { t0: M.T, th, kind, whiff }; };
  // k: { n and dir, or wx, pw 0-1, q: 0 weak, 1 good, 2 perfect, net, out }. n: which target, dir: which way the arm went, -1 left to 1 right.
  function strike(a, k) {
    const p = { ...M.ball }, s = a.side, aim = k.n == null ? null : aimOf(a, k.n, k.dir, M.state === 'toss' ? 'S' : a.kind), quick = max(.76, 1 - M.rally * .018), serve = M.state === 'toss'; let bx, bz, tf;
    if (serve) { const sg = -sign(a.x), wx = k.wx ?? aim * s; bx = sg * lerp(.7, 3.5, clamp(.5 + wx * sg * .5, 0, 1)); bz = -s * (k.q === 2 ? 6 : 5.2); tf = lerp(1.05, .7, k.pw * (.55 + k.q * .225)); M.state = 'rally'; M.rally = 0; }
    else { bx = (k.wx ?? aim * s) * WIDE + (R() - .5) * (k.q ? .24 : .9); bz = -s * (lerp(7.6, 10.7, k.pw) + (R() - .5) * .3); tf = (k.tf ?? lerp(1.42, .98, k.pw * (k.q ? 1 : .5))) * (k.q === 2 ? .92 : 1) * quick; if (k.out) bx = sign(bx || 1) * (HW + .5 + R()); }
    M.rally++; M.best = max(M.best, M.rally); a.hits++; if (k.q === 2) a.perfect++; M.last[a.team] = a; a.pend = null;
    fire(a, p, bx, bz, tf, { serve, net: k.net }); Object.assign(M.shot, { hot: k.q === 2, k, bz }); on('hit', { a, p, q: k.q, pw: k.pw, aim, serve });
  }
  function award(team, why) {
    if (M.state === 'over' || M.state === 'end') return; M.state = 'over'; M.shot.done = true; M.winner = team; until = M.T + 2.3;
    const p = ++M.pts[team]; let game = false; if (p >= 4 && p - M.pts[1 - team] >= 2) { game = true; M.games[team]++; }
    on('point', { team, why, by: M.shot.by, game, rally: M.rally, soon: !!M.shot.soon }); if (game) { if (M.games[team] >= need) { M.state = 'end'; on('match', { team }); } else { until += .9; on('game', { team }); } M.newGame = true; }
  }
  function setServe() {
    if (M.newGame) { M.pts = [0, 0]; gameNo++; M.newGame = false; }
    const t = gameNo % 2, side = teams[t], s = side[(gameNo >> 1) % side.length], k = (M.pts[0] + M.pts[1]) % 2 ? -1 : 1, g = s.side, r = teams[1 - t]; M.server = s; M.last = [null, null]; M.last[t] = s;
    for (const a of actors) { a.sw = a.pend = null; a.skip = false; a.from = M.T; a.receives = false; }
    s.x = s.tx = s.home = g * k * (dbl ? 2.2 : 1.3); s.z = s.tz = g * 12.15; const mate = side.find(a => a !== s); if (mate) { mate.home = mate.tx = -g * k * 2.7; mate.tz = g * 11.4; }
    const get = r.length > 1 ? r[k === 1 ? 0 : 1] : r[0]; get.receives = true; get.home = get.tx = -g * k * (dbl ? 2.9 : 2.3); get.tz = -g * 12.7; const other = r.find(a => a !== get); if (other) { other.home = other.tx = g * k * 2.7; other.tz = -g * 12; }
    if (!dbl) { s.home = get.home = 0; } M.state = 'serve'; M.shot = null; tossAt = M.T + (s.human ? 1e9 : 1.5); on('serve', { a: s });
  }
  function toss() { const a = M.server; M.state = 'toss'; M.shot = { by: null, team: a.team, to: a, segs: [{ t: M.T, p: hold(a), v: { x: a.side * .95 * (a.left ? -1 : 1), y: TOSS.v, z: 0 }, g: TOSS.g }], tb: 1e9, tc: M.T + TOSS.hit, inn: true }; M.shot.C = at(M.shot.tc); on('toss', { a }); }
  // A person swings. t: when they meant to hit, in match time. That can be a moment ahead, because a swing is noticed as it starts.
  // Forgiving on purpose. Until the strings meet the ball, a new swing replaces the one before, so a movement mistaken for a swing costs nothing.
  // side: 'forehand', 'backhand' or 'overhead', if known.
  M.swing = function (a, t, pw = .6, side) {
    const T = M.T, s = M.shot;
    if (M.state === 'serve') { if (a === M.server && T - a.from > .5) toss(); return 'toss'; }
    const z = zone(a), go = (e, th, kind, weak) => { const n = lane(z, e), q = abs(e - z.best[n + 1]) < (n ? z.pf : min(z.pf, z.mid * .8)) ? 2 : weak ? 0 : 1; const odd = kind !== 'S' && side && !fits(a, side), hold = odd ? max(th, min(s.tc + .22, s.t2 - .04)) : th; if (kind !== 'S') place(a, at(hold)); swing(a, hold, kind); a.pend = { th: hold, sure: th, side, k: { n, pw, q } }; on('judge', { a, e }); return q; };
    if (M.state === 'toss') { // any swing after the toss serves, as soon as the ball has left the hand
      if (a !== M.server) return null; const t0 = s.segs[0].t; if (T - t0 < .2 || homing(a, pw)) return null;
      const th = clamp(t, max(T + .05, t0 + TOSS.from), max(T + .05, t0 + TOSS.to)); return go(th - s.tc, th, 'S');
    }
    if (!s || s.to !== a || M.state !== 'rally') { if (!a.sw || T > a.sw.th + .3) swing(a, T + .15, 'F', true); return null; }
    const e = t - s.tc; if (homing(a, pw, side)) return null;
    if (e < -z.from) { if (!a.pend) { swing(a, T + .15, a.kind, true); s.soon = true; } return 'early'; } // too soon to reach the ball. Nothing is lost: swing again
    if (e > z.to) { if (!a.pend) { swing(a, T + .15, a.kind, true); on('judge', { a, e, miss: true }); } return 'miss'; }
    // An early swing meets the ball a little in front, so the screen answers the arm sooner.
    const th = max(T + (M.steer ? .1 : .05), s.tc + clamp(e + z.mid, -EARLY, 0) + clamp(e, 0, .05)); return go(e, th, a.kind, e > z.to * .85);
  };
  // A swing that goes the wrong way round for this ball may only be the hand moving across. It is held back for as long as the ball allows, so that the real one can take over.
  // The arm coming home after a full swing is not a new swing: it is weaker, or goes the other way.
  const EARLY = .1, fits = (a, side) => side !== (a.kind === 'B' ? 'forehand' : 'backhand');
  const homing = (a, pw, side) => { const p = a.pend; return a.skip = !!p && p.k.pw >= .45 && (pw < p.k.pw * .55 || side && p.side && fits(a, p.side) && !fits(a, side) && pw < p.k.pw * 1.1); };
  // The swing's real speed, and which way it went, known a moment after it starts. If the ball has only just left the strings, it still bends a little.
  M.power = (a, pw, side, dir) => {
    const s = M.shot; if (a.skip) return; // that was the arm coming home
    if (a.pend) { a.pend.k.pw = pw; if (dir != null) a.pend.k.dir = dir; if (side) { a.pend.side = side; if (fits(a, side) && a.pend.th > a.pend.sure) { a.pend.th = a.sw.th = max(M.T + .03, a.pend.sure); place(a, at(a.pend.th)); } } }
    else if (M.steer && dir && s && s.by === a && s.k && !s.serve && !s.bent && M.state === 'rally' && s.inn && M.T - s.segs[0].t < .25) {
      const { hot, k, bz, tb, to } = s, from = to && to.from, bx = aimOf(a, k.n, dir) * a.side * WIDE; fire(a, at(M.T), bx, bz, tb - M.T); Object.assign(M.shot, { hot, k, bz, bent: true }); if (M.shot.to === to && to) to.from = from;
    }
  };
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
        if (M.state === 'rally' && M.shot === s && s.to) { if (!s.to.human) robot(s.to); else if (T > s.tc && !s.to.pend && s.inn) place(s.to, at(min(T + .1, s.t2 - .05))); // backing up for a late one
          if (M.shot === s && !s.to.pend && T > s.tc + zone(s.to).to + .06 && T > min(s.t2, s.tc + .5)) award(s.by.team, s.serve ? 'ace' : 'winner'); }
      }
    }
    if (M.state === 'over' && T > until) setServe();
  };
  // The next serve comes in this many seconds, at the latest.
  M.soon = s => { if (M.state === 'over') until = min(until, M.T + s); };
  M.takeOver = (a, human) => { a.human = human; if (M.state === 'serve' && M.server === a) tossAt = M.T + (human ? 1e9 : 1.5); };
  M.score = () => M.pts.map((p, i) => { const q = M.pts[1 - i]; return p >= 3 && q >= 3 ? p > q ? 'Ad' : p < q ? '–' : '40' : ['0', '15', '30', '40'][min(p, 3)]; });
  for (const a of actors) { a.z = a.tz = a.side * 12.6; a.x = dbl ? (a.slot ? -2.7 : 2.7) * a.side : 0; } setServe(); return M;
};
// Which way an arm went compared with the same person's usual swing: -1 left to 1 right. Usual is their first few strokes on that side, and it
// moves only slowly after that. So nobody has to point at the TV first, and swinging one way all evening does not make it the new usual.
// Until four strokes are known it goes by those there are. u: what is known so far, starting as {}. way: degrees to the left, from the phone.
root.swingLean = function (u, way) {
  if (way == null) return undefined; const from = d => ((d + 540) % 360 + 360) % 360 - 180;
  const l = u.first ||= []; if (l.length < 4) { l.push(way); const d = l.map(w => from(w - l[0])).sort((a, b) => a - b), n = d.length; u.at = l[0] + (d[(n - 1) >> 1] + d[n >> 1]) / 2; }
  const off = from(way - u.at); if (l.length > 3) u.at += off * (abs(off) < 12 ? .1 : .015); return -sign(off) * clamp((abs(off) - 3) / 15, 0, 1);
};
})(globalThis);
