// Starts the room on this computer and checks that a PC and two phones can talk through it.
const assert = require('assert'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const PORT = 8796, at = 'http://127.0.0.1:' + PORT, wait = ms => new Promise(r => setTimeout(r, ms)), win = process.platform === 'win32';
const dev = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', path.join(os.tmpdir(), 'sport-island-test')], { cwd: path.join(__dirname, '..'), detached: !win, shell: win, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; for (const o of [dev.stdout, dev.stderr]) o.on('data', d => log += d);
const stop = () => { try { win ? spawn('taskkill', ['/pid', String(dev.pid), '/T', '/F']) : process.kill(-dev.pid); } catch { /* gone */ } };
const join = (role, id, room = 'BCDF') => new Promise((ok, no) => { const w = new WebSocket(`${at.replace('http', 'ws')}/ws?room=${room}&id=${id}&role=${role}`), o = { got: [], closed: 0, say: m => w.send(JSON.stringify(m)), end: () => w.close() }; w.onmessage = e => o.got.push(JSON.parse(e.data)); w.onclose = e => o.closed = e.code; w.onopen = () => ok(o); w.onerror = no; });
(async () => {
  for (let i = 0; ; i++) { try { if ((await fetch(at)).ok) break; } catch { /* not up yet */ } if (i > 160) throw Error('the room did not start: ' + log.slice(-900)); await wait(250); }
  assert.match(await (await fetch(at)).text(), /Sports Island/); console.log('ok  front page');
  const early = await join('pad', 'phonephone0'); await wait(200); assert.equal(early.closed, 4004); console.log('ok  a phone is refused when no PC is there');
  const pc = await join('screen', 'screenscreen1'), a = await join('pad', 'phonephone1'), b = await join('pad', 'phonephone2'); await wait(200);
  assert.deepEqual(pc.got.map(m => m.k + m.id), ['joinphonephone1', 'joinphonephone2']); console.log('ok  the PC sees both phones join');
  const swing = { k: 'swing', t: 1234.5, power: .6, side: 'forehand', dir: 0, source: 'motion' }; a.say(swing); await wait(200);
  assert.deepEqual(pc.got.at(-1), ['phonephone1', swing]); console.log('ok  a swing reaches the PC');
  const big = { k: 'rtc', d: 'x'.repeat(5000) }; b.say(big); await wait(200); assert.equal(pc.got.at(-1)[1].d.length, 5000); console.log('ok  a direct-link set-up message fits');
  pc.say([['phonephone2', { k: 'seat', n: 2 }]]); await wait(200); assert.deepEqual(b.got.at(-1), { k: 'seat', n: 2 }); assert(!a.got.some(m => m.k === 'seat')); console.log('ok  the PC can speak to one phone');
  a.end(); await wait(300); assert.deepEqual(pc.got.at(-1), { k: 'left', id: 'phonephone1' }); console.log('ok  the PC hears a phone leave');
  console.log('all passed'); stop(); process.exit(0);
})().catch(e => { console.error(e); stop(); process.exit(1); });
