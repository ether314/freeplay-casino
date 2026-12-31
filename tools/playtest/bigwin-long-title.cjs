// Checks a long big-win title fits the banner: at most two lines, no word running past its box, and the amount inside the ribbon's
// box, at 320, 390 and 1280 px, on a table route, a bracket route and a slot route (each with its own banner style). The banner is the
// real winBanner from js/fx.js. Serves the repo on a free port for the run only. Usage: node tools/playtest/bigwin-long-title.cjs
// (about 30 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const TITLE = 'STRAIGHT ALONG THE EDGE';
const ROUTES = ['latticewalk', 'bracket', 'triple'];
const WIDTHS = [320, 390, 1280];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { cells: [], errors: [] };
  try {
    for (const route of ROUTES) {
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: width <= 480 ? 844 : 900 } });
        const page = await context.newPage();
        page.on('pageerror', (e) => report.errors.push(e.message));
        await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
        await page.waitForTimeout(900);
        await page.evaluate(async (title) => {
          const F = await import('/js/fx.js');
          F.winBanner(title, 123456);
        }, TITLE);
        await page.waitForTimeout(500);
        const m = await page.evaluate(() => {
          const el = [...document.querySelectorAll('.bw')].pop();
          if (!el) return { missing: true };
          const t = el.querySelector('.bw-title');
          const a = el.querySelector('.bw-amount');
          const inner = el.querySelector('.bw-inner');
          const cs = getComputedStyle(t);
          const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize);
          const ar = a.getBoundingClientRect();
          const ir = inner.getBoundingClientRect();
          // the ribbon is drawn from 9% above the inner box to 9% below it (css/app.css, .bw-inner::before)
          const ribbonTop = ir.top - 0.09 * ir.height;
          const ribbonBottom = ir.bottom + 0.09 * ir.height;
          return {
            lines: Math.round(t.offsetHeight / lh),
            fontPx: parseFloat(cs.fontSize),
            titleOverflow: t.scrollWidth > t.clientWidth + 1,
            amountOnRibbon: ar.top >= ribbonTop && ar.bottom <= ribbonBottom,
            amountInView: ar.left >= 0 && ar.right <= innerWidth + 1 && ar.bottom <= innerHeight,
          };
        });
        const ok = !m.missing && m.lines <= 2 && !m.titleOverflow && m.amountOnRibbon && m.amountInView;
        report.cells.push({ route, width, ok, ...m });
        await context.close();
      }
    }
    report.ok = report.cells.every((c) => c.ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
