// Dice Roll's rendered stage (casino, 2026-12-24): a gilded cube tumbles while the number counts, the result window is gilded, and
// PAYOUT ON WIN keeps its value level with MULTIPLIER and PROFIT ON WIN: the labels reserve two lines, and a label never overflows its cell.
//
// It proves, on #/dice and #/boostdice (Boost Dice mounts the same table) at 320 by 568 and 390 by 844 px:
//   - the cube is there with six faces and is still at rest;
//   - a roll sets .rolling on the cube, the cube settles at the end and carries win or lose;
//   - each stat label is one line (its visible text: PAYOUT ON WIN at 390, PAYOUT at 320 and below, REVIEW.md:123), its text fits its
//     stat cell, and the three values share one top edge;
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
    for (const [route, w, hgt] of [['#/dice', 320, 568], ['#/dice', 390, 844], ['#/boostdice', 320, 568], ['#/boostdice', 390, 844]]) {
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
          const lineTops = new Set([...r.getClientRects()].map((x) => Math.round(x.top)));
          // the label's text must fit inside its stat cell's content box (borders and padding taken off)
          const cs = getComputedStyle(st);
          const box = st.getBoundingClientRect();
          const inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
          const textW = r.getBoundingClientRect().width;
          return { text: label.innerText.trim(), lines: lineTops.size, valueTop: Math.round(value.getBoundingClientRect().top), textW: Math.round(textW * 10) / 10, inner: Math.round(inner * 10) / 10 };
        });
      });
      // at 390 the label reads PAYOUT ON WIN; at 320 (max-width 340px) it reads PAYOUT, and either is one line (REVIEW.md:123)
      const payoutText = w <= 340 ? 'PAYOUT' : 'PAYOUT ON WIN';
      const payout = labels.find((l) => l.text === payoutText);
      check(!!payout && payout.lines === 1, `${tag}: ${payoutText} is one line (${payout ? payout.lines : 'missing'})`);
      check(!!payout && payout.textW <= payout.inner, `${tag}: ${payoutText} fits its stat cell (text ${payout ? payout.textW : 'missing'}px, cell ${payout ? payout.inner : 'missing'}px)`);
      for (const l of labels) check(l.textW <= l.inner, `${tag}: ${l.text} fits its stat cell (text ${l.textW}px, cell ${l.inner}px)`);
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
