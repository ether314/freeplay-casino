// Screenshots each Gem Rush win heap at 2x on a 1280 by 800 desktop, switched on by its cabinet class as a win sets it (the same
// switch as tools/playtest/heap-copies.cjs), so the sparkles on each heap can be read by eye (art lane, round nine item 5).
// Each heap is written as <out>/<heap>.png; the page is the full screen, and the heap sits at the top of the cabinet.
// Serves the repo on a free port for the run only. Headless, about a minute.
//
// Usage: node tools/playtest/heap-shots.cjs <out-dir>     (run from the repo root; <out-dir> must exist). Exit 0 when all shots are written.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const OUT = process.argv[2];
if (!OUT) { console.error('usage: node tools/playtest/heap-shots.cjs <out-dir>'); process.exit(2); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// the heaps as heap-copies.cjs names them: the cabinet class each one is set with
const HEAPS = {
  'gold-large': { cls: 'pile-l' },
  'gold-medium': { cls: 'pile-m' },
  'gold-small': { cls: 'pile-s' },
  'boost-large': { cls: 'pile-l', boost: true },
  'teal-medium': { cls: 'pile-m', extra: 'star-win' },
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = true;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .hud-cell.win', { timeout: 15000 });
    await page.waitForTimeout(800);
    for (const [name, spec] of Object.entries(HEAPS)) {
      await page.evaluate(({ cls, extra }) => {
        const cab = document.querySelector('.machine-gem-rush .cabinet');
        cab.classList.remove('pile-s', 'pile-m', 'pile-l', 'star-win');
        cab.classList.add('big-win', cls);
        if (extra) cab.classList.add(extra);
      }, spec);
      await page.waitForTimeout(900);
      const file = path.join(OUT, `${name}.png`);
      try { await page.screenshot({ path: file }); console.log(`ok   ${file}`); }
      catch (e) { ok = false; console.log(`FAIL ${name}: ${e.message}`); }
    }
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(ok ? 0 : 1);
});
