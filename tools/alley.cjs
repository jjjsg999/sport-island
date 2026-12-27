// Takes pictures of the three bowling places, as a TV and a phone would show them. node tools/alley.cjs out-folder [place,place]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), pub = path.join(__dirname, '../public'), out = process.argv[2], only = (process.argv[3] || 'roof,mongkok,seventies').split(','), FONT = process.env.FONT; fs.mkdirSync(out, { recursive: true });
const css = FONT ? [500, 800, 900].map(w => `@font-face{font-family:"M PLUS Rounded 1c";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${FONT}/m-plus-rounded-1c-latin-${w}-normal.woff2`).toString('base64')})}`).join('') : '', TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.html': 'text/html' };
http.createServer((q, r) => { let f = pub + q.url.split('?')[0]; if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.setHeader('content-type', TYPES[path.extname(f)] || 'text/plain'); r.statusCode = e ? 404 : 200; r.end(d); }); }).listen(8141);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  for (const id of only) for (const [n, w, h] of [['tv', 1600, 900], ['phone', 402, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: n === 'phone' ? 2 : 1 }); p.on('pageerror', e => errs.push(id + ': ' + e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|404/.test(m.text()) && errs.push(m.text().slice(0, 300))); await p.route(/fonts\.g/, r => r.fulfill({ contentType: 'text/css', body: css })); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto('http://127.0.0.1:8141/bowl/?still&place=' + id); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => window.TEST && TEST.ready, null, { timeout: 20000 });
    for (const s of ['aim', 'roll', 'hit']) { await p.evaluate(s => TEST.pose(s), s); await p.screenshot({ path: path.join(out, `${id}-${n}-${s}.jpg`), type: 'jpeg', quality: 87 }); } await p.close();
  }
  console.log('errors', errs); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
