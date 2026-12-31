// Lobby cover box check (art lane, queue 218 (2)). Measures every table and dice cover in the lobby at 320, 390, 1280 and 1920 px after every 'See all' section is open and the page is scrolled,
// and reports how many are drawn wider than their image's own width at DPR (default 3; DPR=2 for the common phone density). A measurement: it exits 0. Usage: NODE_PATH=$(npm root -g) node tools/playtest/lobby-cover-boxes.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/freeplay-casino';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const DPR = +(process.env.DPR || 3);
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s);
}).listen(0);
(async () => {
  const { chromium } = require('playwright');
  const { chromiumOptions } = require('../chromium.cjs');
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const out = {};
  for (const w of (process.env.WIDTHS || '320,390,1280,1920').split(',').map(Number)) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    for (let k = 0; k < 60; k++) { const n = await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].find((y) => y.textContent.trim() === 'See all'); if (!x) return 0; x.click(); return 1; }); if (!n) break; await pg.waitForTimeout(200); }
    const H = await pg.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += 600) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(80); }
    await pg.waitForTimeout(800);
    out[w] = await pg.evaluate((DPR) => {
      const imgs = [...document.querySelectorAll('.art-table-cover img, .art-dice-cover img')];
      const rows = imgs.map((img) => { const r = img.getBoundingClientRect(); return { cssW: r.width, nat: img.naturalWidth, src: img.getAttribute('src') }; });
      const ups = rows.filter((r) => r.cssW * DPR > r.nat + 0.5);
      const worst = ups.reduce((a, r) => (r.cssW * DPR / r.nat > (a ? a.cssW * DPR / a.nat : 0) ? r : a), null);
      const srcs = {}; rows.forEach((r) => { const k = r.src.split('/').pop(); srcs[k] = srcs[k] || { nat: r.nat, cssW: Math.round(r.cssW) }; });
      const fam = (src) => (src.includes('/dice/') ? 'dice' : src.includes('/tables/') ? 'table' : 'other');
      const byFamily = {}; rows.forEach((r) => { const f = fam(r.src); byFamily[f] = byFamily[f] || { n: 0, upscaled: 0 }; byFamily[f].n++; if (r.cssW * DPR > r.nat + 0.5) byFamily[f].upscaled++; });
      const upNames = [...new Set(ups.map((r) => r.src.split('/').pop()))];
      return { byFamily, upNames, n: rows.length, upscaledAt3x: ups.length, worst: worst && { src: worst.src.split('/').pop(), cssW: Math.round(worst.cssW), nat: worst.nat }, sample: Object.entries(srcs).slice(0, 3) };
    }, DPR);
    await ctx.close();
  }
  console.log(JSON.stringify(out));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
