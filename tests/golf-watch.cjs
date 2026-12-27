// The computer's player goes round all three holes in a real page, right-handed and left-handed, with a picture drawn every so often. node tests/golf-watch.cjs
const path = require('path'), fs = require('fs'), http = require('http'), assert = require('assert'), { chromium } = require('playwright'), pub = path.join(__dirname, '../public'), TYPES = { '.js': 'text/javascript', '.html': 'text/html' };
http.createServer((q, r) => fs.readFile(pub + q.url.split('?')[0], (e, d) => { r.setHeader('content-type', TYPES[path.extname(q.url.split('?')[0])] || 'text/plain'); r.statusCode = e ? 404 : 200; r.end(d); })).listen(8161);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  for (const [who, more, w, h] of [['poppy', '', 960, 540], ['kit', '&left&slow', 402, 740]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|404/.test(m.text()) && errs.push(m.text().slice(0, 300))); await p.route(/fonts\.g/, r => r.fulfill({ contentType: 'text/css', body: '' })); await p.goto(`http://127.0.0.1:8161/golf/watch.html?hole=1&seed=3&who=${who}${more}`); await p.waitForFunction(() => window.TEST && TEST.c, null, { timeout: 60000 });
    const out = await p.evaluate(() => { TEST.stop(); const S = TEST.S, log = [], seen = new Set(), bad = []; let hole = -1, n = 0; while (S.card.length < 3 && n < 60 * 900) { TEST.step(1 / 60); n++; if (S.hole !== hole) { hole = S.hole; log.push(`hole ${hole + 1}`); } const k = S.hole + S.stage + S.shots; if (!seen.has(k)) { seen.add(k); if (S.stage === 'ready') log.push(`${S.plan.club} ${S.plan.d.toFixed(0)} m`); TEST.draw(); } if (n % 20 === 0) { const e = TEST.eye, g = TEST.h.ground(e.x, e.z).y; if (!(e.y > g + .4)) bad.push(`${k} camera ${e.y.toFixed(1)} over ground ${g.toFixed(1)}`); } } return { log, bad: [...new Set(bad)], card: S.card, seconds: n / 60 | 0 }; });
    console.log(who, out.log.join(', '), '| shots', out.card.join(', '), '|', out.seconds, 's'); assert.equal(out.card.length, 3); assert.deepEqual(out.bad, []); await p.close();
  }
  console.log('errors', errs); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
