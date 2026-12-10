// Lobby tiles: no two different games draw the same picture. Opens the lobby at 390 px, scrolls it so every tile paints, groups the tiles by the HTML of their
// `.art` picture, and exits 1 on any group that holds more than one game. A game and its Boost twin share a picture on purpose (the id minus "boost"; `vaultboost`
// is Vault Rush's twin and is named in TWINS). Prints `RESULT tile-dupes: N groups`. (art lane, queue 573 item 170)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '../..');
const TWINS = { vault: 'vaultrush' };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForTimeout(3000);
  const total = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total + 900; y += 600) { await pg.evaluate((yy) => window.scrollTo(0, yy), y); await pg.waitForTimeout(120); }
  await pg.waitForTimeout(800);
  const rows = await pg.evaluate(() => [...document.querySelectorAll('a[href^="#/"]')].map((a) => { const art = a.querySelector('.art'); return { id: a.getAttribute('href').slice(2), html: art ? art.outerHTML.replace(/\s+/g, ' ') : null }; }));
  const base = (i) => { const k = i.replace(/boost$/, ''); return TWINS[k] || k; };
  const g = new Map();
  for (const r of rows) { if (!r.html) continue; if (!g.has(r.html)) g.set(r.html, []); g.get(r.html).push(r.id); }
  let bad = 0;
  for (const ids of g.values()) { const bases = [...new Set(ids.map(base))]; if (bases.length > 1) { bad++; console.log('SHARED', bases.join(' | ')); } }
  const withArt = rows.filter((r) => r.html).length;
  if (errs.length) { bad++; console.log('page errors:', errs.join('|')); }
  if (withArt < 400) { bad++; console.log('only', withArt, 'tiles painted a picture: the lobby did not load'); }
  console.log(`RESULT tile-dupes: ${bad} findings (${withArt} tiles with a picture, ${g.size} distinct pictures)`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
