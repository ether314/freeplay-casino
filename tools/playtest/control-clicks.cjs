// Checks the press sound on the game-screen controls of the Turbo and Auto spins panel and the Your numbers button: each press of
// Turbo, Auto spins, Your numbers, and an option in the Auto spins setup dialog plays exactly one 'click'; hovering plays none.
// Each press runs on a fresh page for its own count. Serves the repo on a free port for the run only. Nothing is paid.
// Usage: node tools/playtest/control-clicks.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const clicks = (page) => page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'click').length);

// one press: hover first (no sound), then the press (one click); a press on the Auto spins button also opens its setup dialog, so
// the option buttons in it are checked by a press of their own (`afterOpen`). Each control gets a fresh page for its own count.
async function press(browser, base, report, label, selector, afterOpen) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(() => { window.__sfxLog = []; });
  await page.goto(base + '#/slots', { waitUntil: 'load' });
  await page.waitForSelector('.pm-turbo', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(500);
  const target = page.locator(selector).first();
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
    if (afterOpen) await afterOpen(page, out);
  }
  report[label] = out;
  await page.close();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    await press(browser, base, report, 'turbo', '.pm-turbo');
    await press(browser, base, report, 'auto', '.pm-auto', async (page, out) => {
      // the setup dialog opens after the press: one option press inside it plays one click
      // the option must be found: a dialog that never opens fails the check instead of skipping the option press
      const opt = page.locator('.pm-opt').first();
      await opt.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
      out.setupOptionFound = await page.locator('.pm-opt').count();
      if (!out.setupOptionFound) return;
      await page.evaluate(() => { window.__sfxLog = []; });
      await opt.click({ force: true });
      await page.waitForTimeout(250);
      out.setupOptionOnPress = await clicks(page);
    });
    await press(browser, base, report, 'numbers', '.numbers-btn');
    const one = (k) => report[k] && report[k].found === 1 && report[k].onHover === 0 && report[k].onPress === 1;
    report.ok = report.errors.length === 0 && ['turbo', 'auto', 'numbers'].every(one)
      && report.auto.setupOptionFound >= 1 && report.auto.setupOptionOnPress === 1;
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
