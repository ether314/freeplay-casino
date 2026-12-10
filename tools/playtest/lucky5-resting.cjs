// Lucky Five and Lucky Five Boost: before the first spin the fifteen cells show symbols (not bare cream squares) and no cell wears the win glow; after a spin the grid
// still holds fifteen symbols. Exits 1 on any other count. (art lane, queue 573 item 160)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '../..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const r of ['lucky5', 'lucky5boost']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/#/${r}`); await pg.waitForTimeout(1500);
    const read = () => pg.$$eval('.lk-cell', (a) => ({ cells: a.length, syms: a.filter((c) => c.querySelector('img')).length, glow: a.filter((c) => /255, 226, 122|ffe27a/i.test(c.getAttribute('style') || '')).length }));
    const idle = await read();
    await pg.click('.chip'); await pg.click('text=Spin'); await pg.waitForTimeout(2500);
    const after = await read();
    const ok = idle.cells === 15 && idle.syms === 15 && idle.glow === 0 && after.syms === 15 && !errs.length;
    if (!ok) bad++;
    console.log(r, 'idle', JSON.stringify(idle), 'after a spin', JSON.stringify(after), errs.length ? errs.join('|') : 'no errors', ok ? 'ok' : 'FAIL');
    await ctx.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
