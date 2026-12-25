// Yacht pay-row plaque check (casino lane, 2026-12-25), a few seconds: at 320 and 390 px, Yacht's unlit pay boxes wear the lacquer-and-brass
// plaque (css/betplaqueskin.css is loaded and the box has its gradient and brass border), a lit .hit box keeps its lamp, the text is light on the
// dark lacquer (WCAG AA, 4.5:1), and every box fits inside the pay row with no clipped text.
// Usage: node tools/playtest/bet-plaques.cjs [screenshotDir]   (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'bet-plaques-'));
// relative luminance and WCAG contrast for rgb() strings
const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const LACQUER = [0x24, 0x16, 0x50]; // the plaque's dark stop, the darkest part behind the text
const INK = [0xff, 0xf3, 0xcf];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = false;
  const errors = [];
  try {
    fs.mkdirSync(outDir, { recursive: true });
    for (const W of [320, 390]) {
      const ctx = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errors.push(String(e.message)));
      await pg.goto(base + '#/yacht', { waitUntil: 'load' });
      await pg.waitForSelector('.yht-pay:not(.hit)', { timeout: 15000 }).catch(() => {});
      const r = await pg.evaluate(() => {
        const boxes = [...document.querySelectorAll('.yht-pay')];
        const row = document.querySelector('.yht-pays');
        const unlit = boxes.filter((b) => !b.classList.contains('hit'));
        const lit = boxes.filter((b) => b.classList.contains('hit'));
        const bgOf = (b) => getComputedStyle(b).backgroundImage;
        return {
          count: boxes.length,
          sheet: !!document.querySelector('link[href*="betplaqueskin.css"]'),
          unlitPlaque: unlit.length > 0 && unlit.every((b) => bgOf(b).includes('linear-gradient') && getComputedStyle(b).borderTopColor === 'rgb(200, 150, 46)'),
          litLamp: lit.length === 0 || lit.every((b) => bgOf(b).includes('radial-gradient')),
          ink: unlit.length ? getComputedStyle(unlit[0]).color : null,
          fits: !!row && boxes.every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= row.getBoundingClientRect().right + 1),
        };
      });
      await pg.screenshot({ path: path.join(outDir, `yacht-pays-${W}.png`) });
      const parse = (s) => (s ? s.match(/\d+/g).map(Number) : null);
      const ink = parse(r.ink);
      const contrastOk = !!ink && ratio(ink, LACQUER) >= 4.5 && ratio(INK, LACQUER) >= 4.5;
      const bad = [];
      if (!r.sheet) bad.push('sheet');
      if (r.count === 0) bad.push('no pay boxes');
      if (!r.unlitPlaque) bad.push('unlit plaque');
      if (!r.litLamp) bad.push('lit lamp');
      if (!contrastOk) bad.push('contrast');
      if (!r.fits) bad.push('fit');
      if (bad.length) { failed = true; console.log(`FAIL yacht at ${W}: ${bad.join(', ')}`); }
      else console.log(`ok: yacht pay row at ${W}: plaques, lamp, contrast and fit`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) { failed = true; console.log('page errors: ' + errors.slice(0, 5).join(' | ')); }
  process.exit(failed ? 1 : 0);
});
