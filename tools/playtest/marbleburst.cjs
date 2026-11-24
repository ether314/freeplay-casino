// Checks the marble race's win burst (item 183). Marble Race pays no money here, so a win is a celebration only: when the marble
// you backed finishes first, the coin burst (chipBurst) flies, and a race it does not win throws none. The race runs on physics
// with a real frame clock, so it cannot be forced; instead the check runs races (backing the Blue marble each time) until it wins,
// up to 25 races, and reads the picked marble's place from the standings after each race. Blue is backed because it wins often; the
// Red and Gold marbles had not won in 29 probe races (see lane notes, item 184: the race is not fair to every colour). Every race is measured: a win must throw
// at least eight coins, and every other race must throw none. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/marbleburst.cjs   (about 1 to 4 minutes; each race takes several seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const MAX_RACES = Number(process.env.MAX_RACES || 25);
const MIN_CHIPS = 8;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { races: [], errors: [] };
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/marbles', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    for (let r = 1; r <= MAX_RACES; r++) {
      const race = await page.evaluate(async () => {
        const wait = (ms) => new Promise((res) => setTimeout(res, ms));
        const buttons = [...document.querySelectorAll('button')];
        const pick = document.querySelectorAll('.mb-pick')[3]; // Blue
        if (!pick) return { error: 'no marble picker' };
        if (pick.getAttribute('aria-pressed') !== 'true') pick.click();
        await wait(150);
        const start = buttons.find((b) => b.textContent.trim() === 'Start race');
        if (!start || start.disabled) return { error: 'start is not ready' };
        window.__maxChips = 0;
        const obs = new MutationObserver(() => {
          const n = document.querySelectorAll('.fx-chip').length;
          if (n > window.__maxChips) window.__maxChips = n;
        });
        obs.observe(document.body, { childList: true, subtree: true });
        start.click();
        // wait for the race to end: the start button is ready again and all five marbles are on the standings
        const t0 = performance.now();
        let ended = false;
        while (performance.now() - t0 < 60000) {
          await wait(250);
          const startNow = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Start race');
          const places = document.querySelectorAll('.mb-place').length;
          if (startNow && !startNow.disabled && places === 5) { ended = true; break; }
        }
        obs.disconnect();
        const mine = document.querySelector('.mb-place.mine b');
        return { place: mine ? Number(mine.textContent) : null, chips: window.__maxChips, ms: Math.round(performance.now() - t0), ended, places: document.querySelectorAll('.mb-place').length };
      });
      if (race.error) { report.races.push({ r, error: race.error }); break; }
      report.races.push({ r, ...race });
      // stop once a win and a loss have both been measured (a loss shows the silence; a win shows the burst)
      if (report.races.some((x) => x.place === 1) && report.races.some((x) => x.place !== 1 && !x.error)) break;
    }
    const wins = report.races.filter((x) => x.place === 1);
    const losses = report.races.filter((x) => x.place !== 1 && !x.error);
    report.wins = wins.length;
    report.lossesSilent = losses.every((x) => x.chips === 0);
    report.winBursts = wins.map((x) => x.chips);
    report.ok = wins.length >= 1 && losses.length >= 1 && wins.every((x) => x.chips >= MIN_CHIPS) && report.lossesSilent && report.errors.length === 0 && !report.races.some((x) => x.error);
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
    await context.close();
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
