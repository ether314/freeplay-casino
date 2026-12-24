// Chuck-a-luck Boost at 320 px: the title must break only at its space (the name "Chuck-a-luck" stays on one line),
// and every odds pill on the screen must keep its text on one line. Measures real line boxes with Range rects.
// Usage: node tools/playtest/chuck-title.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const failures = [];
  try {
    for (const viewport of [{ width: 320, height: 640 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await page.goto(base + '#/chuckaluckboost', { waitUntil: 'load' });
      await page.waitForSelector('.game.chuck .ck-pay', { timeout: 15000 });
      const m = await page.evaluate(() => {
        const lineCount = (node, from, to) => {
          const r = document.createRange();
          r.setStart(node, from);
          r.setEnd(node, to);
          return new Set([...r.getClientRects()].filter((b) => b.height > 0).map((b) => Math.round(b.top))).size;
        };
        const h1 = document.querySelector('.game.chuck .game-head h1');
        const text = h1.firstChild;
        const nameLen = 'Chuck\u2011a\u2011luck'.length;
        const pills = [...document.querySelectorAll('.game.chuck .ck-pay')].map((p) => ({
          text: p.textContent.trim(),
          lines: lineCount(p.firstChild, 0, p.firstChild.length),
        }));
        return { title: h1.textContent, nameLines: lineCount(text, 0, nameLen), pills };
      });
      if (m.nameLines !== 1) failures.push(`title name spans ${m.nameLines} lines at ${viewport.width} px: ${m.title}`);
      for (const p of m.pills) if (p.lines !== 1) failures.push(`pill "${p.text}" spans ${p.lines} lines at ${viewport.width} px`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log('FAIL chuck-title\n' + failures.join('\n')); process.exit(1); }
  console.log('chuck-title: title name and odds pills on one line each at 320 px');
});
