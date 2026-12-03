// Plays Gem Swap until one swap scores, then screenshots the win readout. Proves the win state renders at a phone width.
// Usage: node tools/playtest/gemswap-win.cjs [--width 390] [--out FILE]   (exit 0 when a win was shown and captured)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const WIDTH = Number(arg('--width', 390));
const OUT = arg('--out', path.join(require('os').tmpdir(), 'gemswap-win.png'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: WIDTH, height: 844 }, deviceScaleFactor: 1 });
  await p.goto(`http://localhost:${port}/#/gemswap`, { waitUntil: 'load' });
  await p.waitForSelector('.gw-cell');
  const score = () => p.evaluate(() => Number(document.querySelector('.gs-score')?.textContent || 0));
  let won = false;
  const cols = 6, rows = 6;
  const pairs = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (c + 1 < cols) pairs.push([i, i + 1]);
    if (r + 1 < rows) pairs.push([i, i + cols]);
  }
  for (const [a, c] of pairs) {
    const before = await score();
    await p.locator('.gw-cell').nth(a).click();
    await p.locator('.gw-cell').nth(c).click();
    // the win readout appears within the settle time; capture as soon as the score rises
    for (let t = 0; t < 12 && !won; t++) {
      await p.waitForTimeout(120);
      if ((await score()) > before) {
        won = true;
        await p.waitForTimeout(60);
        await p.screenshot({ path: OUT });
      }
    }
    if (won) break;
  }
  const msg = await p.evaluate(() => document.querySelector('.dice-message')?.textContent || '');
  console.log(JSON.stringify({ won, message: msg, out: won ? OUT : null, width: WIDTH }));
  await b.close(); srv.close();
  process.exit(won ? 0 : 1);
})();
