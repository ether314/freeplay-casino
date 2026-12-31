// Plays Horse Race and Horse Race Boost: each round backs the next horse, sets a stake and races. 12 rounds each, reports messages and errors.
// Also measures the phone layout at 390 by 844 and at 320 wide (568 and 844 tall): the grandstand band, and where the Race button ends.
// Usage: node tools/playtest/horses.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
// The Race button must end no lower than on main at the same size (main measured at 390 by 844: 787; at 320 by 568: 702.67; at 320 by 844: 710.67).
// 390 by 844 is also held above the 844 px fold.
const PHONES = [
  { w: 390, h: 844, maxRaceBottom: 787, fold: 844 },
  { w: 320, h: 568, maxRaceBottom: 702.7, fold: null },
  { w: 320, h: 844, maxRaceBottom: 710.7, fold: null },
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  const fails = [];
  try {
    for (const id of ['horses', 'horsesboost']) {
      for (const ph of PHONES) {
        const tag = `${id} at ${ph.w} by ${ph.h} px`;
        const page = await browser.newPage({ viewport: { width: ph.w, height: ph.h } });
        await page.goto(base + '#/' + id, { waitUntil: 'load' });
        await page.waitForTimeout(800);
        // Phone: the grandstand band shows above the lanes, and the Race button ends no lower than on main.
        const phone = await page.evaluate(() => {
          const track = document.querySelector('.hr-track');
          const cs = getComputedStyle(track, '::before');
          const race = [...document.querySelectorAll('button')].find((b) => /^\s*Race\s*$/.test(b.textContent));
          return {
            shown: cs.display !== 'none' && cs.content !== 'none',
            h: parseFloat(cs.height),
            bg: cs.backgroundImage,
            raceBottom: race ? race.getBoundingClientRect().bottom : null,
            trackBottom: track.getBoundingClientRect().bottom,
            messageBottom: document.querySelector(".dice-message").getBoundingClientRect().bottom,
            picksTop: document.querySelector(".hr-picks").getBoundingClientRect().top,
            picksBottom: document.querySelector(".hr-picks").getBoundingClientRect().bottom,
            laneH: track.querySelector(".hr-lane").getBoundingClientRect().height,
            laneTop: track.querySelector(".hr-lane").getBoundingClientRect().top,
            pickH: document.querySelector(".hr-pick").getBoundingClientRect().height,
            pickRows: new Set([...document.querySelectorAll(".hr-pick")].map((b) => Math.round(b.getBoundingClientRect().top))).size,
            titleBottom: document.querySelector(".game-head").getBoundingClientRect().bottom,
            hrScreenTop: document.querySelector(".hr-screen").getBoundingClientRect().top,
          };
        });
        if (!phone.shown) fails.push(`${tag}: the grandstand band is hidden on a phone`);
        if (phone.shown && (phone.h < 32 || phone.h > 40)) fails.push(`${tag}: the phone band is ${phone.h} px tall, want 32 to 40`);
        if (phone.shown && !phone.bg.includes('race-stage-phone')) fails.push(`${tag}: the phone band is not the race-stage-phone picture`);
        if (phone.raceBottom === null || phone.raceBottom > ph.maxRaceBottom) fails.push(`${tag}: the Race button ends at ${phone.raceBottom} px, lower than the ${ph.maxRaceBottom} px it ends at on main`);
        if (ph.fold !== null && (phone.raceBottom === null || phone.raceBottom > ph.fold)) fails.push(`${tag}: the Race button ends at ${phone.raceBottom} px, below the ${ph.fold} px fold`);
        out[`${id}-phone-${ph.w}x${ph.h}`] = phone;
        await page.close();
      }
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const msgs = [];
      for (let i = 0; i < 12; i++) {
        await page.locator('button', { hasText: /^\s*Clear\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('.hr-pick').nth(i % 6).click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Race\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(3800);
        msgs.push(((await page.locator('.dice-message').first().textContent().catch(() => '')) || '').slice(0, 90));
      }
      const wins = msgs.filter((m) => /wins/.test(m) && !/Not this time/.test(m)).length; // a race won: not the loss line
      out[id] = { rounds: msgs.length, wins, tail: msgs.slice(-2), errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  if (fails.length) { console.log("FAIL\n" + fails.join("\n")); process.exit(1); }
});
