// Joining, swiping without a motion sensor, reloading a phone, reloading the PC, and four phones at once.
const path = require('path'), os = require('os'), assert = require('assert'), { spawn } = require('child_process'), { chromium } = require('playwright');
const PORT = 8799, at = 'http://127.0.0.1:' + PORT, wait = ms => new Promise(r => setTimeout(r, ms));
const dev = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', path.join(os.tmpdir(), 'sport-island-join')], { cwd: path.join(__dirname, '..'), detached: true, stdio: 'ignore' }), stop = () => { try { process.kill(-dev.pid); } catch { /* gone */ } }; process.on('exit', stop);
(async () => {
  for (let i = 0; ; i++) { try { if ((await fetch(at + '/swing/')).ok) break; } catch { /* not up yet */ } if (i > 160) throw Error('did not start'); await wait(250); }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const own = async o => { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/fonts\.g/, r => r.abort()); return p; };
  const pc = await own({ viewport: { width: 1280, height: 720 } }); await pc.addInitScript(() => { const raf = requestAnimationFrame; window.requestAnimationFrame = f => setTimeout(() => raf(f), 400); }); await pc.goto(at + '/swing/?quick'); await wait(600);
  const code = await pc.evaluate(() => TESTS.code), ph = [], who = () => pc.evaluate(() => TESTS.seats.map(f => f && f.here ? f.n + (f.dc && f.dc.readyState === 'open' ? 'd' : '') : '-').join(' '));
  for (let i = 0; i < 4; i++) { const p = await own({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true }); await p.goto(at + '/swing/phone#' + code); await p.click('#start'); ph.push(p); await wait(500); }
  await wait(2500); assert.equal(await who(), '1d 2d 3d 4d'); console.log('ok  four phones join, all with a direct link');
  const p = ph[1]; await p.mouse.move(200, 600); await p.mouse.down(); await p.mouse.move(150, 560, { steps: 3 }); await p.mouse.up(); await wait(900); assert.equal(await pc.evaluate(() => TESTS.seats[1].tries), 1); console.log('ok  a swipe counts once');
  await pc.screenshot({ path: path.join(__dirname, 'out', '4-phones.png') });
  await p.reload(); await wait(700); await p.click('#start'); await wait(3000); assert.equal(await who(), '1d 2d 3d 4d'); console.log('ok  a phone that reloads keeps its place');
  await pc.reload(); await wait(4500); assert.equal(await pc.evaluate(() => TESTS.code), code); assert.equal((await who()).replace(/\D/g, '').length, 4); console.log('ok  the PC can reload and the phones come back', await who());
  const five = await own({ viewport: { width: 390, height: 760 } }); await five.goto(at + '/swing/phone'); await five.click('#start'); assert.match(await five.textContent('#msg'), /Scan the code/); console.log('ok  opening the phone page without a code explains what to do');
  assert.deepEqual(errs, []); console.log('all passed'); await b.close(); stop(); process.exit(0);
})().catch(e => { console.error(e); stop(); process.exit(1); });
