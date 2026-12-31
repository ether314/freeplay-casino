// Checks a long big-win title fits the banner: at most two lines, no word running past its box, and the amount inside the ribbon's
// box, at 320, 390 and 1280 px, on a table route, a bracket route and a slot route (each with its own banner style). A gem-tier banner
// (the class js/games/slots.js and gem3d.js add after winBanner returns) must keep its own gem-tier size unless it has to shrink. A
// title too long for two lines must stop at the 24 px floor, and carry the bw-long class. The banner is the real winBanner from
// js/fx.js. Serves the repo on a free port for the run only. Usage: node tools/playtest/bigwin-long-title.cjs (about 45 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const TITLE = 'STRAIGHT ALONG THE EDGE';
const LONG_TITLE = 'STRAIGHT ALONG THE EDGE OF THE LONG TABLE TODAY'; // 48 characters: more than two lines even at the floor
const BW_TITLE_MIN_PX = 24;
// [route, title, gem-tier tag, long-title case]
const CASES = [
  { route: 'latticewalk', title: TITLE },
  { route: 'bracket', title: TITLE },
  { route: 'triple', title: TITLE },
  { route: 'latticewalk', title: TITLE, gem: true },
  { route: 'bracket', title: TITLE, gem: true },
];
const LONG_CASE = { route: 'triple', title: LONG_TITLE, long: true };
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
  const runCell = async (c, width) => {
    const context = await browser.newContext({ viewport: { width, height: width <= 480 ? 844 : 900 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(`${base}#/${c.route}`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate(async ({ title, gem }) => {
      const F = await import('/js/fx.js');
      F.winBanner(title, 123456);
      // the callers tag the banner right after winBanner returns (js/games/slots.js, gem3d.js): do the same, synchronously
      if (gem) [...document.querySelectorAll('.bw')].pop()?.classList.add('gem-tier');
    }, { title: c.title, gem: !!c.gem });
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
        gemTier: el.classList.contains('gem-tier'),
        longClass: t.classList.contains('bw-long'),
        titleOverflow: t.scrollWidth > t.clientWidth + 1,
        amountOnRibbon: ar.top >= ribbonTop && ar.bottom <= ribbonBottom,
        amountInView: ar.left >= 0 && ar.right <= innerWidth + 1 && ar.bottom <= innerHeight,
      };
    });
    await context.close();
    return m;
  };
  try {
    for (const c of CASES) {
      for (const width of WIDTHS) {
        const m = await runCell(c, width);
        // a gem-tier title is never larger than its own clamp (css/scene.css, .bw.gem-tier .bw-title): an inline size from the fit
        // must not push it above that
        const gemMax = Math.min(140, Math.max(38, width * 0.13));
        const gemOk = !c.gem || (!m.missing && m.fontPx <= gemMax + 0.5);
        const ok = !m.missing && m.lines <= 2 && !m.titleOverflow && m.amountOnRibbon && m.amountInView && gemOk;
        report.cells.push({ route: c.route, width, gem: !!c.gem, ok, gemMax: c.gem ? gemMax : undefined, ...m });
      }
    }
    // a title too long for two lines: it must stop at the floor, carry bw-long and keep its word boxes (the amount is not
    // asserted here: at the floor such a title may take more than two lines, as CHANGELOG.md says)
    const lm = await runCell(LONG_CASE, 320);
    const lok = !lm.missing && lm.longClass && lm.fontPx >= BW_TITLE_MIN_PX - 0.01 && !lm.titleOverflow;
    report.cells.push({ route: LONG_CASE.route, width: 320, long: true, ok: lok, ...lm });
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

