// Blackjack's peek on the rendered table (art lane, 2026-12-14). The game checks the dealer's hole card for a blackjack when the up card is an
// ace or a ten; on the rendered table the dealer now shows it: the hole card's far edge lifts, holds and comes down (js/bj3d.js, peekHole()),
// and the card stays face down. Under any other up card nothing lifts.
//
// The random draws are forced (every crypto.getRandomValues draw is one value), which fixes the shuffle:
//   316  5♠ 7♠ against 6♠ 8♠: a low up card, no peek.
//   619  9♣ J♣ against 10♣ 2♠: a ten up, no blackjack: a peek, then the hand goes on.
//   311  K♣ 2♠ against A♠ 3♠: an ace up, no blackjack: a peek, then the hand goes on.
//   309  J♣ Q♣ against K♣ A♠: a ten up and a dealer blackjack: a peek, then the hole card turns and the hand is lost.
// Read from the scene's own canvas, frame by frame in the page: the top edge of what is drawn in the dealer's row (right of the dealer's
// label, where the two cards lie), in CSS pixels of the stage. While the stage carries data-peek the top edge must rise above where it rests
// afterwards; without a peek the stage never carries data-peek. After a peek with no blackjack the dealer's total still shows the up card
// alone (the hole card is still face down) and the player is asked to play. With reduced motion there is no peek.
//
// Usage: node tools/playtest/blackjack-peek.cjs [--shots DIR]      (about 50 seconds; exit 1 on a problem)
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
  { name: 'a low up card', force: 316, peek: false, total: '6', says: /hit, stand/i },
  { name: 'a ten up', force: 619, peek: true, total: '10', says: /hit, stand/i },
  { name: 'an ace up', force: 311, peek: true, total: '11', says: /hit, stand/i },
  { name: 'a ten up and a dealer blackjack', force: 309, peek: true, total: '21', says: /dealer|lose|blackjack/i, turns: true },
  { name: 'a ten up with reduced motion', force: 619, peek: false, total: '10', says: /hit, stand/i, reduced: true },
  { name: 'a ten up on a phone', force: 619, peek: true, total: '10', says: /hit, stand/i, w: 390, h: 844, dpr: 2 },
];
const LIFT_MIN = 6; // CSS pixels the row's top edge rises during a peek (measured: see the notes)

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [];
  for (const c of CASES) {
    const fail = (m) => { fails.push(`${c.name}: ${m}`); };
    const context = await browser.newContext({ viewport: { width: c.w || 1280, height: c.h || 900 }, deviceScaleFactor: c.dpr || 1, reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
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
      // a recorder in the page: each frame, whether data-peek is set and the top edge of what is drawn in the dealer's row
      await page.evaluate((shots) => {
        const felt = document.querySelector('.felt.is3d');
        const gl = felt.querySelector('.bj3d canvas');
        const host = gl.closest('.bj3d');
        const box = felt.getBoundingClientRect();
        const cs = getComputedStyle(felt);
        const px = parseFloat(cs.getPropertyValue('--bj-dealer-x')) / 100;
        const py = parseFloat(cs.getPropertyValue('--bj-dealer-y')) / 100;
        // the row: from the label's pin to 34% of the stage's width right of it, from 22% of its height above the row to 6% below
        const rw = Math.round(box.width * 0.34); const rh = Math.round(box.height * 0.28);
        const cv = document.createElement('canvas');
        cv.width = rw; cv.height = rh;
        const g = cv.getContext('2d', { willReadFrequently: true });
        const rows = [];
        const strip = [];
        window.__rows = rows;
        window.__strip = strip;
        let peekFrames = 0;
        const tick = () => {
          g.clearRect(0, 0, rw, rh);
          g.drawImage(gl, px * gl.width, (py - 0.22) * gl.height, 0.34 * gl.width, 0.28 * gl.height, 0, 0, rw, rh);
          const d = g.getImageData(0, 0, rw, rh).data;
          let top = -1;
          for (let y = 0; y < rh && top < 0; y++) { let n = 0; for (let x = 0; x < rw; x++) if (d[(y * rw + x) * 4 + 3] > 200) n++; if (n >= 3) top = y; }
          const on = host.dataset.peek === 'on';
          rows.push({ t: performance.now(), on, top, said: felt.querySelector('.bj-message')?.textContent || '', total: felt.querySelector('.hand-dealer .total')?.textContent || '' });
          if (shots && on && peekFrames++ % 4 === 0 && strip.length < 10) strip.push(cv.toDataURL('image/png'));
          if (rows.length < 3000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, !!SHOTS);
      await page.locator('button', { hasText: /^Deal$/ }).click();
      await page.waitForFunction((re) => new RegExp(re, 'i').test(document.querySelector('.felt.is3d .bj-message')?.textContent || ''), c.says.source, { timeout: 20000 });
      await page.waitForTimeout(c.turns ? 2500 : 900);
      const rows = await page.evaluate(() => window.__rows);
      const end = rows[rows.length - 1];
      const on = rows.filter((r) => r.on);
      const rest = end.top;
      const high = on.length ? Math.min(...on.filter((r) => r.top >= 0).map((r) => r.top)) : NaN;
      const lift = rest - high;
      if (!c.says.test(end.said)) fail(`the line read "${end.said}"`);
      if (end.total.trim() !== c.total) fail(`the dealer's total read "${end.total}" (expected ${c.total})`);
      if (end.on) fail('data-peek was still set at the end');
      if (c.peek) {
        if (on.length < 5) fail(`the stage carried data-peek in ${on.length} frame(s) (expected a peek)`);
        else if (!c.turns && !(lift >= LIFT_MIN)) fail(`the row's top edge rose ${lift} px during the peek (expected ${LIFT_MIN} or more; it rests at ${rest})`);
        const before = rows.filter((r) => !r.on && r.t < (on[0] ? on[0].t : 0));
        if (on.length && before.length && /hit, stand/i.test(before[before.length - 1].said)) fail('the player was asked to play before the peek');
      } else if (on.length) fail(`the stage carried data-peek in ${on.length} frame(s) (no peek expected)`);
      if (errs.length) fail('page error: ' + errs[0]);
      if (SHOTS) {
        const strip = await page.evaluate(() => window.__strip);
        fs.mkdirSync(SHOTS, { recursive: true });
        strip.forEach((u, i) => fs.writeFileSync(path.join(SHOTS, `${c.name.replace(/ /g, '-')}-${i}.png`), Buffer.from(u.split(',')[1], 'base64')));
      }
      const ms = on.length ? Math.round(on[on.length - 1].t - on[0].t) : 0;
      console.log(`${c.name}: "${end.said.trim()}", dealer's total ${end.total.trim()}, data-peek in ${on.length} frames over ${ms} ms${on.length && !c.turns ? `, the row's top edge rose ${lift} px (rests at ${rest})` : ''}`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await context.close();
  }
  await browser.close();
  server.close();
  if (fails.length) { console.log('BLACKJACK PEEK: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('BLACKJACK PEEK: clean (' + CASES.length + ' deals)');
});
