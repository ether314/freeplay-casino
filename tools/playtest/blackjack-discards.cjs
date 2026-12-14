// Blackjack's discards on the rendered table (art lane, 2026-12-14). When the next hand is dealt, the last hand's cards turn face down on the
// way to the discard holder and land on a small pile there (js/bj3d.js, clearHands()). The pile holds one hand's cards only: the game deals
// every hand from a fresh shoe and says so, so the pile must not grow hand after hand.
//
// The random draws are forced (every crypto.getRandomValues draw is one value, set per hand), which fixes each shuffle:
//   619  deals 9♣ J♣ against 10♣ 2♠ 4♠ 6♠: six cards, a win after Stand.
//   13   deals A♥ Q♣ against K♣ J♣: four cards, a natural.
// Read from the scene's own canvas (the cards and chips drawn over the table's picture), in the part of the stage left of the dealer's hand,
// where only the holder is: the share of the stage drawn there, and its colour (a card back is red, a face is cream).
//   before the first hand, and after it (its cards still lie on the cloth): nothing is drawn there;
//   once the second hand is dealt: the stage carries data-discards="6", the pile is drawn there and it is red; it is still there at the result;
//   once the third hand is dealt: data-discards="4" (the second hand's four cards, not ten).
// The same with reduced motion (the cards go straight to the pile), and on a phone, where the holder is at the stage's left edge.
// At each size, and at three more (a short desktop window, a small phone, a sideways phone), the dealer's label must not lie over the pile: the
// pile's pixels inside the label's box are counted on the scene's canvas.
//
// Usage: node tools/playtest/blackjack-discards.cjs [--shots DIR]      (about two minutes; exit 1 on a problem)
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
  { name: 'desktop', w: 1280, h: 900, dpr: 1, min: 0.6 },
  { name: 'desktop with reduced motion', w: 1280, h: 900, dpr: 1, min: 0.6, reduced: true },
  { name: 'phone', w: 390, h: 844, dpr: 2, min: 0.6 },
  // two hands each: the pile and the dealer's label at the other stage sizes
  { name: 'short desktop window', w: 1280, h: 620, dpr: 1, min: 0.6, hands: 2 },
  { name: 'small phone', w: 320, h: 568, dpr: 2, min: 0.6, hands: 2 },
  { name: 'sideways phone', w: 844, h: 390, dpr: 2, min: 0.6, hands: 2 },
];
const UNDER_MAX = 4; // CSS pixels of the pile under the dealer's label (it was 1,600 on a desktop with the word in the label)
const EMPTY_MAX = 0.02; // percent of the stage: nothing is drawn beside the dealer's hand
const RED_MIN = 40; // a card back's red over its green, in levels (a face is cream: under 10)
const RESULT = /win|lose|push|bust|blackjack/i;

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [];
  for (const c of CASES) {
    const fail = (m) => { fails.push(`${c.name}: ${m}`); };
    const context = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: c.dpr, reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript(() => {
      window.__force = 619;
      crypto.getRandomValues = (buf) => { buf.fill(window.__force); return buf; };
      // keep each WebGL canvas's last frame, so the page can read the scene's canvas at any time
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, attrs) { return real.call(this, type, /webgl/.test(type) ? { ...(attrs || {}), preserveDrawingBuffer: true } : attrs); };
    });
    const page = await context.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    try {
      await page.goto(`http://127.0.0.1:${port}/#/blackjack`);
      await page.waitForSelector('.felt.is3d .bj3d canvas', { timeout: 30000 });
      await page.waitForTimeout(1500);
      // the part of the scene's canvas left of the dealer's hand (its label is pinned just left of the first card), read on a small copy
      const read = () => page.evaluate(() => {
        const felt = document.querySelector('.felt.is3d');
        const gl = felt.querySelector('.bj3d canvas');
        const share = parseFloat(getComputedStyle(felt).getPropertyValue('--bj-dealer-x')) / 100 - 0.03;
        const W = 240; const H = Math.round((240 * gl.height) / gl.width);
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(gl, 0, 0, W, H);
        const d = g.getImageData(0, 0, Math.max(1, Math.round(W * share)), H).data;
        let n = 0; let r = 0; let gr = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; r += d[i]; gr += d[i + 1]; }
        // the pile under the dealer's label: the scene's canvas at one pixel per CSS pixel, counted inside the label's box
        const box = felt.getBoundingClientRect();
        const lab = felt.querySelector('.hand-dealer .hand-label');
        const l = lab.getBoundingClientRect();
        let under = 0;
        if (getComputedStyle(lab).visibility !== 'hidden' && l.width > 0) {
          const full = document.createElement('canvas');
          full.width = Math.round(box.width); full.height = Math.round(box.height);
          const fg = full.getContext('2d', { willReadFrequently: true });
          fg.drawImage(gl, 0, 0, full.width, full.height);
          const x0 = Math.max(0, Math.floor(l.left - box.left)); const y0 = Math.max(0, Math.floor(l.top - box.top));
          const p = fg.getImageData(x0, y0, Math.max(1, Math.ceil(l.width)), Math.max(1, Math.ceil(l.height))).data;
          for (let i = 3; i < p.length; i += 4) if (p[i] > 200) under++;
        }
        return { cover: (100 * n) / (W * H), red: n ? (r - gr) / n : 0, discards: felt.querySelector('.bj3d').dataset.discards || '', share, under, label: lab.textContent.trim(), labelW: Math.round(l.width), stageW: Math.round(box.width) };
      });
      const hand = async (force, stand) => {
        await page.evaluate((v) => { window.__force = v; }, force);
        await page.locator('button', { hasText: /^Deal$/ }).click();
        await page.waitForTimeout(1900); // the discards have landed (0.6 seconds for six cards) and the first cards are out
        const dealt = await read();
        if (stand) await page.locator('button', { hasText: /^Stand$/ }).click({ timeout: 15000 });
        await page.waitForFunction((re) => new RegExp(re, 'i').test(document.querySelector('.felt.is3d .bj-message')?.textContent || ''), RESULT.source, { timeout: 20000 });
        await page.waitForTimeout(3200); // the chips are paid and put away
        return { dealt, after: await read() };
      };
      const start = await read();
      if (start.cover > EMPTY_MAX || start.discards) fail(`before the first hand the holder read ${start.cover.toFixed(2)}% of the stage, data-discards "${start.discards}"`);
      const one = await hand(619, true);
      if (one.dealt.cover > EMPTY_MAX || one.after.cover > EMPTY_MAX) fail(`during the first hand the holder read ${one.dealt.cover.toFixed(2)}% and ${one.after.cover.toFixed(2)}% of the stage (its cards are on the cloth)`);
      if (one.after.discards) fail(`after the first hand data-discards was "${one.after.discards}"`);
      let strip = null;
      if (SHOTS && !c.reduced) {
        // the flight, as eight frames of the stage's left half taken from the scene's canvas, 80 ms apart, starting with the Deal
        strip = page.evaluate(() => new Promise((resolve) => {
          const gl = document.querySelector('.felt.is3d .bj3d canvas');
          const fw = 300; const fh = Math.round((300 * gl.height * 0.6) / (gl.width * 0.55));
          const cv = document.createElement('canvas');
          cv.width = fw * 8; cv.height = fh;
          const g = cv.getContext('2d');
          g.fillStyle = '#1d6b4a';
          g.fillRect(0, 0, cv.width, cv.height);
          let n = 0;
          const btn = [...document.querySelectorAll('button')].find((b) => /^Deal$/.test(b.textContent.trim()));
          const t0 = performance.now();
          const tick = () => {
            if (performance.now() - t0 >= n * 80) { g.drawImage(gl, 0, gl.height * 0.05, gl.width * 0.55, gl.height * 0.6, n * fw, 0, fw, fh); n++; }
            if (n < 8) requestAnimationFrame(tick); else resolve(cv.toDataURL('image/png'));
          };
          btn.addEventListener('click', () => requestAnimationFrame(tick), { once: true });
        }));
      }
      const two = await hand(13, false);
      if (strip) {
        fs.mkdirSync(SHOTS, { recursive: true });
        fs.writeFileSync(path.join(SHOTS, `${c.name}-flight.png`), Buffer.from((await strip).split(',')[1], 'base64'));
        fs.writeFileSync(path.join(SHOTS, `${c.name}-pile.png`), await page.locator('.felt.is3d').first().screenshot());
      }
      for (const [when, m] of [['once the second hand was dealt', two.dealt], ['at the second hand\'s result', two.after]]) {
        if (m.discards !== '6') fail(`${when} data-discards was "${m.discards}" (the first hand had six cards)`);
        if (!(m.cover >= c.min)) fail(`${when} the holder read ${m.cover.toFixed(2)}% of the stage (expected ${c.min}% or more: the pile)`);
        if (!(m.red >= RED_MIN)) fail(`${when} the pile's red over green was ${m.red.toFixed(0)} levels (expected ${RED_MIN} or more: face down)`);
      }
      for (const [when, m] of [['once the second hand was dealt', two.dealt], ['at the second hand\'s result', two.after]]) {
        if (m.under > UNDER_MAX) fail(`${when} the dealer's label ("${m.label}", ${m.labelW} px wide on a ${m.stageW} px stage) lay over ${m.under} px of the pile (expected ${UNDER_MAX} or fewer)`);
      }
      if (c.hands === 2) {
        if (errs.length) fail('page error: ' + errs[0]);
        console.log(`${c.name} (${two.dealt.stageW} px stage): hand two dealt: data-discards ${two.dealt.discards}, ${two.dealt.cover.toFixed(2)}% drawn, red over green ${two.dealt.red.toFixed(0)}; under the dealer's label (${two.dealt.labelW} px wide): ${two.dealt.under} px of the pile, ${two.after.under} at the result`);
        await context.close();
        continue;
      }
      const three = await hand(619, true);
      if (three.dealt.discards !== '4') fail(`once the third hand was dealt data-discards was "${three.dealt.discards}" (the second hand had four cards, and the pile holds one hand)`);
      if (!(three.dealt.cover >= c.min)) fail(`once the third hand was dealt the holder read ${three.dealt.cover.toFixed(2)}% of the stage`);
      if (three.dealt.cover > two.dealt.cover * 1.25) fail(`the pile grew: ${two.dealt.cover.toFixed(2)}% of the stage with six cards, ${three.dealt.cover.toFixed(2)}% with four`);
      if (errs.length) fail('page error: ' + errs[0]);
      console.log(`${c.name}: left of the dealer's hand (${(two.dealt.share * 100).toFixed(0)}% of the stage's width): ${start.cover.toFixed(2)}% drawn before, ${one.after.cover.toFixed(2)}% after hand one; hand two dealt: data-discards ${two.dealt.discards}, ${two.dealt.cover.toFixed(2)}% drawn, red over green ${two.dealt.red.toFixed(0)}; at its result ${two.after.cover.toFixed(2)}%; hand three dealt: data-discards ${three.dealt.discards}, ${three.dealt.cover.toFixed(2)}%; under the dealer's label (${two.dealt.labelW} px wide): ${two.dealt.under} px of the pile`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await context.close();
  }
  await browser.close();
  server.close();
  if (fails.length) { console.log('BLACKJACK DISCARDS: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('BLACKJACK DISCARDS: clean (' + CASES.length + ' stages)');
});
