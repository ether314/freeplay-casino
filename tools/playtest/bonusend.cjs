// Checks the Hold & Win cues in js/fx.js. The spin button reads BONUS while the bonus runs. Entering the bonus must not add a
// second sound (the game already plays its fanfare); the spin button leaving BONUS must play exactly one coin rattle; writing
// the same text again must play nothing. Drives the button's text directly, so it needs no random bonus.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/bonusend.cjs   (about 10 seconds)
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
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    await page.goto(base + '#/vaultrush', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const result = await page.evaluate(async () => {
      const btn = document.querySelector('.btn-spin');
      if (!btn) return { missingButton: true };
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const coinsLogged = () => window.__sfxLog.filter((c) => c.name === 'coins').length;
      window.__sfxLog = [];
      btn.textContent = 'BONUS';
      await wait(200);
      const onEntry = coinsLogged();
      window.__sfxLog = [];
      btn.textContent = 'Spin';
      await wait(200);
      const onEnd = coinsLogged();
      window.__sfxLog = [];
      btn.textContent = 'Spin';
      await wait(200);
      const onRepeat = coinsLogged();
      return { onEntry, onEnd, onRepeat };
    }).catch((e) => ({ fatal: e.message }));
    report.result = result;
    report.expected = { onEntry: 0, onEnd: 1, onRepeat: 0 };
    report.ok = !result.fatal && !result.missingButton && result.onEntry === 0 && result.onEnd === 1 && result.onRepeat === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok || report.errors.length) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
