// Checks the sound quiets for a dialog: with a break active on load, the lock dialog opens and the sound is ducked; closing it with
// "Back to lobby" un-ducks it. The break is seeded in the store before the page loads. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/duckdialog.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    // a break that runs ten more minutes, seeded before the page loads
    await page.addInitScript(() => { localStorage.setItem('freeplay.v1', JSON.stringify({ breakUntil: Date.now() + 600000 })); });
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForSelector('.modal-backdrop', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);
    report.duckedWithDialog = await page.evaluate(async () => (await import('/js/audio.js')).isDucked());
    // a dispatched click (a pointer click can wait in Playwright's stability check on this page)
    await page.evaluate(() => [...document.querySelectorAll('.modal-backdrop button')].find((b) => b.textContent.trim() === 'Back to lobby')?.click());
    await page.waitForTimeout(400);
    report.duckedAfterClose = await page.evaluate(async () => (await import('/js/audio.js')).isDucked());
    // a dialog open before the first press: the audio context is made under the dialog, and the sound must stay ducked
    const fresh = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    fresh.on('pageerror', (e) => report.errors.push(e.message));
    await fresh.addInitScript(() => { localStorage.setItem('freeplay.v1', JSON.stringify({ breakUntil: Date.now() + 600000 })); });
    await fresh.goto(base + '#/lobby', { waitUntil: 'load' });
    await fresh.waitForSelector('.modal-backdrop', { timeout: 10000 }).catch(() => {});
    await fresh.waitForTimeout(400);
    report.startedUnderDialog = await fresh.evaluate(async () => (await import('/js/audio.js')).started());
    await fresh.mouse.click(5, 5); // the first press (the dialog cannot be dismissed by a press outside it)
    await fresh.waitForTimeout(400);
    report.outGainUnderDialog = await fresh.evaluate(async () => (await import('/js/audio.js')).outGain());
    // the volume is 0.7 by default: 0.7 * 0.9 * 0.25 with the dialog's duck
    report.duckedOutGainUnderDialog = report.outGainUnderDialog !== null && Math.abs(report.outGainUnderDialog - 0.7 * 0.9 * 0.25) < 0.005;
    report.ok = report.duckedWithDialog === true && report.duckedAfterClose === false && report.startedUnderDialog === false
      && report.duckedOutGainUnderDialog === true && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
