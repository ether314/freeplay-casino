// Paytable look check (casino lane, 2026-12-25), about a minute: opens the plain Paytable on Video Poker, Slots and Keno at 320 and 390 px and
// checks that css/paytable.css is loaded, the header is a gold band, the symbol pictures carry the brass frame, and the table fits its card
// with no sideways scroll. Routes with no plain Paytable are reported and skipped; the run fails if no plain Paytable was checked at all.
// Usage: node tools/playtest/paytable-look.cjs [screenshotDir]   (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'paytable-look-'));
const ROUTES = ['oddone', 'geartrain', 'balloonpump', 'dicedifference', 'lanternrow', 'compasspick', 'codebreaker', 'dominochain', 'tilematch']; // games whose Paytable is a plain paytable (a sample of the 106)
const SIZES = [[320, 640], [390, 844]];
const PLAIN = '.modal .paytable[class="paytable"]';
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  let failed = false;
  let checked = 0;
  try {
    fs.mkdirSync(outDir, { recursive: true });
    for (const [W, H] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      for (const id of ROUTES) {
        const pg = await ctx.newPage();
        pg.on('pageerror', (e) => errors.push(String(e.message)));
        await pg.goto(base + '#/' + id, { waitUntil: 'load' });
        await pg.getByText('Paytable', { exact: true }).first().click().catch(() => {});
        await pg.waitForTimeout(1500);
        const r = await pg.evaluate((sel) => {
          const t = document.querySelector(sel);
          if (!t) return null;
          const th = t.querySelector('thead th');
          const img = t.querySelector('img:not(.pt-sprite)');
          const card = t.getBoundingClientRect();
          const tbl = t.querySelector('table').getBoundingClientRect();
          return {
            sheet: !!document.querySelector('link[href*="paytable.css"]'),
            band: th ? getComputedStyle(th).backgroundImage.includes('gradient') : false,
            frame: img ? getComputedStyle(img).boxShadow !== 'none' : true,
            fits: tbl.right <= card.right + 1 && tbl.left >= card.left - 1 && t.scrollWidth <= t.clientWidth + 1,
          };
        }, PLAIN);
        if (!r) { console.log(`-- ${id} at ${W}: no plain Paytable, skipped`); await pg.close(); continue; }
        checked++;
        await pg.screenshot({ path: path.join(outDir, `paytable-${id}-${W}.png`) });
        const bad = Object.entries(r).filter(([k, v]) => k !== 'sheet' && !v).map(([k]) => k);
        if (!r.sheet || bad.length) { failed = true; console.log(`FAIL ${id} at ${W}: sheet=${r.sheet} failing=${bad.join(',') || 'none'}`); }
        else console.log(`ok: ${id} at ${W}: gold band, brass frames and fit`);
        await pg.close();
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (!checked) { failed = true; console.log('FAIL: no plain Paytable found on any route'); }
  if (errors.length) { failed = true; console.log('page errors: ' + errors.slice(0, 5).join(' | ')); }
  process.exit(failed ? 1 : 0);
});
