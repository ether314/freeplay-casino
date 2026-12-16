// Blackjack's double on the rendered table (art lane, 2026-12-14). On Double the game doubles the wager; the table now shows it: a second
// stack, the size of the bet, slides in left of the first (js/bj3d.js, doubleBet()). A win pays each stack with its own match (the bet's on
// its right, the double's on its left), and a loss takes both.
//
// The random draws are forced (every crypto.getRandomValues draw is one value), which fixes the shuffle:
//   626  3♠ 7♠ against 5♠ 9♠: Double draws J♠ (20) and the dealer busts with K♠: a win. With Stand instead, the dealer busts with J♠: a win.
//   315  4♠ 6♠ against 5♠ 7♠: Double draws 8♠ (18) and the dealer makes 21: a loss.
// Read from the scene's own canvas, frame by frame in the page. Before the deal only the bet is drawn on it, so its box is found there; the
// other places are measured from it (a stack beside a stack is 2.13 chip widths away): L, left of the bet (the double); R, right of the bet (the
// bet's payout); LL, left of L (the double's payout). Each is the count of drawn pixels there.
//   after Double: L holds a stack about the size of the bet's; without Double it stays empty;
//   0.75 to 1 second after a win's line appears (both payouts lie still then): R and LL each hold a stack; without Double LL is empty;
//   after a loss, and three seconds after any result: L, R and LL are empty and the next bet is in the circle.
// The one card a double draws is laid across the hand: the hand's drawn width (right of the player's label, on its row) grows 1.35 times or more
// (1.50 to 1.54 measured); an upright third card makes it 1.13 to 1.16 times.
// With reduced motion the hand is settled 0.12 s after the press and the chips are put away at once, so only the result and the end are checked.
//
// Usage: node tools/playtest/blackjack-double.cjs [--shots DIR]      (about 70 seconds; exit 1 on a problem)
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
  { name: 'a double that wins', force: 626, press: 'Double', says: /you win/i, win: true },
  { name: 'a double that loses', force: 315, press: 'Double', says: /dealer wins/i, win: false },
  { name: 'the same deal without the double', force: 626, press: 'Stand', says: /you win/i, win: true },
  { name: 'a double that wins on a phone', force: 626, press: 'Double', says: /you win/i, win: true, w: 390, h: 844, dpr: 2 },
  { name: 'a double with reduced motion', force: 626, press: 'Double', says: /you win/i, win: true, reduced: true },
];
const WINDOW = [750, 1000]; // ms after the result line: the payouts lie still (0.67 to 1.19 s after a double, 0.52 to 1.04 s otherwise)
const CROSSWISE_MIN = 1.35; // the hand's drawn width after a double against before: 1.50 to 1.54 with the card laid across it, 1.13 to 1.16 with an upright card (measured)
const SHARE = [0.55, 1.6]; // a second stack's drawn pixels against the bet's own (the same chips, a little nearer or farther from the lamp)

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
      await page.waitForTimeout(2000); // the bet's chips have dropped into the circle
      // the bet's box, then a recorder: each frame, the drawn pixels in the bet's box (B) and in L, R and LL, and the result line
      const bet = await page.evaluate(() => {
        const felt = document.querySelector('.felt.is3d');
        const gl = felt.querySelector('.bj3d canvas');
        const box = felt.getBoundingClientRect();
        const W = Math.round(box.width); const H = Math.round(box.height);
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true });
        const grab = () => { g.clearRect(0, 0, W, H); g.drawImage(gl, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
        const d = grab();
        let x0 = W; let x1 = -1; let y0 = H; let y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        const w = x1 - x0 + 1; const h = y1 - y0 + 1; const cx = (x0 + x1) / 2;
        const band = [Math.max(0, Math.round(y0 - 0.5 * h)), Math.min(H, Math.round(y1 + 0.5 * h))];
        const cols = { B: [x0 - 2, x1 + 3], L: [cx - 2.88 * w, cx - 1.38 * w], R: [cx + 1.38 * w, cx + 2.88 * w], LL: [cx - 5.0 * w, cx - 3.5 * w] };
        for (const k of Object.keys(cols)) cols[k] = [Math.max(0, Math.round(cols[k][0])), Math.min(W, Math.round(cols[k][1]))];
        // the player's hand: what is drawn right of its label's pin, on its row (above the chips)
        const cs = getComputedStyle(felt);
        const hx = Math.round((parseFloat(cs.getPropertyValue('--bj-player-x')) / 100) * W);
        const hy = (parseFloat(cs.getPropertyValue('--bj-player-y')) / 100) * H;
        const hand = [hx, Math.min(W, hx + Math.round(0.45 * W)), Math.max(0, Math.round(hy - 0.13 * H)), Math.min(H, Math.round(hy + 0.1 * H))];
        const rows = [];
        window.__rows = rows;
        const tick = () => {
          const p = grab();
          const row = { t: performance.now(), said: felt.querySelector('.bj-message')?.textContent || '' };
          let hx0 = W; let hx1 = -1;
          for (let y = hand[2]; y < hand[3]; y++) for (let x = hand[0]; x < hand[1]; x++) if (p[(y * W + x) * 4 + 3] > 200) { if (x < hx0) hx0 = x; if (x > hx1) hx1 = x; }
          row.hand = hx1 < 0 ? 0 : hx1 - hx0 + 1;
          for (const k of Object.keys(cols)) { let n = 0; for (let y = band[0]; y < band[1]; y++) for (let x = cols[k][0]; x < cols[k][1]; x++) if (p[(y * W + x) * 4 + 3] > 200) n++; row[k] = n; }
          rows.push(row);
          if (rows.length < 4000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        return { w, h, x0, y0, stage: [W, H], cols };
      });
      if (!bet) throw new Error('no bet is drawn in the circle before the deal');
      await page.locator('button', { hasText: /^Deal$/ }).click();
      await page.waitForFunction(() => /hit, stand/i.test(document.querySelector('.felt.is3d .bj-message')?.textContent || ''), null, { timeout: 20000 });
      await page.waitForTimeout(300);
      const mark = await page.evaluate(() => window.__rows.length);
      await page.locator('button', { hasText: new RegExp('^' + c.press + '$') }).click();
      await page.waitForFunction((re) => new RegExp(re, 'i').test(document.querySelector('.felt.is3d .bj-message')?.textContent || ''), c.says.source, { timeout: 20000 });
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await page.waitForTimeout(300);
        fs.writeFileSync(path.join(SHOTS, `${c.name.replace(/ /g, '-')}.png`), await page.locator('.felt.is3d').first().screenshot());
      }
      await page.waitForTimeout(3600);
      const rows = await page.evaluate(() => window.__rows);
      const b0 = rows[0].B;
      const first = rows.findIndex((r) => c.says.test(r.said));
      const played = rows.slice(mark, first); // from the press to the result line
      const tail = played.slice(Math.floor(played.length / 2)); // its second half: the double's stack has stopped
      const lMid = tail.length ? Math.min(...tail.map((r) => r.L)) : NaN;
      const lMax = played.length ? Math.max(...played.map((r) => r.L)) : NaN;
      const late = rows.filter((r, i) => i >= first && r.t - rows[first].t >= WINDOW[0] && r.t - rows[first].t <= WINDOW[1]);
      const rLate = late.length ? Math.min(...late.map((r) => r.R)) : NaN;
      const llLate = late.length ? Math.min(...late.map((r) => r.LL)) : NaN;
      const end = rows[rows.length - 1];
      const near = (n) => n >= SHARE[0] * b0 && n <= SHARE[1] * b0;
      // the hand's drawn width: two cards at the press, three (or still two, after Stand) in the last frame before the result line
      const w2 = rows[Math.max(0, mark - 1)].hand;
      const w3 = first > 0 ? rows[first - 1].hand : NaN;
      const grew = w3 / w2;
      if (c.press === 'Double' ? !(grew >= CROSSWISE_MIN) : Math.abs(grew - 1) > 0.05) fail(`the hand was ${w2} px wide before ${c.press} and ${w3} px after (${grew.toFixed(2)} times; ${c.press === 'Double' ? 'a card laid across it makes it ' + CROSSWISE_MIN + ' times or more, an upright one about 1.15' : 'expected no change'})`);
      if (!c.says.test(end.said)) fail(`the line read "${end.said}"`);
      if (first < 0 || !played.length) fail('no frame between the press and the result');
      if (c.reduced) {
        // the hand is settled 0.12 s after the press and the chips are put away at once: too short to read; the result and the end are checked
      } else if (c.press === 'Double') {
        if (!near(lMid)) fail(`after Double, ${lMid} px were drawn left of the bet (the bet itself is ${b0} px; expected a stack like it)`);
      } else if (lMax > 0) fail(`without a double, ${lMax} px were drawn left of the bet`);
      if (!c.reduced) {
        if (!late.length) fail(`no frame ${WINDOW[0]} to ${WINDOW[1]} ms after the result line`);
        else if (c.win) {
          if (!near(rLate)) fail(`the bet's payout: ${rLate} px right of the bet (the bet itself is ${b0} px)`);
          if (c.press === 'Double' ? !near(llLate) : llLate > 0) fail(`the double's payout: ${llLate} px left of the double (${c.press === 'Double' ? 'expected a stack like the bet\'s ' + b0 + ' px' : 'expected none'})`);
        } else if (rLate > 0 || llLate > 0) fail(`a loss was paid: ${rLate} px right of the bet, ${llLate} px left of the double`);
      }
      if (end.L > 0 || end.R > 0 || end.LL > 0) fail(`at the end ${end.L}, ${end.R} and ${end.LL} px were still drawn left of the bet, right of it and left of the double`);
      if (!(end.B > 0)) fail('at the end no bet was in the circle');
      if (errs.length) fail('page error: ' + errs[0]);
      console.log(`${c.name}: "${end.said.trim()}", the bet ${b0} px (${bet.w} by ${bet.h} on a ${bet.stage[0]} px stage); after ${c.press}: ${lMid} px left of it; ${WINDOW[0]} to ${WINDOW[1]} ms after the line (${late.length} frames): ${rLate} px right of the bet, ${llLate} px left of the double; at the end ${end.L}, ${end.R}, ${end.LL} and the bet ${end.B}; the hand ${w2} px wide before, ${w3} after (${grew.toFixed(2)} times)`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await context.close();
  }
  await browser.close();
  server.close();
  if (fails.length) { console.log('BLACKJACK DOUBLE: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('BLACKJACK DOUBLE: clean (' + CASES.length + ' deals)');
});
