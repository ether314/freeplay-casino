// Checks which copy of the Gem Rush WIN counter's coin heap the browser fetches at each density (art lane, round one hundred and
// sixty-two, item XA). At 3x (a 390 px phone) each tier takes its 3x copy, the width it is drawn at (166, 131 or 88 px); at 1x and 2x
// (a 1280 px desktop) the copies in use (140, 112 and 72 px) are fetched. The heap is switched on by its cabinet class, as the win sets
// it, and the fetches are read from the browser's resource timing. Headless, about 30 seconds. The copies themselves are measured by
// tools/assets/gemrush-pile-sizes.py --check.
//
// Usage: node tools/playtest/heap-copies.cjs     (run from the repo root). Exit 0 when every tier fetches the expected copy.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const failures = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

// the class each tier is set with, and the copy each density fetches (the 3x copies are named by their drawn width)
const TIERS = {
  large: { cls: 'pile-l', x1: 'coin-pile-140.webp', x3: 'coin-pile-166.webp' },
  medium: { cls: 'pile-m', x1: 'coin-pile-m-112.webp', x3: 'coin-pile-m-131.webp' },
  small: { cls: 'pile-s', x1: 'coin-pile-s-72.webp', x3: 'coin-pile-s-88.webp' },
};

// switches one tier on and returns the heap copies the browser fetched for it
async function fetchedFor(page, cls) {
  const before = await page.evaluate(() => performance.getEntriesByType('resource').length);
  await page.evaluate((c) => {
    const cab = document.querySelector('.machine-gem-rush .cabinet');
    cab.classList.remove('pile-s', 'pile-m', 'pile-l');
    cab.classList.add('big-win', c);
  }, cls);
  await page.waitForTimeout(600);
  return page.evaluate((b) => performance.getEntriesByType('resource').slice(b)
    .map((e) => e.name.split('/').pop()).filter((n) => /^coin-pile/.test(n)), before);
}

async function run(browser, base, label, opts, expect) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.goto(`${base}#/slots`, { waitUntil: 'load' });
  await page.waitForSelector('.machine-gem-rush .hud-cell.win', { timeout: 15000 });
  await page.waitForTimeout(800);
  for (const [tier, want] of Object.entries(expect)) {
    const got = [...new Set(await fetchedFor(page, TIERS[tier].cls))];
    check(got.includes(want) && got.every((g) => g === want), `${label}: the ${tier} heap fetches ${want} (fetched: ${got.join(', ') || 'nothing'})`);
  }
  await ctx.close();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    await run(browser, base, '1x desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
      { large: TIERS.large.x1, medium: TIERS.medium.x1, small: TIERS.small.x1 });
    await run(browser, base, '2x desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
      { large: TIERS.large.x1, medium: TIERS.medium.x1, small: TIERS.small.x1 });
    await run(browser, base, '3x phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true },
      { large: TIERS.large.x3, medium: TIERS.medium.x3, small: TIERS.small.x3 });
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`${failures.length} check(s) failed`); process.exit(1); }
  console.log('every tier fetches the copy for its density');
  process.exit(0);
});
