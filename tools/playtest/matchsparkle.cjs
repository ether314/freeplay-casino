// Checks the sparkle when a Gem Pairs pair is found (item 209): one pair is flipped, and during the match the page shows sparkle layers
// (.fx-sparkle-layer, from winSparkles). With normal motion there is at least one; with REDUCED_MOTION=1 there are none. The pair is
// found by the card faces, as memoryburst.cjs does. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/matchsparkle.cjs   (about 10 seconds; REDUCED_MOTION=1 for the reduced-motion case)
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
    const reduce = process.env.REDUCED_MOTION === '1';
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/memory', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Start$/.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(600);
    const result = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const hidden = [...document.querySelectorAll('#main button.gp-card')].filter((b) => !b.classList.contains('up') && !b.disabled);
      const src = (b) => b.querySelector('img')?.getAttribute('src') || '';
      let pair = null;
      for (let i = 0; i < hidden.length && !pair; i++) for (let j = i + 1; j < hidden.length && !pair; j++) if (src(hidden[i]) && src(hidden[i]) === src(hidden[j])) pair = [hidden[i], hidden[j]];
      if (!pair) return { error: 'no pair found' };
      let max = 0;
      const obs = new MutationObserver(() => { const n = document.querySelectorAll('.fx-sparkle-layer').length; if (n > max) max = n; });
      obs.observe(document.body, { childList: true, subtree: true });
      pair[0].click(); await wait(120); pair[1].click();
      await wait(1800);
      obs.disconnect();
      return { sparkleLayers: max };
    });
    Object.assign(report, result, { reducedMotion: reduce });
    report.ok = !result.error && (reduce ? result.sparkleLayers === 0 : result.sparkleLayers >= 1) && report.errors.length === 0;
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
