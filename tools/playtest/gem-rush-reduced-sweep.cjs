// Gem Rush's reduced-motion sweep (art lane, round-seventy item T70-B): with the system's reduced motion on, no Gem Rush animation may keep
// running, in the idle machine or in a forced big win (the big-win, winning and star-win classes on the cabinet). It lists the running
// animations by name, so a missed rule is named. Runs the flat machine and Gem Rush Boost, at 390 px. Exit 0 when none runs.
//
// Usage: node tools/playtest/gem-rush-reduced-sweep.cjs   (from the repo root; needs Playwright with Chromium; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const RUNNING = `(() => document.getAnimations().filter((a) => a.playState === 'running' && /^(gr-|bulbs|idleglow|shimmer)/.test(a.animationName || '')).map((a) => {
  const el = a.effect && a.effect.target;
  const where = el ? (el.className && el.className.baseVal === undefined ? String(el.className) : el.tagName).toString().slice(0, 40) : 'none';
  return a.animationName + (a.effect && a.effect.pseudoElement ? a.effect.pseudoElement : '') + ' on ' + where;
}))()`;

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    for (const route of ['slots', 'slotsboost']) {
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('.stage.machine-gem-rush .btn-spin', { timeout: 20000 });
      await page.waitForTimeout(2000);
      const idle = await page.evaluate(RUNNING);
      await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush .cabinet'); c.classList.add('big-win', 'winning', 'star-win'); });
      await page.waitForTimeout(1500);
      const win = await page.evaluate(RUNNING);
      for (const [state, list] of [['idle', idle], ['a forced big win', win]]) {
        const ok = list.length === 0;
        if (!ok) bad++;
        console.log(`${ok ? 'ok  ' : 'FAIL'} ${route} in ${state} under reduced motion: ${list.length} running${list.length ? ' (' + list.slice(0, 8).join('; ') + ')' : ''}`);
      }
    }
  } catch (e) {
    bad++;
    console.log(`FAIL the sweep ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (bad) { console.log(`\n${bad} state(s) keep an animation running.`); process.exit(1); }
  console.log('\nGem Rush reduced-motion sweep: no animation runs.');
});
