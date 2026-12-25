// Dice Roll's rendered stage (casino, 2026-12-24): a gilded cube tumbles while the number counts, the result window is gilded, and
// PAYOUT ON WIN keeps its value level with MULTIPLIER and PROFIT ON WIN: the labels reserve two lines, and a label never overflows its cell.
//
// It proves, on #/dice and #/boostdice (Boost Dice mounts the same table) at 320, 341, 359, 360, 375 and 390 px wide:
//   - the cube is there with six faces and is still at rest;
//   - a roll sets .rolling on the cube, the cube settles at the end and carries win or lose;
//   - the PAYOUT label is one line at every width measured (PAYOUT ON WIN from 360 px, PAYOUT below that: REVIEW.md:123), its text
//     fits its stat cell, and the three values share one top edge;
//   - PROFIT is one line below 360 px (PROFIT ON WIN from 360 px, the same rule as PAYOUT); PROFIT ON WIN from 360 px and MULTIPLIER are
//     checked for fitting their cells only; a line count above one is printed as KNOWN, not asserted;
//   - the page does not scroll sideways.
//
// Usage: node tools/playtest/dice-stage.cjs   (run from the repo root; needs Playwright with Chromium; about twenty seconds). Exit 0 when every check holds.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});

const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
// an open deviation from REVIEW.md: printed on every run, never counted as a pass or a failure
const known = (what) => console.log(`KNOWN ${what}`);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const shots = [[320, 568], [341, 568], [359, 640], [360, 640], [375, 667], [390, 844]];
    for (const [route, [w, hgt]] of [...shots.map((s) => ['#/dice', s]), ...shots.map((s) => ['#/boostdice', s])]) {
      const tag = `${route.slice(2)} ${w}px`;
      const page = await browser.newPage({ viewport: { width: w, height: hgt } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message || e)));
      await page.goto(base + route, { waitUntil: 'load' });
      await page.waitForSelector('.dice-cube', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);

      const cube = await page.evaluate(() => {
        const c = document.querySelector('.dice-cube');
        return c ? { faces: c.querySelectorAll('.dice-cube-face').length, rolling: c.classList.contains('rolling') } : null;
      });
      check(!!cube && cube.faces === 6 && !cube.rolling, `${tag}: a cube with six faces, at rest`);

      const labels = await page.evaluate(() => {
        const stats = [...document.querySelectorAll('.game.dice .dice-stat')];
        return stats.map((st) => {
          const label = st.querySelector('.label');
          // the visible text: a label may hold a wide and a narrow span, and innerText skips the hidden one
          const value = st.querySelector('strong');
          const r = document.createRange();
          r.selectNodeContents(label);
          // a line is a cluster of rect tops: a span's box and its text can differ by a subpixel on one line, so tops closer than half a line are one line
          const lineH = parseFloat(getComputedStyle(label).lineHeight) || 14;
          const tops = [...r.getClientRects()].map((x) => x.top).sort((a, b) => a - b);
          let lineCount = 0; let lastTop = -Infinity;
          for (const t of tops) if (t - lastTop > lineH / 2) { lineCount++; lastTop = t; }
          // the label's text must fit inside its stat cell's content box (borders and padding taken off)
          const cs = getComputedStyle(st);
          const box = st.getBoundingClientRect();
          const inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
          const textW = r.getBoundingClientRect().width;
          return { text: label.innerText.trim(), lines: lineCount, valueTop: Math.round(value.getBoundingClientRect().top), textW: Math.round(textW * 10) / 10, inner: Math.round(inner * 10) / 10 };
        });
      });
      // the PAYOUT label reads PAYOUT ON WIN from 360 px and PAYOUT below it (the long label wraps in its cell before 360 px)
      const payoutText = w < 360 ? 'PAYOUT' : 'PAYOUT ON WIN';
      const payout = labels.find((l) => l.text.startsWith('PAYOUT'));
      check(!!payout && payout.text === payoutText, `${tag}: the PAYOUT label reads ${payoutText} (reads "${payout ? payout.text : 'missing'}")`);
      check(!!payout && payout.lines === 1, `${tag}: PAYOUT is one line (${payout ? payout.lines : '?'} lines)`);
      check(!!payout && payout.textW <= payout.inner, `${tag}: ${payoutText} fits its stat cell (text ${payout ? payout.textW : 'missing'}px, cell ${payout ? payout.inner : 'missing'}px)`);
      // PROFIT ON WIN reads PROFIT below 360 px, the same rule as PAYOUT (casino item: 320 px one line); from 360 px it keeps its wording
      if (w < 360) {
        const profit = labels.find((l) => l.text.startsWith('PROFIT'));
        // the wording and the line count are separate checks: at 359 px base already fits PROFIT ON WIN on one line, so only the wording differs there; at 320 and 341 px base wraps to two lines, so both the wording and the line count fail
        check(!!profit && profit.text === 'PROFIT', `${tag}: the PROFIT label reads PROFIT below 360 px (reads "${profit ? profit.text : 'missing'}")`);
        check(!!profit && profit.lines === 1, `${tag}: PROFIT is one line (${profit ? profit.lines : '?'} lines)`);
      }
      for (const l of labels) check(l.textW <= l.inner, `${tag}: ${l.text} fits its stat cell (text ${l.textW}px, cell ${l.inner}px)`);
      for (const l of labels) if (l !== payout && l.lines > 1) known(`${tag}: ${l.text} is ${l.lines} lines (outside this item; REVIEW.md:123 covers the labels)`);
      const tops = labels.map((l) => l.valueTop);
      check(tops.length === 3 && Math.max(...tops) - Math.min(...tops) <= 1, `${tag}: the three values share a top edge (${tops.join(', ')})`);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(overflow <= 0, `${tag}: no sideways scroll (${overflow}px)`);

      // a roll: one chip, then Roll. The cube must tumble, then settle with the result.
      await page.click('.dice-chips .chip');
      await page.click('.game.dice .btn.big');
      await page.waitForTimeout(120);
      const during = await page.evaluate(() => document.querySelector('.dice-cube').classList.contains('rolling'));
      check(during, `${tag}: the cube tumbles while the roll counts`);
      await page.waitForFunction(() => !document.querySelector('.dice-cube').classList.contains('rolling'), null, { timeout: 4000 }).catch(() => {});
      const after = await page.evaluate(() => {
        const c = document.querySelector('.dice-cube');
        return { rolling: c.classList.contains('rolling'), result: c.classList.contains('win') || c.classList.contains('lose') };
      });
      check(!after.rolling && after.result, `${tag}: the cube settles and carries the result`);
      check(errors.length === 0, `${tag}: no page errors${errors.length ? ' (' + errors[0] + ')' : ''}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (fails.length) { console.log(`${fails.length} check(s) failed`); process.exitCode = 1; } else console.log('all dice-stage checks hold');
});
