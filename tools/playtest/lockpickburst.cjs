// Checks Lockpick's crack celebration (item 190). Lockpick pays points only, so a crack is a celebration: the view glows and a coin
// burst flies (resultGlow and chipBurst). The code comes from Math.random at Start, so the check seeds Math.random (a test-only queue
// in an init script) with three digits, 3, 1 and 4, and then reads its own code from the seed. A wrong guess first must throw nothing;
// the right code must throw at least eight coins and glow. REDUCED_MOTION=1 runs the same round with the reduce preference: the crack
// must still glow, with no coins. Serves the repo on a free port for the run only. Usage: node tools/playtest/lockpickburst.cjs (about 15 s)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const CODE = [3, 1, 4];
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
  const report = { errors: [] };
  try {
    const reduce = process.env.REDUCED_MOTION === '1';
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    // a test-only queue for Math.random: while it has values, they are returned in order; the code is three of them at Start
    await page.addInitScript(() => {
      window.__randQueue = [];
      const real = Math.random.bind(Math);
      Math.random = () => (window.__randQueue.length ? window.__randQueue.shift() : real());
    });
    await page.goto(base + '#/lockpick', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    const result = await page.evaluate(async (args) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const { code, minChips } = args;
      const start = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Start');
      if (!start) return { error: 'no Start button' };
      // the code is floor(random * 10) for each digit: 3, 1 and 4 come from 0.3, 0.1 and 0.4
      window.__randQueue = code.map((d) => (d + 0.5) / 10);
      start.click();
      await wait(400);
      window.__maxChips = 0;
      const obs = new MutationObserver(() => {
        const n = document.querySelectorAll('.fx-chip').length;
        if (n > window.__maxChips) window.__maxChips = n;
      });
      obs.observe(document.body, { childList: true, subtree: true });
      const selects = [...document.querySelectorAll('.lp-digit')];
      const tryBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Try this code');
      if (selects.length !== 3 || !tryBtn) return { error: 'the Lockpick controls are not there' };
      // a wrong guess first: 0 0 0 (the code is not 0 0 0)
      selects.forEach((s) => { s.value = '0'; });
      tryBtn.click();
      await wait(900);
      const chipsWrong = window.__maxChips;
      // the right code
      selects.forEach((s, i) => { s.value = String(code[i]); });
      tryBtn.click();
      let glow = false;
      const t0 = performance.now();
      while (performance.now() - t0 < 2500) {
        await wait(50);
        if (document.querySelector('.fx-win')) glow = true;
        if (glow && window.__maxChips >= minChips) break;
      }
      obs.disconnect();
      return { chipsWrong, chipsOnCrack: window.__maxChips, glow };
    }, { code: CODE, minChips: MIN_CHIPS });
    Object.assign(report, result);
    report.reducedMotion = reduce;
    report.ok = !result.error && result.chipsWrong === 0 && result.glow && (reduce ? result.chipsOnCrack === 0 : result.chipsOnCrack >= MIN_CHIPS) && report.errors.length === 0;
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
