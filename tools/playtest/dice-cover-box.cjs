const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/freeplay-casino';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s);
}).listen(0);
(async () => {
  const { chromium } = require('playwright');
  const { chromiumOptions } = require('../chromium.cjs');
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const out = {};
  for (const w of [320, 390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
    await pg.waitForTimeout(800);
    for (let k = 0; k < 60; k++) { const n = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'See all'); if (!b) return 0; b.click(); return 1; }); if (!n) break; await pg.waitForTimeout(250); }
    const found = await pg.evaluate(async () => {
      const t = [...document.querySelectorAll('.shelf-card *')].find((e) => e.children.length === 0 && /^Dice Roll$/.test(e.textContent.trim()));
      if (!t) return { err: 'no Dice name', cards: document.querySelectorAll('.shelf-card').length, dice: [...document.querySelectorAll('.shelf-card')].filter((c) => /dice/i.test(c.textContent)).map((c) => c.className + ' | ' + c.textContent.slice(0, 60)).slice(0, 4), tcov: document.querySelectorAll('.art-table-cover-dice').length };
      t.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 900));
      const card = t.closest('.shelf-card');
      const art = card && card.querySelector('.art');
      if (!art) return { err: 'no art in card', cls: card && card.className };
      const r = art.getBoundingClientRect();
      return { cls: art.className, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
    });
    out[w] = found;
    await ctx.close();
  }
  console.log(JSON.stringify(out));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
