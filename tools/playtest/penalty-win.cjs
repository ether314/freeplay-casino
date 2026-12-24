// Checks Penalty Shootout's goal celebration (the arcade win moments, 2026-12-24). A goal throws a coin burst from the stage
// (chipBurst, ten coins; eighteen on a streak of three or a new best) and resolves the view as a win (resultGlow). A save throws no
// burst. The shots are taken at the game's own pace, at random zones, until two goals or 30 shots; the check watches the DOM for the
// burst layers the fx helpers append, so nothing is forced. Free play, so nothing is paid. Serves the repo on a free port for the run.
// Usage: node tools/playtest/penalty-win.cjs   (run from anywhere; about one minute; needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const MAX_SHOTS = 30;
const WANT_GOALS = 2;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { shots: [], errors: [] };
  let ok = false;
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    await context.addInitScript(() => {
      window.__bursts = []; // one entry per chip burst the fx helper appends: how many coins it threw
      window.__glows = 0; // how many times the stage took the win glow
      document.addEventListener('DOMContentLoaded', () => {
        new MutationObserver((muts) => {
          for (const m of muts) {
            if (m.type === 'attributes' && m.target.matches('.pen-stage') && m.target.classList.contains('fx-win')) window.__glows++;
            for (const n of m.addedNodes || []) {
              if (n.nodeType === 1 && n.classList.contains('fx-chip-layer')) window.__bursts.push(n.querySelectorAll('.fx-chip').length);
            }
          }
        }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      });
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(String(e.message)));
    await page.goto(base + '#/penalty', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    const zones = page.locator('button.pen-zone');
    if ((await zones.count()) !== 6) throw new Error('the goal does not have six zones');
    let goals = 0;
    for (let i = 0; i < MAX_SHOTS && goals < WANT_GOALS; i++) {
      const before = await page.evaluate(() => [window.__bursts.length, window.__glows]);
      await zones.nth((i * 4 + 1) % 6).click();
      await page.waitForTimeout(1500);
      const r = await page.evaluate(([b, g0]) => ({
        goal: /and in\./.test(document.querySelector('.dice-message')?.textContent || ''),
        win: (document.querySelector('.dice-message')?.className || '').includes('win'),
        stageWin: window.__glows > g0,
        bursts: window.__bursts.slice(b),
        streak: Number((document.querySelector('.gs-stat-right .gs-best')?.textContent || '').match(/\d+/)?.[0] || 0),
      }), before);
      report.shots.push({ goal: r.goal, streak: r.streak, bursts: r.bursts, stageWin: r.stageWin });
      if (r.goal) {
        goals++;
        if (r.bursts.length !== 1) throw new Error(`goal ${goals} threw ${r.bursts.length} bursts, want one`);
        const want = r.streak >= 3 ? 18 : 10;
        if (r.bursts[0] < 10) throw new Error(`goal burst had ${r.bursts[0]} coins, want at least 10`);
        if (r.streak >= 3 && r.bursts[0] !== want) throw new Error(`streak ${r.streak} burst had ${r.bursts[0]} coins, want ${want}`);
        if (!r.stageWin) throw new Error('the stage did not glow as a win on a goal');
      } else if (r.bursts.length) {
        throw new Error('a save threw a coin burst');
      }
    }
    report.goals = goals;
    if (goals < WANT_GOALS) throw new Error(`only ${goals} goal(s) in ${MAX_SHOTS} shots`);
    if (report.errors.length) throw new Error(`page errors: ${report.errors.slice(0, 2).join('; ')}`);
    ok = true;
  } catch (e) {
    report.fail = String(e.message);
  } finally {
    console.log(JSON.stringify({ ok, ...report, shots: report.shots.length }));
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
