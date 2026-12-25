// Dice roll sound check (casino, 2026-12-25), about a minute: a roll on four dice games (Dice Duel, Big Die, Two Dice,
// Chuckaluck) logs one 'dice' effect (the dice cup) and no 'tick'. With reduced motion there is no effect at all.
// The log is window.__sfxLog, which js/audio.js fills for a test (sfx() calls are recorded with their names).
// Usage: node tools/playtest/dice-roll-sfx.cjs     (needs Playwright with Chromium; runs from any directory)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const ROOT = path.resolve(__dirname, '..', '..');
const ROUTES = ['diceduel', 'bigdie', 'twodice', 'chuckaluck'];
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
  // the names of the sfx calls made by one roll: start the log, press Roll, wait for the round to settle
  async function rollLog(page, route) {
    await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
    await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForSelector('button.btn-primary.big');
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.__sfxLog = []; });
    await page.getByRole('button', { name: 'Roll', exact: true }).click();
    await page.waitForFunction(() => !!document.querySelector('button.btn-primary.big') && !document.querySelector('button.btn-primary.big').disabled, null, { timeout: 15000 });
    await page.waitForTimeout(200);
    return page.evaluate(() => (window.__sfxLog || []).map((e) => e.name));
  }
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    for (const route of ROUTES) {
      const names = await rollLog(page, route);
      const dice = names.filter((n) => n === 'dice').length;
      const ticks = names.filter((n) => n === 'tick').length;
      check(dice === 1 && ticks === 0, `${route}: one roll logs one 'dice' effect and no 'tick' (dice ${dice}, tick ${ticks}, all: ${names.join(',')})`);
    }
    const rc = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    for (const route of ROUTES) {
      const names = await rollLog(rp, route);
      check(!names.includes('dice') && !names.includes('tick'), `${route}: with reduced motion a roll plays no dice or tick effect (all: ${names.join(',')})`);
    }
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
