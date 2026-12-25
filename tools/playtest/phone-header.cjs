// The phone header is one row: the brand, the balance, sound and "Your numbers" share it at 320 to 560 px wide, where "Your numbers" is
// a 44 px icon button that keeps its name. Above 560 px it shows its words. The balance is set to a large value for the widest row.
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
    for (const width of [320, 340, 360, 375, 381, 389, 390, 430, 560, 700, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.on('pageerror', (e) => bad.push(`${width}: ${e.message}`));
      await page.addInitScript(() => localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 8888888 })));
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const btn = page.getByRole('button', { name: 'Your numbers', exact: true });
      if ((await btn.count()) !== 1) { bad.push(`${width}: no single button named "Your numbers"`); await page.close(); continue; }
      const m = await page.evaluate(() => {
        const box = (sel) => document.querySelector(sel).getBoundingClientRect();
        const parts = ['.topbar .brand', '.topbar .pill.coin', '.topbar .sound-btn', '.topbar .sound-more', '.topbar .numbers-btn'].map((sel) => ({ sel, r: box(sel) }));
        const mids = parts.map((p) => p.r.top + p.r.height / 2);
        const overlap = [];
        parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom && b.r.top < a.r.bottom) overlap.push(`${a.sel} over ${b.sel}`); }));
        const n = box('.topbar .numbers-btn');
        const label = document.querySelector('.numbers-btn .numbers-label');
        return {
          spread: Math.max(...mids) - Math.min(...mids), overlap, w: n.width, h: n.height, right: n.right,
          left: Math.min(...parts.map((p) => p.r.left)), barH: box('.topbar').height,
          scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          labelW: label ? label.getBoundingClientRect().width : null,
        };
      });
      if (width <= 560) {
        if (m.spread > 6) bad.push(`${width}: header is on more than one row (${m.spread.toFixed(0)} px apart)`);
        if (m.barH > 70) bad.push(`${width}: header is ${m.barH.toFixed(0)} px tall`);
        if (m.overlap.length) bad.push(`${width}: ${m.overlap.join(', ')}`);
        if (m.w < 44 || m.h < 44) bad.push(`${width}: Your numbers target is ${m.w.toFixed(0)}x${m.h.toFixed(0)}`);
        if (m.right > width || m.left < 0 || m.scroll > 0) bad.push(`${width}: header spills (left ${m.left}, right ${m.right}, scroll ${m.scroll})`);
        if (!(m.labelW <= 1)) bad.push(`${width}: the words show (label ${m.labelW} px)`);
        await page.locator('.sound-more').click();
        const gap = await page.evaluate(() => document.querySelector('.snd-panel').getBoundingClientRect().top - document.querySelector('.topbar').getBoundingClientRect().bottom);
        if (gap < -1 || gap > 16) bad.push(`${width}: the sound panel opens ${gap.toFixed(0)} px from the header`);
        await page.locator('.sound-more').click();
      } else if (!(m.labelW > 40)) bad.push(`${width}: the words are missing (label ${m.labelW})`);
      await btn.click();
      if ((await page.getByRole('dialog').count()) < 1) bad.push(`${width}: the Your numbers dialog did not open`);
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
