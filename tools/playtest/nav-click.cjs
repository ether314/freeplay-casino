// Checks the press sound on the lobby and the Arcade page: each press of a banner control (previous, next, pause), a shelf control
// (back, forward, See all), the search clear button and an Arcade card plays exactly one 'click'; hovering plays none. Each press runs on a fresh page state for its own
// count. Serves the repo on a free port for the run only. Nothing is paid.
// Usage: node tools/playtest/nav-click.cjs   (about 20 seconds)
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

// one press: hover first (no sound), then the press (one click); returns the clicks heard for each step
async function press(browser, base, report, label, route, setup, selector) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(() => { window.__sfxLog = []; });
  await page.goto(base + route, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  if (setup) await setup(page);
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
  }
  report[label] = out;
  await page.close();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    await press(browser, base, report, 'bannerNext', '#/', null, '.fb-next');
    await press(browser, base, report, 'bannerPrev', '#/', null, '.fb-prev');
    await press(browser, base, report, 'bannerPause', '#/', null, '.fb-pause');
    await press(browser, base, report, 'shelfForward', '#/', null, '.shelf-fwd');
    await press(browser, base, report, 'shelfBack', '#/', null, '.shelf-back');
    await press(browser, base, report, 'shelfAll', '#/', null, '.shelf-all');
    await press(browser, base, report, 'searchClear', '#/', (page) => page.fill('input[type="search"]', 'zzqxv-no-such-game'), '.no-match-clear');
    await press(browser, base, report, 'arcadeCard', '#/arcade', null, '.arcade-card');
    const c = report;
    const one = (k) => c[k] && c[k].found === 1 && c[k].onHover === 0 && c[k].onPress === 1;
    report.ok = report.errors.length === 0 && ['bannerNext', 'bannerPrev', 'bannerPause', 'shelfForward', 'shelfBack', 'shelfAll', 'searchClear', 'arcadeCard'].every(one);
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
