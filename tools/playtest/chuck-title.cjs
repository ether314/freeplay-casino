// Chuck-a-luck and Chuck-a-luck Boost at 320 px: the title's name ("Chuck-a-luck") must stay on one line, the title may
// break only at its space, every odds pill must keep its text on one line inside its own cell, and the page must not
// scroll sideways. Measures real line boxes and rects with Range and getBoundingClientRect.
// Usage: node tools/playtest/chuck-title.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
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
  const width = 320;
  try {
    for (const route of ['chuckaluck', 'chuckaluckboost']) {
      const context = await browser.newContext({ viewport: { width, height: 640 } });
      const page = await context.newPage();
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForSelector('.game.chuck .ck-pay', { timeout: 15000 });
      const m = await page.evaluate(() => {
        const lineCount = (node, from, to) => {
          const r = document.createRange();
          r.setStart(node, from);
          r.setEnd(node, to);
          return new Set([...r.getClientRects()].filter((b) => b.height > 0).map((b) => Math.round(b.top))).size;
        };
        const h1 = document.querySelector('.game.chuck .game-head h1');
        const nameNode = h1.querySelector('.nobr').firstChild;
        const pills = [...document.querySelectorAll('.game.chuck .ck-pay')].map((p) => {
          const box = p.getBoundingClientRect();
          const cell = p.parentElement.getBoundingClientRect();
          const textBox = document.createRange();
          textBox.selectNodeContents(p);
          const tr = textBox.getBoundingClientRect();
          return {
            text: p.textContent.trim(),
            lines: lineCount(p.firstChild, 0, p.firstChild.length),
            overflowsCell: box.left < cell.left - 0.5 || box.right > cell.right + 0.5,
            textOutsidePill: tr.left < box.left - 0.5 || tr.right > box.right + 0.5 || p.scrollWidth > p.clientWidth,
          };
        });
        return {
          title: h1.textContent,
          nameLines: lineCount(nameNode, 0, nameNode.length),
          pills,
          pageWidth: document.documentElement.scrollWidth,
        };
      });
      if (m.nameLines !== 1) failures.push(`${route}: title name spans ${m.nameLines} lines at ${width} px: ${m.title}`);
      for (const p of m.pills) {
        if (p.lines !== 1) failures.push(`${route}: pill "${p.text}" spans ${p.lines} lines at ${width} px`);
        if (p.overflowsCell) failures.push(`${route}: pill "${p.text}" runs past its cell at ${width} px`);
        if (p.textOutsidePill) failures.push(`${route}: pill "${p.text}" text runs past its edge at ${width} px`);
      }
      if (m.pageWidth > width) failures.push(`${route}: page scrolls sideways (${m.pageWidth} px) at ${width} px`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log('FAIL chuck-title\n' + failures.join('\n')); process.exit(1); }
  console.log(`chuck-title: title name and odds pills on one line each, no sideways scroll, at ${width} px`);
});
