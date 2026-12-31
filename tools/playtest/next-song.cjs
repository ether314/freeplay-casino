// The Sound panel's Next song button (js/main.js soundControl, js/audio.js nextSong): a press plays another song of the screen's own
// style, the old song is silent before the new one starts, and a new screen starts over with its own song.
//
//   node tools/playtest/next-song.cjs        (about 30 seconds)
//
// It opens the roulette table (its song is the pack's "Grand Hall Overture", js/songs/orchestra.js) and checks:
//   - the Next song button is in the Sound panel, enabled while music plays and disabled with music off
//   - four presses each change "Now playing" to another song of js/songs/orchestra.js
//   - each change is silent first: the song log shows the old song silent, then exactly one new start
//   - going to the baccarat table and back starts the roulette table's own song again
//   - a big win (a 10x round through the store) plays its mode song: the Next song button is disabled, a settle in the mode keeps the
//     mode song, and when the mode ends the song picked before it plays again (not the screen's loop)
// Exit 1 on any failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);
// the titles of the orchestra pack: every song the Next button may move to from the roulette table
const STYLE_TITLES = new Set([...fs.readFileSync(path.join(ROOT, 'js', 'songs', 'orchestra.js'), 'utf8').matchAll(/title: '([^']+)'/g)].map((m) => m[1]));
const PREFIX = 'Now playing: ';

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { window.__songLog = []; });
    await page.goto(base + '#/roulette', { waitUntil: 'load' });
    await page.keyboard.press('Shift'); // the first key starts the sound (browsers need a gesture)
    await page.waitForFunction(() => window.__songLog.some((e) => e.ev === 'start'), null, { timeout: 10000 });
    await page.waitForTimeout(900);
    await page.click('.sound-more');
    const nowText = async () => (await page.textContent('.snd-now')).trim();
    const next = page.locator('.snd-next');

    // the button is in the Sound panel and enabled while music plays
    if ((await next.count()) !== 1) throw new Error('no Next song button in the Sound panel');
    if (await next.isDisabled()) fail('Next song is disabled while music plays');
    else ok('Next song button is in the Sound panel and enabled');

    const first = await nowText();
    const firstTitle = first.replace(PREFIX, '');
    if (!first.startsWith(PREFIX) || !STYLE_TITLES.has(firstTitle)) fail(`roulette does not play an orchestra song: "${first}"`);
    else ok(`roulette plays "${firstTitle}"`);

    // four presses: each one silent-then-start, a new title from the pack, never the same song twice in a row
    let title = firstTitle;
    for (let i = 1; i <= 4; i++) {
      const before = await page.evaluate(() => window.__songLog.length);
      await next.click();
      await page.waitForFunction((n) => window.__songLog.slice(n).some((e) => e.ev === 'start'), before, { timeout: 10000 });
      await page.waitForTimeout(150);
      const log = await page.evaluate((n) => window.__songLog.slice(n), before);
      const kinds = log.map((e) => e.ev);
      const starts = kinds.filter((k) => k === 'start').length;
      const silentFirst = kinds[0] === 'silent' && kinds.indexOf('silent') < kinds.indexOf('start');
      if (starts !== 1 || !silentFirst) fail(`press ${i}: the song log is ${kinds.join(',') || 'empty'}, not silent-then-one-start`);
      const now = (await nowText()).replace(PREFIX, '');
      if (now === title) fail(`press ${i}: still "${now}"`);
      else if (!STYLE_TITLES.has(now)) fail(`press ${i}: "${now}" is not an orchestra song`);
      else ok(`press ${i}: "${title}" -> "${now}", old silent first`);
      title = now;
    }

    // a new screen starts over with its own song
    const beforeLeave = await page.evaluate(() => window.__songLog.length);
    await page.evaluate(() => { location.hash = '#/baccarat'; });
    await page.waitForFunction((n) => window.__songLog.slice(n).some((e) => e.ev === 'start'), beforeLeave, { timeout: 10000 });
    await page.waitForTimeout(300);
    const beforeBack = await page.evaluate(() => window.__songLog.length);
    await page.evaluate(() => { location.hash = '#/roulette'; });
    await page.waitForFunction((n) => window.__songLog.slice(n).some((e) => e.ev === 'start'), beforeBack, { timeout: 10000 });
    await page.waitForTimeout(150);
    const back = (await nowText()).replace(PREFIX, '');
    if (back !== firstTitle) fail(`back on roulette the song is "${back}", not its own "${firstTitle}"`);
    else ok(`back on roulette the table plays its own "${back}" again`);

    // a big win plays its mode song over the picked one: Next is off during the mode, and the pick comes back when it ends
    await page.locator('.snd-panel label', { hasText: 'Music' }).locator('input').check();
    await page.waitForTimeout(400);
    const picked = (await nowText()).replace(PREFIX, '');
    if (!STYLE_TITLES.has(picked)) fail(`before the big win, "${picked}" is not an orchestra song`);
    await page.evaluate(async () => {
      const S = await import('/js/store.js');
      if (S.getState().balance < 600) S.topUp();
      S.placeBet(100);
      S.payout(1000);
      S.finishRound();
    });
    await page.waitForTimeout(400);
    const mode = await page.evaluate(async () => (await import('/js/audio.js')).getMode());
    if (mode !== 'bigwin') fail(`a 10x round gave mode ${mode}, not bigwin`);
    if (!(await next.isDisabled())) fail('Next song is enabled during a big win');
    else ok('a big win plays its mode song and the Next song button is disabled');
    await page.evaluate(async () => {
      const S = await import('/js/store.js');
      S.placeBet(100);
      S.finishRound();
    });
    await page.waitForTimeout(400);
    const during = (await page.evaluate(async () => (await import('/js/audio.js')).getMode()));
    if (during !== 'bigwin') fail(`a settle in the big win ended the mode (now ${during})`);
    // wait for the mode to end (a big win holds 9 s), then for the picked song to come back
    await page.evaluate(async () => { window.__audio = await import('/js/audio.js'); });
    await page.waitForFunction(() => !window.__audio.getMode(), null, { timeout: 30000, polling: 250 });
    await page.waitForTimeout(1500);
    const after = (await nowText()).replace(PREFIX, '');
    if (after !== picked) fail(`after the big win the song is "${after}", not the picked "${picked}"`);
    else ok(`after the big win the picked "${picked}" plays again`);
    if (await next.isDisabled()) fail('Next song stays disabled after the big win ends');

    // music off: the button is disabled
    await page.locator('.snd-panel label', { hasText: 'Music' }).locator('input').uncheck();
    await page.waitForTimeout(300);
    if (!(await next.isDisabled())) fail('Next song is enabled with music off');
    else ok('Next song is disabled with music off');
  } catch (e) {
    fail(String(e).slice(0, 300));
  } finally {
    if (errs.length) fail('page errors: ' + errs.join(' | '));
    await browser.close();
    server.close();
    console.log(failures.length ? `${failures.length} failure(s)` : 'next-song: all checks passed');
    process.exit(failures.length ? 1 : 0);
  }
});
