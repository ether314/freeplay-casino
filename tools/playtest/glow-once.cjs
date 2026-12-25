// Checks that a result gives one win pulse when a game already glows its own stage (Penalty Shootout, Pack Rip). The view pulse
// (#main, from js/fx.js onSfx) must stay off when resultGlow ran for the same result, in either call order: Penalty glows then plays
// its sound, Pack Rip plays its sound then glows. A result with no game glow still pulses the view. Serves the repo on a free port.
// Usage: node tools/playtest/glow-once.cjs   (about 20 seconds; needs Playwright with Chromium)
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

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [], cases: {} };
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/echo', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    report.cases = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const F = await import('/js/fx.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const main = document.getElementById('main');
      A.setSoundOn(false); // the pulse must not depend on the sound
      const stage = document.createElement('div');
      main.append(stage);
      const state = () => ({ main: main.classList.contains('fx-win'), stage: stage.classList.contains('fx-win') });
      const out = {};
      const reset = async () => { await wait(1000); main.classList.remove('fx-win', 'fx-lose'); stage.classList.remove('fx-win', 'fx-lose'); await wait(400); };
      // Penalty order: the game glows its stage, then plays its sound in the same tick
      await reset();
      F.resultGlow(stage, 2, 1); A.sfx('cashout');
      await wait(60);
      out.penaltyOrder = state();
      // Pack Rip order: the sound first, then the game glows its stage in the same tick
      await reset();
      A.sfx('cashout'); F.resultGlow(stage, 2, 1);
      await wait(60);
      out.packripOrder = state();
      // no game glow: the sound alone still pulses the view
      await reset();
      A.sfx('cashout');
      await wait(60);
      out.soundAlone = state();
      stage.remove();
      return out;
    });
    const c = report.cases;
    const fails = [];
    if (!c.penaltyOrder || c.penaltyOrder.main) fails.push('penalty order: the view pulsed too');
    if (!c.penaltyOrder || !c.penaltyOrder.stage) fails.push('penalty order: the stage did not glow');
    if (!c.packripOrder || c.packripOrder.main) fails.push('pack rip order: the view pulsed too');
    if (!c.packripOrder || !c.packripOrder.stage) fails.push('pack rip order: the stage did not glow');
    if (!c.soundAlone || !c.soundAlone.main) fails.push('sound alone: the view did not pulse');
    if (report.errors.length) fails.push(`page errors: ${report.errors.slice(0, 2).join('; ')}`);
    report.fails = fails;
    report.ok = fails.length === 0;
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
