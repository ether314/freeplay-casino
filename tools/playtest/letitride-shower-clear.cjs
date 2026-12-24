// Let It Ride's win coin shower keeps off the result line and the balance (casino-letitride-win-shower). The check plays rounds at
// 390 x 844 px (2x) until one wins, then reads the shower canvas right after the result line changes. The canvas must exist (the
// coins still fly) and must not overlap the result line or the balance pill. On base the shower is a full-window canvas, so it fails.
//
// Usage: node tools/playtest/letitride-shower-clear.cjs [route]     (run from the repo root; needs Playwright with Chromium)
//        route defaults to #/letitride; pass #/letitride-boost for the Boost table. Exit 0 when the check passes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

const overlaps = (a, b) => !(a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const route = process.argv[2] || '#/letitride';
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const ride = page.getByRole('button', { name: 'Ride', exact: true }).first();
    let won = null;
    for (let round = 0; round < 40 && !won; round++) {
      await page.locator('button.chip').first().click();
      await page.waitForTimeout(150);
      await page.getByRole('button', { name: 'Deal', exact: true }).first().click();
      await page.waitForFunction(() => {
        const m = document.querySelector('.dice-message');
        return m && /ride or withdraw/.test(m.textContent || '');
      }, null, { timeout: 15000 });
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(600);
        const asking = await page.evaluate(() => /ride or withdraw/.test((document.querySelector('.dice-message') || {}).textContent || ''));
        if (!asking) break;
        await ride.waitFor({ state: 'visible' });
        await ride.click();
      }
      // the result line is set in the same task as the shower, so the canvas is read as soon as the line changes
      const r = await page.waitForFunction(() => {
        const m = document.querySelector('.dice-message');
        if (!m || /ride or withdraw|Dealing|Riding/.test(m.textContent || '')) return null;
        if (!/You win/.test(m.textContent || '')) return 'lose';
        const rect = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
        const canvas = document.querySelector('.fx-canvas');
        const bal = document.querySelector('.bal-num')?.closest('.pill');
        return { text: m.textContent.trim(), msg: rect(m), bal: bal ? rect(bal) : null, canvas: canvas ? rect(canvas) : null };
      }, null, { timeout: 20000, polling: 'raf' });
      const v = await r.jsonValue();
      if (v === 'lose') {
        await page.waitForTimeout(1500);
        continue;
      }
      won = v;
    }
    if (!won) throw new Error('no win in 40 rounds');
    console.log(`result line: "${won.text}"`);
    if (!won.canvas) throw new Error('no coin shower canvas at the win');
    console.log(`canvas top ${won.canvas.top.toFixed(0)} bottom ${won.canvas.bottom.toFixed(0)}; result ${won.msg.top.toFixed(0)}-${won.msg.bottom.toFixed(0)}; balance ${won.bal ? won.bal.top.toFixed(0) + '-' + won.bal.bottom.toFixed(0) : 'none'}`);
    if (overlaps(won.canvas, won.msg)) throw new Error('the coin shower covers the result line');
    if (won.bal && overlaps(won.canvas, won.bal)) throw new Error('the coin shower covers the balance');
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    console.log('PASS: the shower stays off the result line and the balance');
    ok = true;
  } catch (e) {
    console.log(`FAIL: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
