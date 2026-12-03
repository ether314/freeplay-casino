// Checks the header balance at its largest value (1e12 cents, ₿9,999,999,999.99) on the lobby and a game screen at 320
// and 390 px. The figure must stay on one line, inside the 16 px gutter, and must not scroll the page sideways.
//
//   node tools/ui/max-balance.cjs
//
// Exit 0: the figure fits. Exit 1: it is wider than the gutter, wraps to two lines, or scrolls the page sideways.

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const srv = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    const type = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream';
    r.writeHead(200, { 'Content-Type': type });
    r.end(d);
  });
});

(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  let faults = 0, checked = 0;
  for (const route of ['', 'slots']) {
    for (const [w, h] of [[320, 568], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addInitScript(() => {
        const raw = localStorage.getItem('freeplay.v1');
        const st = raw ? JSON.parse(raw) : {};
        st.balance = 999999999999;
        localStorage.setItem('freeplay.v1', JSON.stringify(st));
      });
      const pg = await ctx.newPage();
      await pg.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await pg.waitForTimeout(900);
      const r = await pg.evaluate(() => {
        const el = document.querySelector('.bal-num');
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { text: el.textContent, left: b.left, right: b.right, height: b.height, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
      });
      const name = `${route || 'lobby'} ${w}x${h}`;
      checked++;
      if (!r) { faults++; console.log(`${name}: no balance on the page`); }
      else {
        const problems = [];
        if (r.right > r.innerW - 16 + 0.5) problems.push(`right edge ${Math.round(r.right)} px past the gutter`);
        if (r.height > 30) problems.push(`wraps to ${Math.round(r.height)} px tall`);
        if (r.scrollW > r.innerW) problems.push(`scrolls sideways (${r.scrollW} px)`);
        if (problems.length) { faults++; console.log(`${name}: ${r.text}: ${problems.join('; ')}`); }
        else console.log(`${name}: ${r.text} ends at ${Math.round(r.right)} px, one line`);
      }
      await ctx.close();
    }
  }
  await browser.close();
  srv.close();
  console.log(`MAX BALANCE: ${checked} screen(s), ${faults} fault(s)`);
  process.exit(faults ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
