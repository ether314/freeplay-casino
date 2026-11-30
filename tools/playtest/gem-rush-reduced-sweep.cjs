// Gem Rush's reduced-motion sweep (art lane, round-seventy item T70-B): with the system's reduced motion on, no Gem Rush animation may keep
// running, in the idle machine or in a forced big win (the big-win, winning and star-win classes on the cabinet). It lists the running
// animations by name, so a missed rule is named. The states: idle, a forced big win, the open Paytable and the big-win card. Runs the
// flat machine, Gem Rush Boost and the 3D machine, at 390 px. Exit 0 when none runs.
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

// a running animation counts when its name is a Gem Rush one, when it loops (infinite) inside the stage or a dialog, or when it runs at all
// inside the big-win card (a finite pulse there, such as the TAP TO CONTINUE plate, must stop too)
const RUNNING = `(() => document.getAnimations().filter((a) => a.playState === 'running' && (/^(gr-|bulbs|idleglow|shimmer|bw-)/.test(a.animationName || '') || (a.effect && a.effect.target && a.effect.target.closest && (a.effect.target.closest('.bw') || (a.effect.getComputedTiming().iterations === Infinity && a.effect.target.closest('.stage, .modal')))))).map((a) => {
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
    for (const route of ['slots', 'slotsboost', 'gem3d']) {
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('.stage.machine-gem-rush .btn-spin', { timeout: 20000 });
      await page.waitForTimeout(2000);
      const idle = await page.evaluate(RUNNING);
      await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush .cabinet'); c.classList.add('big-win', 'winning', 'star-win'); });
      await page.waitForTimeout(1500);
      const win = await page.evaluate(RUNNING);
      // the open Paytable, then the big-win card (appended to the body, as slots.js appends it)
      await page.evaluate(() => { [...document.querySelectorAll('button, a')].find((b) => b.textContent.trim() === 'Paytable')?.click(); });
      await page.waitForSelector('.modal .paytable.gem-paytable', { timeout: 8000 });
      await page.waitForTimeout(1500);
      const paytable = await page.evaluate(RUNNING);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        document.querySelectorAll('.bw').forEach((x) => x.remove());
        const el = document.createElement('div');
        el.className = 'bw gem-tier';
        el.innerHTML = '<div class="bw-rays"></div><div class="bw-glow"></div><div class="bw-inner"><div class="bw-title">MEGA WIN</div><div class="bw-amount">₿80.00</div></div>';
        document.body.append(el);
      });
      await page.waitForTimeout(1200);
      const banner = await page.evaluate(RUNNING);
      // a win of stars alone: the card takes the star-card class and its teal crest and rays (round seventy T70-F)
      await page.evaluate(() => {
        document.querySelectorAll('.bw').forEach((x) => x.remove());
        const el = document.createElement('div');
        el.className = 'bw star-card gem-tier';
        el.innerHTML = '<div class="bw-rays"></div><div class="bw-glow"></div><div class="bw-inner"><div class="bw-title">MEGA WIN</div><div class="bw-amount">₿80.00</div><div class="bw-sub">Stars</div></div>';
        document.body.append(el);
      });
      await page.waitForTimeout(1200);
      const star = await page.evaluate(RUNNING);
      // the Auto spins setup (round seventy T70-G): its button opens the setup, and no spin starts until the setup is confirmed
      await page.evaluate(() => { document.querySelectorAll('.bw').forEach((x) => x.remove()); document.querySelector('.pm-auto')?.click(); });
      await page.waitForSelector('.modal.pm-modal', { timeout: 8000 });
      await page.waitForTimeout(1200);
      const autoSetup = await page.evaluate(RUNNING);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      for (const [state, list] of [['idle', idle], ['a forced big win', win], ['the open Paytable', paytable], ['the big-win card', banner], ['the star-win card', star], ['the Auto spins setup', autoSetup]]) {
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
