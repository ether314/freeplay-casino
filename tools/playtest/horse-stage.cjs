// Horse Race and Horse Race Boost stage: after a race, exactly one lane carries the gold rosette and it sits on the winning lane;
// every lane keeps the base finish strip (bg-track webp) and paints no second finish post; six lanes; no horse runs past its lane's right edge.
// Opens both routes at 390 and 1280 px and exits 1 on any failure. Usage: node tools/playtest/horse-stage.cjs (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const failures = [];
  try {
    for (const id of ['horses', 'horsesboost']) {
      for (const width of [390, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        const tag = `${id}@${width}`;
        try {
          await page.goto(base + '#/' + id, { waitUntil: 'load' });
          await page.waitForTimeout(800);
          const lanes = await page.locator('.hr-track .hr-lane').count();
          if (lanes !== 6) failures.push(`${tag}: ${lanes} lanes, want 6`);
          await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
          await page.locator('.hr-pick').nth(0).click({ timeout: 1500 }).catch(() => {});
          await page.locator('button', { hasText: /^\s*Race\s*$/ }).first().click({ timeout: 1500 });
          await page.waitForTimeout(3800);
          const winners = await page.locator('.hr-lane.winner').count();
          const rosettes = await page.locator('.hr-rosette').count();
          const onWinner = await page.locator('.hr-lane.winner .hr-rosette').count();
          if (winners !== 1) failures.push(`${tag}: ${winners} winning lanes, want 1`);
          if (rosettes !== 1 || onWinner !== 1) failures.push(`${tag}: ${rosettes} rosettes, ${onWinner} on the winning lane, want 1 and 1`);
          const strip = await page.evaluate(() => {
            const lane = document.querySelector('.hr-track .hr-lane');
            const cs = getComputedStyle(lane, '::after');
            return { bg: getComputedStyle(lane).backgroundImage, after: cs.content };
          });
          if (!strip.bg.includes('bg-track-')) failures.push(`${tag}: base finish strip (bg-track webp) missing from the lane`);
          if (strip.after !== 'none' && strip.after !== 'normal') failures.push(`${tag}: a second finish post is painted over the base strip (${strip.after})`);
          const overrun = await page.evaluate(() => [...document.querySelectorAll('.hr-track .hr-lane')].filter((l) => {
            const lr = l.getBoundingClientRect();
            const hr = l.querySelector('.hr-horse')?.getBoundingClientRect();
            return hr && hr.right > lr.right + 0.5;
          }).length);
          if (overrun) failures.push(`${tag}: ${overrun} horse(s) run past the lane edge`);
        } catch (e) {
          failures.push(`${tag}: ${e.message.split('\n')[0]}`);
        } finally {
          await page.close();
        }
      }
    }
  } finally { await browser.close(); server.close(); }
  if (failures.length) { console.log('FAIL\n' + failures.join('\n')); process.exit(1); }
  console.log('PASS horses and horsesboost at 390 and 1280');
});
