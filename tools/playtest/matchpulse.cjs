// Checks that the memory match pulse clears itself: after a matched pair, the two cards carry fx-win for about 900 ms and no card
// still has it 1.5 seconds later. Flips a pair by reading the card faces. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/matchpulse.cjs   (about 10 seconds)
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
    await page.goto(base + '#/memory', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await page.locator('#main button', { hasText: 'Start' }).first().click({ timeout: 800 }).catch(() => {});
    await page.waitForTimeout(700);
    const faces = await page.$$eval('#main button.gp-card', (els) => els.map((b) => b.querySelector('img')?.getAttribute('src') || ''));
    let pair = null;
    for (let i = 0; i < faces.length && !pair; i++) for (let j = i + 1; j < faces.length && !pair; j++) if (faces[i] && faces[i] === faces[j]) pair = [i, j];
    if (!pair) throw new Error('no pair found on the board');
    for (const k of pair) { await page.locator('#main button.gp-card').nth(k).click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(150); }
    await page.waitForTimeout(300);
    report.glowingAt300ms = await page.evaluate(() => document.querySelectorAll('#main button.gp-card.fx-win').length);
    await page.waitForTimeout(1500);
    report.glowingAfter1500ms = await page.evaluate(() => document.querySelectorAll('#main button.gp-card.fx-win').length);
    report.ok = report.glowingAt300ms === 2 && report.glowingAfter1500ms === 0 && report.errors.length === 0;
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
