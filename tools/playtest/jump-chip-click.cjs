// Checks the press sound on the lobby's Jump back in chips and its Jump to the games button: each press of a recently played chip
// or of Jump to the games plays exactly one 'click'; hovering plays none. Each press runs on a fresh page state for its own count.
// The chips show only once the player has played a game, so the check seeds two recent games first. Serves the repo on a free port
// for the run only. Nothing is paid. Runs at 390 by 844: the Jump to the games button shows on a phone only.
// Usage: node tools/playtest/jump-chip-click.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const clicks = (page) => page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'click').length);

// seeds the recently played list (the lobby reads it from localStorage) and reloads the lobby, so the chips render
async function seedRecent(page) {
  await page.evaluate(() => { localStorage.setItem('freeplay.recent', JSON.stringify(['slots', 'dice'])); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.jump-chip', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1000);
}

// one press: hover first (no sound), then the press (one click); returns the clicks heard for each step
async function press(browser, base, report, label, selector, nth) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); // the Jump to the games button shows on a phone only
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(() => { window.__sfxLog = []; });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await seedRecent(page);
  const target = page.locator(selector).nth(nth);
  const found = await target.count();
  const out = { found };
  if (found) {
    await page.evaluate(() => { window.__sfxLog = []; });
    await target.hover();
    await page.waitForTimeout(150);
    out.onHover = await clicks(page);
    await target.click({ force: true });
    await page.waitForTimeout(250);
    out.onPress = await clicks(page);
  }
  report[label] = out;
  await page.close();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    await press(browser, base, report, 'jumpChipFirst', '.jump-chip', 0);
    await press(browser, base, report, 'jumpChipSecond', '.jump-chip', 1);
    await press(browser, base, report, 'jumpFloor', '.jump-floor', 0);
    const one = (k) => report[k] && report[k].found === 1 && report[k].onHover === 0 && report[k].onPress === 1;
    report.ok = report.errors.length === 0 && ['jumpChipFirst', 'jumpChipSecond', 'jumpFloor'].every(one);
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, report }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
