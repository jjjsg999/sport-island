// watch.js: a computer player goes round the three holes, and the camera follows. ?hole=1 to 3, ?who=, ?seed=, ?left, ?skill=, ?replays=best, every or off
'use strict';
const T = THREE, $ = s => document.querySelector(s), { sin, cos, PI, abs, min, max, hypot, exp, atan2, round } = Math, D = PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { lerp, clamp, smooth } = LANDMATHS, args = new URLSearchParams(location.search);
const canvas = $('#stage'), gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.CustomToneMapping; gl.toneMappingExposure = 1.06; const cam = new T.PerspectiveCamera(40, 1, .12, 5200);
const size = () => { const w = innerWidth, h = innerHeight; gl.setPixelRatio(min(devicePixelRatio || 1, w > 1200 ? 1.5 : 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size(); if (matchMedia('(pointer: coarse)').matches || innerWidth < 900) document.body.classList.add('touch');
let sd = +(args.get('seed') || Date.now() % 1e6 | 0); const rand = () => (sd = Math.imul(sd ^ (sd >>> 15), 2246822507) + 0x9e3779b9 | 0, ((sd ^ (sd >>> 13)) >>> 0) / 4294967296);
const S = { hole: 0, stage: '', t: 0, now: 0, shots: 0, pos: [0, 0], who: 0, plan: null, shot: null, card: [], said: 0 }, list = CAST.map(c => c.id); S.who = max(0, list.indexOf(args.get('who') || 'poppy')); S.near = args.has('slow');
// Replays: the swing from close by, then the ball coming down, seen from the green.
const MODE = args.get('replays') || 'best', rep = REPLAY.show({ wipe: $('#wipe'), calm: matchMedia('(prefers-reduced-motion:reduce)').matches, on: yes => { document.body.classList.toggle('replaying', yes); if (!yes) S.re = null; } });
const G = golfStage({ gl, cam, S, map: $('#map canvas') }), { cut, tall, toHole, markMap, again, stance } = G; let c, h, man;

/* ---- the player ---- */
function dress() { const kit = KITS[S.who % 4], was = man; man = golferFor({ ...CAST[S.who], shirt: kit.shirt, shorts: kit.shorts, left: args.has('left') }); G.wear(man); if (was) G.drop(was); $('#who').style.setProperty('--kit', kit.color); }

/* ---- words on the screen ---- */
const say = (a, b, s = 2.2, high) => { const e = $('#say'); e.classList.toggle('high', !!high); e.textContent = a; if (b) e.append(Object.assign(document.createElement('small'), { textContent: b })); e.classList.add('on'); S.said = S.now + s; }, hush = () => { $('#say').classList.remove('on'); S.said = 0; }, metres = d => d < 10 ? d.toFixed(1) + ' m' : round(d) + ' m', nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'), result = n => n - h.par <= -3 ? 'Albatross' : { [-2]: 'Eagle!', [-1]: 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }[n - h.par] || `${n} shots`;
function panel(on) { $('#who').hidden = $('#map').hidden = !on; if (!on) return; const [n, a, b] = $('#who div').children; n.textContent = CAST[S.who].name; a.textContent = `Hole ${S.hole + 1}, par ${h.par}`; b.textContent = nth(S.shots + 1) + ' shot'; }

/* ---- playing ---- */
const go = (s, t = 0) => { S.stage = s; S.t = t; };
function start(i) { rep.stop(); S.last = null; S.again = S.want = false; G.use(i); c = G.c; h = G.h; S.shots = 0; S.pos = [0, 0]; S.shot = null; document.querySelectorAll('#bar [data-h]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.h === i)); hush(); panel(false); $('#club').hidden = $('#far').hidden = true; c.slope(false); c.trail(null); c.hide(); man.rest(); man.place(0, h.ground(0, 0).y, 0, 0); $('#title').textContent = h.name; $('#title').append(Object.assign(document.createElement('small'), { textContent: `Hole ${i + 1}, par ${h.par}, ${h.length} m` })); go('tour'); cut(); }
function ready() {
  const [x, z] = S.pos, m = S.plan = CADDY.think({ hole: h, x, z, wind: h.wind, rand, skill: +(args.get('skill') || .5) }), y = h.ground(x, z).y; S.spot = [x, y, z]; stance();
  if (m.putt) S.shot = GOLF.putt({ speed: m.speed, aim: m.aim, x, z, hole: h.cup, ground: h.ground, help: .012, given: .45 }); else { const o = { club: m.club, wind: h.wind, x, z, ground: h.ground, inTree: h.inTree, hole: h.cup }; m.sees = GOLF.fly({ ...o, start: m.aim, power: m.power * m.lie }); S.shot = GOLF.fly({ ...o, start: m.aim + m.start, power: m.real, bend: m.bend }); }
  panel(true); markMap(x, z, m.putt ? null : m.sees.landed); c.trail(null); const wd = $('#wind svg'), w = hypot(...h.wind); wd.style.transform = `rotate(${atan2(h.wind[0], -h.wind[1]) / D - m.aim}deg)`; $('#wind span').textContent = w.toFixed(1) + ' m/s';
  const [a, b, u] = [$('#club div b'), $('#club div:nth-child(2) b'), $('#club u')]; a.textContent = GOLF.CLUBS[m.club].name; b.textContent = metres(toHole(x, z)); u.style.setProperty('--p', m.putt ? clamp(m.speed / 6, .05, 1) : m.power); $('#club').hidden = false; $('#far').hidden = true; c.slope(!!m.putt); go('ready'); cut();
}
function struck() { S.shots++; S.stage = 'flight'; S.t = 0; S.cutAt = null; $('#club').hidden = true; c.aim(0, 0, false, cam); c.slope(false); }
function landed() {
  const r = S.shot, m = S.plan, k = r.wet ? 'water' : h.ground(r.x, r.z).kind, left = toHole(r.x, r.z); $('#far').hidden = true; if (r.given) S.shots++; const from = toHole(S.spot[0], S.spot[2]), score = REPLAY.RULES.golf({ holed: r.holed || r.given, putt: m.putt, from, left, wet: r.wet, shots: S.shots }); S.last = { spot: S.spot, m, r }; S.again = S.want || REPLAY.wants(MODE, score); S.want = false;
  if (r.holed || r.given) { say(S.shots === 1 ? 'Hole in one!' : result(S.shots), `${S.shots} ${S.shots === 1 ? 'shot' : 'shots'}, par ${h.par}`, 4.2, true); S.card.push(S.shots); man.rest(S.shots <= h.par ? 'win' : S.shots > h.par + 1 ? 'sad' : ''); go('done'); return; }
  if (r.wet) { S.shots++; S.pos = CADDY.drop(h, r, S.pos); say('In the water', 'One extra shot'); man.rest('sad'); } else { S.pos = [r.x, r.z]; if (!m.putt) say({ green: 'On the green', fairway: 'On the fairway', sand: 'In the sand', rough: 'In the rough', rock: 'On the rocks' }[k], metres(left) + ' to go', 1.9); }
  go('lie');
}

function step(dt) {
  if (S.near && (S.stage === 'swing' || S.stage === 'flight' && S.t < 1.5)) { dt *= .3; S.slow = true; } else if (S.slow) { S.slow = false; cut(); }
  if (rep.on) { S.now += dt; if (S.said && S.now > S.said) hush(); rep.frame(dt); return; }
  S.now += dt; S.t += dt; if (S.said && S.now > S.said) hush();
  if (S.stage === 'tour') { $('#title').classList.toggle('on', S.t > .5 && S.t < 5.6); if (S.t > 6.6) { $('#title').classList.remove('on'); ready(); } }
  else if (S.stage === 'ready') { if (S.t > (S.plan.putt ? 2.6 : 2.9)) { const m = S.plan; S.stage = 'swing'; S.t = 0; man.swing(m.putt ? clamp(m.speed / 6, 0, 1) : m.power * (m.club === 'wedge' ? .9 : 1), struck, m.putt); } }
  else if (S.stage === 'flight') { const r = S.shot; if (S.t > r.time + (r.holed ? .5 : .7)) landed(); else if (!S.plan.putt && S.t > .7) { const p = r.path[min(r.path.length - 1, S.t * 60) | 0]; $('#far').hidden = false; $('#far').innerHTML = `${round(hypot(p[0] - S.spot[0], p[2] - S.spot[2]))}<small> m</small>`; } }
  else if (S.stage === 'lie') { if (S.again && S.t > 1.3) { S.again = false; rep.play(again(S.last), () => { S.t = 9; }); } else if (!S.again && S.t > 2.1) ready(); }
  else if (S.stage === 'done') { if (S.again && S.t > 2.6) { S.again = false; rep.play(again(S.last), () => { S.t = 3.6; }); } else if (!S.again && S.t > 5) start((S.hole + 1) % 3); }
  G.move(dt);
}
const draw = G.draw;
let last = 0, running = true; function frame(t) { requestAnimationFrame(frame); if (!running) return; const dt = min(.05, (t - last) / 1000 || .016); last = t; step(dt); draw(); }
canvas.addEventListener('pointerup', () => rep.skip());
$('#bar').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'again') { if (rep.on) rep.skip(); else if (S.last && /ready|lie|done/.test(S.stage)) { const at = S.stage, t = S.t; S.again = false; rep.play(again(S.last), () => { if (S.stage === at) S.t = at === 'ready' ? 0 : t; }); } else S.want = true; } else if (b.dataset.h) { $('#load').classList.remove('off'); setTimeout(() => { start(+b.dataset.h); $('#load').classList.add('off'); }, 60); } else if (b.id === 'slow') { S.near = !S.near; b.setAttribute('aria-pressed', S.near); cut(); } else { S.who = (S.who + 1) % CAST.length; dress(); start(S.hole); } };
globalThis.TEST = { S, rep, again, cam, eye: G.eye, aimAt: G.aimAt, get c() { return c; }, get man() { return man; }, get h() { return h; }, start, step, draw, ready, stop() { running = false; }, skip(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); } };
setTimeout(() => { dress(); start(clamp((+args.get('hole') || 1) - 1, 0, 2)); $('#load').classList.add('off'); $('#slow').setAttribute('aria-pressed', S.near); requestAnimationFrame(frame); }, 50);
