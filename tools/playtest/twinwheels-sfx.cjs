// Twin Wheels sound check (casino, 2026-12-25), about a minute: a bet logs one 'spin' when the wheels start, then one
// 'stop' per wheel as it lands (red, then blue), and no 'click' during the reveal. With reduced motion the wheels stop
// at once and the landings play the old 'click' instead of spin and stop.
// The log is window.__sfxLog, which js/audio.js fills for a test (sfx() calls are recorded with their names).
// Usage: node tools/playtest/twinwheels-sfx.cjs     (needs Playwright with Chromium; runs from any directory)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  // deal, then log the sfx names from the bet press until the round is done
  async function betLog(page, bet) {
    await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
    await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
    await page.goto(base + '#/twinwheels', { waitUntil: 'load' });
    await page.waitForSelector('.twn-board');
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.twn-bet').disabled, null, { timeout: 8000 });
    await page.evaluate(() => { window.__sfxLog = []; });
    await page.locator(`.twn-bet[data-bet="${bet}"]`).click();
    await page.waitForFunction(() => document.querySelector('.twn-board.done'), null, { timeout: 15000 });
    return page.evaluate(() => window.__sfxLog || []);
  }
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    const log = await betLog(page, 2);
    const names = log.map((e) => e.name);
    const spins = names.filter((n) => n === 'spin').length;
    const stops = names.filter((n) => n === 'stop').length;
    const clicks = names.filter((n) => n === 'click').length;
    check(spins === 1 && stops === 2 && clicks === 0 && names[0] === 'spin', `a bet logs one spin at the start and one stop per wheel, no click (all: ${names.join(',')})`);
    // the spin (0.4 s) must end before the first wheel lands: no two effects at once
    const spinAt = log[0].t, firstStop = log.find((e) => e.name === 'stop').t;
    check(firstStop - spinAt >= 400, `the spin ends before the first wheel lands (${Math.round(firstStop - spinAt)} ms apart)`);
    const rc = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    const quiet = (await betLog(rp, 2)).map((e) => e.name);
    check(!quiet.includes('spin') && !quiet.includes('stop') && quiet.filter((n) => n === 'click').length === 2, `with reduced motion the landings play click and no spin or stop (all: ${quiet.join(',')})`);
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
