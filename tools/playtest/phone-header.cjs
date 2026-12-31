// The phone header is one row: the brand, the balance, sound and "Your numbers" share it at 320 to 560 px wide, where "Your numbers" is
// a 44 px icon button that keeps its name. Above 560 px it shows its words and no icon. Phones run with balances from 88,888.88 to
// 10,000,000.00; a balance past that may wrap the header, and the sound panel must still leave "Your numbers" uncovered.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/phone-header.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const bad = [];
  try {
    const widths = [320, 335, 336, 340, 360, 375, 381, 389, 390, 393, 412, 429, 430, 480, 560, 700, 1280];
    const cents = [8888888, 9999999, 10000000, 88888888, 888888888, 1000000000];
    // the last case is the largest balance the store keeps (js/store.js), which does force two rows at 320
    const cases = widths.flatMap((w) => (w <= 560 ? cents : cents.slice(0, 1)).map((c) => [w, c, true])).concat([[320, 1e12, false]]);
    for (const [width, balance, oneRow] of cases) {
      const at = `${width} at ${balance / 100}`;
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.on('pageerror', (e) => bad.push(`${at}: ${e.message}`));
      await page.addInitScript((b) => localStorage.setItem('freeplay.v1', JSON.stringify({ balance: b })), balance);
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const btn = page.getByRole('button', { name: 'Your numbers', exact: true });
      if ((await btn.count()) !== 1) { bad.push(`${at}: no single button named "Your numbers"`); await page.close(); continue; }
      const m = await page.evaluate(() => {
        const box = (sel) => document.querySelector(sel).getBoundingClientRect();
        const parts = ['.topbar .brand', '.topbar .pill.coin', '.topbar .sound-btn', '.topbar .sound-more', '.topbar .numbers-btn'].map((sel) => ({ sel, r: box(sel) }));
        const mids = parts.map((p) => p.r.top + p.r.height / 2);
        const overlap = [];
        parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom && b.r.top < a.r.bottom) overlap.push(`${a.sel} over ${b.sel}`); }));
        const n = box('.topbar .numbers-btn');
        const label = document.querySelector('.numbers-btn .numbers-label');
        const ico = document.querySelector('.numbers-btn .numbers-ico');
        const path = ico && ico.querySelector('path');
        const size = (el) => { const r = el ? el.getBoundingClientRect() : { width: 0, height: 0 }; return [r.width, r.height]; };
        return {
          spread: Math.max(...mids) - Math.min(...mids), overlap, w: n.width, h: n.height, right: n.right,
          left: Math.min(...parts.map((p) => p.r.left)), barH: box('.topbar').height,
          scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          labelW: label ? label.getBoundingClientRect().width : null,
          ico: size(ico), path: size(path), shown: document.querySelector('.bal-num').textContent,
        };
      });
      if (Number(m.shown.replace(/[^0-9]/g, '')) !== balance) bad.push(`${at}: the balance shows ${m.shown}`);
      if (width <= 560) {
        if (m.ico.some((v) => Math.abs(v - 22) > 1) || m.path.some((v) => !(v > 8))) bad.push(`${at}: the icon is ${m.ico}, its path ${m.path}`);
        if (oneRow) {
        if (m.spread > 6) bad.push(`${at}: header is on more than one row (${m.spread.toFixed(0)} px apart)`);
        if (m.barH > 70) bad.push(`${at}: header is ${m.barH.toFixed(0)} px tall`);
        if (m.overlap.length) bad.push(`${at}: ${m.overlap.join(', ')}`);
        if (m.w < 44 || m.h < 44) bad.push(`${at}: Your numbers target is ${m.w.toFixed(0)}x${m.h.toFixed(0)}`);
        if (m.right > width || m.left < 0 || m.scroll > 0) bad.push(`${at}: header spills (left ${m.left}, right ${m.right}, scroll ${m.scroll})`);
        } else if (m.spread <= 6) bad.push(`${at}: meant to force two rows, but the header is one`);
        if (m.labelW === null || m.labelW > 1) bad.push(`${at}: the words show or are gone (label ${m.labelW} px)`);
        // from 390 px the header keeps the 16 px phone gutter tools/ui/audit.cjs asks for (1.5 px of rounding, as there); narrower phones give up half of it to fit one row
        if (width >= 390 && (m.left < 14.5 || m.right > width - 14.5)) bad.push(`${at}: header passes the 16 px gutter (left ${m.left.toFixed(0)}, right ${(width - m.right).toFixed(0)} from the edge)`);
        await page.locator('.sound-more').click();
        const gap = await page.evaluate(() => document.querySelector('.snd-panel').getBoundingClientRect().top - document.querySelector('.topbar').getBoundingClientRect().bottom);
        if (gap < -1 || gap > 16) bad.push(`${at}: the sound panel opens ${gap.toFixed(0)} px from the header`);
        const covered = await page.evaluate(() => {
          const n = document.querySelector('.numbers-btn');
          const r = n.getBoundingClientRect();
          return !n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        });
        if (covered) bad.push(`${at}: the sound panel covers Your numbers`);
        await page.locator('.sound-more').click();
      } else {
        if (!(m.labelW > 40)) bad.push(`${at}: the words are missing (label ${m.labelW})`);
        if (m.ico.some((v) => v > 0)) bad.push(`${at}: the phone icon shows`);
      }
      await btn.click();
      if ((await page.getByRole('dialog').count()) < 1) bad.push(`${at}: the Your numbers dialog did not open`);
      await page.close();
    }
  } catch (e) {
    bad.push(`fatal: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'passed: phone header is one row, Your numbers is a named 44 px control');
  if (bad.length) process.exitCode = 1;
});
