// Plays real rolls through the pin sounds, saves them as files, and measures them. node tools/crash.cjs out-folder
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { pathToFileURL } = require('url'), pub = path.join(__dirname, '../public'), out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); require('../public/bowl/pins.js');
http.createServer((q, r) => { if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<script src="/bowl/sound.js"></script>'); return; } fs.readFile(pub + q.url, (e, d) => { r.setHeader('content-type', 'text/javascript'); r.end(d); }); }).listen(8144);
(async () => {
  await BOWL.load((await import(pathToFileURL(pub + '/vendor/rapier.mjs').href)).default); const slim = r => ({ hits: r.hits, ball: r.ball.map(b => [0, b[1]]), speed: r.speed, at: r.at, down: r.down.length });
  let strike, few; for (let i = 0; i < 80 && !(strike && few); i++) { const a = BOWL.roll({ x: .05 + i * .001, speed: 8, angle: 0, spin: 0 }); if (!strike && a.down.length === 10) strike = a; const b = BOWL.roll({ x: .2 + i * .004, speed: 7, angle: 0, spin: 0 }); if (!few && b.down.length > 2 && b.down.length < 7) few = b; } const last = BOWL.roll({ x: 0, speed: 7, angle: 0, spin: 0 }, [{ i: 0, x: 0, z: -BOWL.HEAD }]);
  const count = r => r.hits.reduce((s, h) => (s[h[2]] = (s[h[2]] || 0) + 1, s), {}); console.log('strike', count(strike), 'few', few.down.length, count(few), 'one', count(last));
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://127.0.0.1:8144/');
  for (const id of await p.evaluate(() => Object.keys(LANESOUND.STYLES))) for (const [n, r] of [['strike', strike], ['few', few], ['one', last]]) {
    const raw = await p.evaluate(async ([id, r]) => { const ac = new OfflineAudioContext(2, 48000 * 4, 48000), s = LANESOUND.make(ac, id); s.crash(r, .2); const o = await ac.startRendering(), L = o.getChannelData(0), R = o.getChannelData(1), f = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { f[i * 2] = L[i]; f[i * 2 + 1] = R[i]; } let t = ''; const u = new Uint8Array(f.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }, [id, slim(r)]);
    fs.writeFileSync('/tmp/raw.f32', Buffer.from(raw, 'base64')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '/tmp/raw.f32', path.join(out, `${id}-${n}.wav`)]);
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
