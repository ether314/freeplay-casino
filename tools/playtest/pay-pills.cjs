// Odds pill plaque check (casino lane, 2026-12-31), a few seconds: on the light page, the odds pills (.ck-pays > .ck-pay) under the card,
// dice and reel stages wear the gold-edged prize plaque (css/paypillskin.css is linked and each pill has its ivory gradient and brass edge),
// the ink is readable on the ivory face (WCAG AA, 4.5:1), and every pill fits inside its row with no clipped text, at 320, 390 and 1280 px.
// Usage: node tools/playtest/pay-pills.cjs [screenshotDir]   (needs Playwright with Chromium; serves the repo it sits in)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'pay-pills-'));
// relative luminance and WCAG contrast for [r, g, b] colors
const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const INK = [0x3b, 0x2a, 0x14];
const FACES = [[0xff, 0xfd, 0xf4], [0xff, 0xf4, 0xd2]];
const EDGE = 'rgb(185, 133, 26)'; // #b9851a, the brass edge
const ROUTES = ['fivecard', 'reddog', 'triple', 'samecolor', 'chuckaluck', 'diceduel', 'tworeel'];
const WIDTHS = [320, 390, 1280];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  const bad = [];
  try {
    fs.mkdirSync(outDir, { recursive: true });
    for (const W of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      for (const route of ROUTES) {
        const pg = await ctx.newPage();
        pg.on('pageerror', (e) => errors.push(`${route}@${W}: ${e.message}`));
        await pg.goto(`${base}#/${route}`, { waitUntil: 'load' });
        await pg.waitForSelector('.ck-pays > .ck-pay', { timeout: 15000 }).catch(() => {});
        const r = await pg.evaluate(() => {
          const pills = [...document.querySelectorAll('.ck-pays > .ck-pay')].filter((p) => !p.closest('[data-isle]'));
          const rows = [...document.querySelectorAll('.ck-pays')];
          return {
            count: pills.length,
            sheet: !!document.querySelector('link[href*="paypillskin.css"]'),
            plaque: pills.length > 0 && pills.every((p) => {
              const cs = getComputedStyle(p);
              return cs.backgroundImage.includes('linear-gradient') && cs.borderTopColor === 'rgb(185, 133, 26)';
            }),
            ink: pills.length ? getComputedStyle(pills[0]).color : null,
            fits: pills.every((p) => p.scrollWidth <= p.clientWidth + 1 && p.getBoundingClientRect().right <= p.parentElement.getBoundingClientRect().right + 1),
            rows: rows.length,
          };
        });
        await pg.screenshot({ path: path.join(outDir, `${route}-${W}.png`) });
        const parse = (s) => (s ? s.match(/\d+/g).map(Number) : null);
        const ink = parse(r.ink);
        const contrastOk = !!ink && FACES.every((f) => ratio(ink, f) >= 4.5);
        const tag = `${route}@${W}`;
        if (!r.sheet) bad.push(`${tag}: sheet not linked`);
        if (r.count === 0) bad.push(`${tag}: no odds pills`);
        if (!r.plaque) bad.push(`${tag}: pill is not a brass-edged plaque (edge ${EDGE})`);
        if (!contrastOk) bad.push(`${tag}: ink contrast under 4.5:1`);
        if (!r.fits) bad.push(`${tag}: a pill is clipped or spills out of its row`);
        await pg.close();
      }
      await ctx.close();
    }
  } catch (e) {
    bad.push(`exception: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) bad.push(...errors.map((e) => `page error ${e}`));
  if (bad.length) { console.log(bad.join('\n')); console.log('FAILED'); process.exit(1); }
  console.log(`pay-pills: ${ROUTES.length} routes x ${WIDTHS.length} widths, every pill a brass-edged plaque with readable ink`);
});
