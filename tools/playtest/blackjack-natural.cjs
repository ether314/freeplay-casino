// Blackjack's glint on a natural (art lane, 2026-12-14). When the player is dealt a natural on the rendered table, a sheen crosses the two
// cards and a warm light blooms on the cloth around them (js/bj3d.js, glint()). A plain win gets the sparkles only.
//
// The random draws are forced in an init script (every crypto.getRandomValues draw is one constant), which fixes the shuffle:
//   13   deals the player A♥ Q♣ against K♣ J♣: a natural that wins.
//   619  deals the player 9♣ J♣ against 10♣ 2♠ 4♠ 6♠: a plain win after Stand (the dealer busts).
// Checked on each: the result line; whether the stage carries data-glint while the glint runs, and drops it after; and the light on the cloth
// just left of the player's cards. That is read from the scene's own canvas (the cards, chips and lights drawn over the table's picture), frame
// by frame in the page, so the coin shower over the page is not in it. It is read 1.35 to 1.75 seconds after the result, when a win's sparkles
// (1.3 seconds at most) are gone and the bloom is still fading: the bloom must show there on a natural, and nothing on a plain win.
// With reduced motion the natural must not glint at all.
//
// Usage: node tools/playtest/blackjack-natural.cjs [--shots DIR]      (about 40 seconds; exit 1 on a problem)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

const CASES = [
  { name: 'a natural', force: 13, stand: false, says: /Blackjack/i, glint: true },
  { name: 'a plain win', force: 619, stand: true, says: /win/i, glint: false },
  { name: 'a natural with reduced motion', force: 13, stand: false, says: /Blackjack/i, glint: false, reduced: true },
];
const WINDOW = [1350, 1750]; // ms after the glint (or the result) starts: the sparkles are gone, the bloom is at 43% to 14% of its peak
const LIGHT_MIN = 4; // the bloom's light in that window, as mean premultiplied red (0 to 255) over the region: 18.7 and 21.2 measured, about 7 at the window's end
const LIGHT_MAX_PLAIN = 0.4; // nothing is drawn there otherwise

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [];
  for (const c of CASES) {
    const fail = (m) => { fails.push(`${c.name}: ${m}`); };
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript((value) => {
      crypto.getRandomValues = (buf) => { buf.fill(value); return buf; };
      // keep each WebGL canvas's last frame, so the page can read the scene's canvas at any time
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, attrs) { return real.call(this, type, /webgl/.test(type) ? { ...(attrs || {}), preserveDrawingBuffer: true } : attrs); };
    }, c.force);
    const page = await context.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    try {
      await page.goto(`http://127.0.0.1:${port}/#/blackjack`);
      await page.waitForSelector('.felt.is3d .bj3d canvas', { timeout: 30000 });
      await page.waitForTimeout(1500);
      const stage = page.locator('.felt.is3d').first();
      // the cloth just left of the player's cards: the label's pin is just left of the hand, on its row (shares of the stage)
      const pin = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.felt.is3d')); return [parseFloat(cs.getPropertyValue('--bj-player-x')) / 100, parseFloat(cs.getPropertyValue('--bj-player-y')) / 100]; });
      const rect = [pin[0] - 0.13, pin[1] - 0.07, pin[0] - 0.01, pin[1] + 0.07];
      // a recorder in the page: each frame, the time, whether data-glint is set, the result line, and the light in the region of the scene's canvas
      await page.evaluate((rect) => {
        const gl = document.querySelector('.felt.is3d .bj3d canvas');
        const host = gl.closest('.bj3d');
        const cv = document.createElement('canvas');
        cv.width = 64; cv.height = 40;
        const g = cv.getContext('2d', { willReadFrequently: true });
        const rows = [];
        window.__rows = rows;
        const tick = () => {
          const w = gl.width; const h = gl.height;
          g.clearRect(0, 0, 64, 40);
          g.drawImage(gl, rect[0] * w, rect[1] * h, (rect[2] - rect[0]) * w, (rect[3] - rect[1]) * h, 0, 0, 64, 40);
          const d = g.getImageData(0, 0, 64, 40).data;
          let e = 0;
          for (let i = 0; i < d.length; i += 4) e += (d[i] * d[i + 3]) / 255;
          rows.push({ t: performance.now(), on: host.dataset.glint === 'on', light: e / (64 * 40), said: document.querySelector('.felt.is3d .bj-message')?.textContent || '' });
          if (rows.length < 4000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, rect);
      await page.locator('button', { hasText: /^Deal$/ }).click();
      if (c.stand) await page.locator('button', { hasText: /^Stand$/ }).click({ timeout: 15000 });
      await page.waitForFunction((re) => new RegExp(re, 'i').test(document.querySelector('.felt.is3d .bj-message')?.textContent || ''), c.says.source, { timeout: 20000 });
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        for (const n of [1, 2]) { await page.waitForTimeout(250); fs.writeFileSync(path.join(SHOTS, `${c.name.replace(/ /g, '-')}-${n}.png`), await stage.screenshot()); }
      }
      await page.waitForTimeout(5200); // the glint is over, the chips are paid and put away
      const rows = await page.evaluate(() => window.__rows);
      const said = rows[rows.length - 1].said;
      const re = new RegExp(c.says.source, 'i');
      const first = rows.find((r) => r.on) || rows.find((r) => re.test(r.said));
      const seen = rows.filter((r) => r.on).length;
      const late = first ? rows.filter((r) => r.t - first.t >= WINDOW[0] && r.t - first.t <= WINDOW[1]) : [];
      const light = late.length ? Math.max(...late.map((r) => r.light)) : NaN;
      const peak = first ? Math.max(...rows.filter((r) => r.t >= first.t && r.t - first.t < 2200).map((r) => r.light)) : NaN;
      const end = rows[rows.length - 1];
      if (!c.says.test(said)) fail(`the result line read "${said}"`);
      if (!late.length) fail(`no frame was drawn ${WINDOW[0]} to ${WINDOW[1]} ms after the result (${rows.length} frames in all)`);
      if (c.glint) {
        if (!seen) fail('the stage never carried data-glint');
        if (!(light >= LIGHT_MIN)) fail(`the cloth beside the cards read ${light.toFixed(2)} late in the glint (expected ${LIGHT_MIN} or more)`);
      } else {
        if (seen) fail(`the stage carried data-glint in ${seen} frame(s)`);
        if (light > LIGHT_MAX_PLAIN) fail(`the cloth beside the cards read ${light.toFixed(2)} (expected under ${LIGHT_MAX_PLAIN} without the glint)`);
      }
      if (end.on) fail('data-glint was still set five seconds after the result');
      if (end.light > LIGHT_MAX_PLAIN) fail(`the cloth beside the cards still read ${end.light.toFixed(2)} five seconds after the result`);
      if (errs.length) fail('page error: ' + errs[0]);
      console.log(`${c.name}: "${said.trim()}", ${rows.length} frames, data-glint in ${seen}, light beside the cards: peak ${peak.toFixed(2)}, late ${light.toFixed(2)} (${late.length} frames), at the end ${end.light.toFixed(2)}`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await context.close();
  }
  await browser.close();
  server.close();
  if (fails.length) { console.log('BLACKJACK NATURAL: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('BLACKJACK NATURAL: clean (' + CASES.length + ' deals)');
});
