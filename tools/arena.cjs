// Takes pictures of the duel arena, as a TV and a phone would show it. node tools/arena.cjs out-folder [time,time]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), pub = path.join(__dirname, '../public'), out = process.argv[2], only = (process.argv[3] || 'day,sunset,night').split(','), TYPES = { '.js': 'text/javascript', '.html': 'text/html' }; fs.mkdirSync(out, { recursive: true });
http.createServer((q, r) => { let f = pub + q.url.split('?')[0]; if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.setHeader('content-type', TYPES[path.extname(f)] || 'text/plain'); r.statusCode = e ? 404 : 200; r.end(d); }); }).listen(8143);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  for (const [n, w, h] of [['tv', 1600, 900], ['phone', 402, 800]]) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: n === 'phone' ? 2 : 1 }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|404/.test(m.text()) && errs.push(m.text().slice(0, 300))); await p.route(/fonts\.g/, r => r.abort()); await p.goto('http://127.0.0.1:8143/sword/?still'); await p.waitForFunction(() => window.TEST);
    for (const t of only) for (const k of ['guard', 'slash']) { await p.evaluate(([t, k]) => { ARENA.go(t); for (let i = 0; i < 90; i++) ARENA.step(3 + i * .05, .05); TEST.pose(k); }, [t, k]); await p.screenshot({ path: path.join(out, `${t}-${n}-${k}.jpg`), type: 'jpeg', quality: 88 }); } await p.close(); }
  console.log('errors', errs); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
