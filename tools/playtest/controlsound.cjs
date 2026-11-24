// Checks two player controls. A bet amount button on a table route plays one click or chip (not two). The M key turns the sound off and
// on from the lobby, and each press shows one toast ("Sound off" / "Sound on"). Serves the repo on a free port for the run only.
// Usage: node tools/playtest/controlsound.cjs   (about 10 seconds)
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
    // 142: one sound per bet amount press on blackjack
    const table = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    table.on('pageerror', (e) => report.errors.push(e.message));
    await table.addInitScript(() => { window.__sfxLog = []; });
    await table.goto(base + '#/blackjack', { waitUntil: 'load' });
    await table.waitForTimeout(1000);
    await table.evaluate(async () => { (await import('/js/audio.js')).setSoundOn(true); });
    await table.evaluate(() => { window.__sfxLog = []; });
    // a dispatched click on the ₿5 amount: the pointer click waited in Playwright's stability check on this busy page
    await table.evaluate(() => [...document.querySelectorAll('#main button')].find((b) => b.textContent.trim() === '₿5').click());
    await table.waitForTimeout(300);
    report.soundsForOneBet = await table.evaluate(() => window.__sfxLog.filter((c) => c.name === 'click' || c.name === 'chip').length);
    await table.close();
    // 143: the M key toggles the sound, with one toast each time
    const lobby = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    lobby.on('pageerror', (e) => report.errors.push(e.message));
    await lobby.goto(base + '#/lobby', { waitUntil: 'load' });
    await lobby.waitForTimeout(900);
    await lobby.evaluate(async () => { (await import('/js/audio.js')).setSoundOn(true); });
    await lobby.waitForTimeout(300);
    const toastText = () => lobby.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent.trim()).join(' | '));
    await lobby.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    await lobby.keyboard.press('m');
    await lobby.waitForTimeout(400);
    report.afterFirstM = { soundOn: await lobby.evaluate(async () => (await import('/js/audio.js')).soundOn()), toasts: await toastText() };
    await lobby.keyboard.press('m');
    await lobby.waitForTimeout(400);
    report.afterSecondM = { soundOn: await lobby.evaluate(async () => (await import('/js/audio.js')).soundOn()), toasts: await toastText() };
    report.ok = report.soundsForOneBet === 1
      && report.afterFirstM.soundOn === false && /Sound off/.test(report.afterFirstM.toasts)
      && report.afterSecondM.soundOn === true && /Sound on/.test(report.afterSecondM.toasts)
      && report.errors.length === 0;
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
