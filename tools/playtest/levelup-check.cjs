// Checks the level-up reveal: a new level shows one coin card and no chime of its own; the level-up flourish (js/sound-modes.js)
// is the one level cue, 2.6 s after the level; a new title says so; quiet toasts show no card and play no chime (the flourish
// still plays under quiet toasts, a known gap left unasserted); a route change within the 2.6 s cancels the flourish (accepted);
// reduced motion keeps the card without the confetti; the close button and the timeout both remove it.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/levelup-check.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { cases: {}, errors: [] };
  const open = async (reduce, route = '#/lobby', width = 390) => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.addInitScript(() => { window.__sfxLog = []; });
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    return { context, page };
  };
  // XP 25 is level 2 (same title); XP 100 is level 3, "Regular", a new title
  const grant = (page, id, xp) => page.evaluate(async ([id, xp]) => {
    const S = await import('/js/store.js');
    window.__sfxLog = [];
    S.unlockAchievement(id, xp);
    await new Promise((r) => setTimeout(r, 3100)); // the level-up flourish (js/sound-modes.js) waits 2.6 s after the level
    return {
      reveals: document.querySelectorAll('.lvl-reveal').length,
      chimes: window.__sfxLog.filter((c) => c.name === 'chime').length,
      levelups: window.__sfxLog.filter((c) => c.name === 'levelup').length,
      title: document.querySelector('.lvl-title')?.textContent || null,
      coin: document.querySelector('.lvl-coin')?.getAttribute('src') || null,
      confetti: document.querySelectorAll('.fx-canvas').length,
      calm: !!document.querySelector('.lvl-reveal.calm'),
      compact: !!document.querySelector('.lvl-reveal.compact'),
    };
  }, [id, xp]);
  try {
    let { context, page } = await open(false);
    report.cases.levelTwo = await grant(page, 'levelup-check-a', 25);
    report.cases.newTitle = await grant(page, 'levelup-check-b', 75);
    // a new title stays 4.2 s, then fades out for 0.4 s: wait for the card to go rather than sleep a fixed time
    await page.waitForFunction(() => !document.querySelector('.lvl-reveal'), null, { timeout: 8000 });
    report.cases.afterTimeout = await page.evaluate(() => document.querySelectorAll('.lvl-reveal').length);
    await page.evaluate(async () => { (await import('/js/store.js')).setSetting('quietToasts', true); });
    // quiet toasts: no card and no chime are asserted; the flourish is not, since js/sound-modes.js does not check quietToasts (a new item)
    report.cases.quiet = await grant(page, 'levelup-check-c', 150);
    await context.close();

    ({ context, page } = await open(true));
    report.cases.reduced = await grant(page, 'levelup-check-d', 25);
    await page.click('.lvl-close', { timeout: 5000 });
    await page.waitForFunction(() => !document.querySelector('.lvl-reveal'), null, { timeout: 8000 });
    report.cases.afterClose = await page.evaluate(() => document.querySelectorAll('.lvl-reveal').length);
    await context.close();

    // game and mini-game screens: the compact chip under the top bar, no chime (a game keeps its own sounds), no full card
    for (const [name, route, width] of [['game320', '#/dice', 320], ['game390', '#/blackjack', 390], ['mini390', '#/whack', 390]]) {
      ({ context, page } = await open(false, route, width));
      report.cases[name] = await grant(page, `levelup-check-${name}`, 25);
      report.cases[name].boxes = await page.evaluate(() => {
        const r = document.querySelector('.lvl-reveal');
        if (!r) return null;
        const b = r.getBoundingClientRect();
        const t = document.querySelector('.topbar')?.getBoundingClientRect();
        return { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom), vw: innerWidth, barBottom: t ? Math.round(t.bottom) : null };
      });
      await context.close();
    }

    // the progress page: one card, one level-up effect and no chime of the card's own
    ({ context, page } = await open(false, '#/progress'));
    report.cases.progress = await grant(page, 'levelup-check-progress', 25);
    await context.close();

    // a route change within the 2.6 s cancels the flourish (js/sound-modes.js cancelStingers): the accepted trade-off, asserted so it
    // stays a known behavior and not a silent one. The card's own chime is gone, so this level gets no level cue at all.
    ({ context, page } = await open(false, '#/progress'));
    report.cases.leaveWindow = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      window.__sfxLog = [];
      S.unlockAchievement('levelup-check-leave', 25);
      location.hash = '#/dice';
      await new Promise((r) => setTimeout(r, 3100));
      return {
        levelups: window.__sfxLog.filter((c) => c.name === 'levelup').length,
        chimes: window.__sfxLog.filter((c) => c.name === 'chime').length,
      };
    });
    await context.close();

    const c = report.cases;
    report.ok = report.errors.length === 0
      && c.levelTwo.reveals === 1 && c.levelTwo.chimes === 0 && c.levelTwo.levelups === 1 && /rank-1\.webp/.test(c.levelTwo.coin || '') && !c.levelTwo.title
      && c.newTitle.reveals === 1 && c.newTitle.title === 'Regular' && c.newTitle.chimes === 0 && c.newTitle.levelups === 1
      && c.progress.reveals === 1 && c.progress.chimes === 0 && c.progress.levelups === 1
      && c.afterTimeout === 0
      && c.quiet.reveals === 0 && c.quiet.chimes === 0
      && c.leaveWindow.levelups === 0 && c.leaveWindow.chimes === 0
      && c.reduced.reveals === 1 && c.reduced.calm && c.reduced.confetti === 0
      && c.afterClose === 0
      && ['game320', 'game390', 'mini390'].every((k) => c[k].reveals === 1 && c[k].compact && c[k].chimes === 0 && !c[k].title
        && c[k].boxes && c[k].boxes.left >= 0 && c[k].boxes.right <= c[k].boxes.vw
        && (c[k].boxes.barBottom === null || c[k].boxes.top >= c[k].boxes.barBottom))
      && c.levelTwo.compact === false && c.newTitle.compact === false;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.error(e.message.split('\n')[0]);
    console.log(JSON.stringify(report, null, 1));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
