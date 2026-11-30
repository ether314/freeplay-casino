// Checks which copy of the Gem Rush WIN counter's coin heap the browser fetches at each density (art lane, round one hundred and
// sixty-two, items XA and XC). The gold heap (Gem Rush), the Boost heap (Gem Rush Boost) and the teal heap (a win of stars alone, on
// Gem Rush) each take a 3x copy on a 390 px phone, the width it is drawn at (166, 131 or 88 px), and the copies in use (140, 112 and 72
// px) on a 1280 px desktop at 1x and 2x. The heap is switched on by its cabinet class, as the win sets it, and the fetches are read from
// the browser's resource timing. Headless, about a minute. The copies themselves are measured by tools/assets/gemrush-pile-sizes.py --check.
//
// Usage: node tools/playtest/heap-copies.cjs     (run from the repo root). Exit 0 when every heap fetches the expected copy.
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

// per heap: the cabinet classes it is set with, and the copy each density fetches (the 3x copies are named by their drawn width)
const GOLD = {
  large: { cls: 'pile-l', x1: 'coin-pile-140.webp', x3: 'coin-pile-166.webp' },
  medium: { cls: 'pile-m', x1: 'coin-pile-m-112.webp', x3: 'coin-pile-m-131.webp' },
  small: { cls: 'pile-s', x1: 'coin-pile-s-72.webp', x3: 'coin-pile-s-88.webp' },
};
const BOOST = {
  large: { cls: 'pile-l', x1: 'coin-pile-boost-140.webp', x3: 'coin-pile-boost-166.webp' },
  medium: { cls: 'pile-m', x1: 'coin-pile-m-boost-112.webp', x3: 'coin-pile-m-boost-131.webp' },
  small: { cls: 'pile-s', x1: 'coin-pile-s-boost-72.webp', x3: 'coin-pile-s-boost-88.webp' },
};
const TEAL = { // a win of stars alone: the star-win class goes with the pile
  medium: { cls: 'pile-m', extra: 'star-win', x1: 'coin-pile-m-teal-112.webp', x3: 'coin-pile-m-teal-131.webp' },
  small: { cls: 'pile-s', extra: 'star-win', x1: 'coin-pile-s-teal-72.webp', x3: 'coin-pile-s-teal-88.webp' },
};

// switches one heap on and returns the heap copies the browser fetched for it
async function fetchedFor(page, spec) {
  const before = await page.evaluate(() => performance.getEntriesByType('resource').length);
  await page.evaluate(({ cls, extra }) => {
    const cab = document.querySelector('.machine-gem-rush .cabinet');
    cab.classList.remove('pile-s', 'pile-m', 'pile-l', 'star-win');
    cab.classList.add('big-win', cls);
    if (extra) cab.classList.add(extra);
  }, spec);
  await page.waitForTimeout(600);
  return page.evaluate((b) => performance.getEntriesByType('resource').slice(b)
    .map((e) => e.name.split('/').pop()).filter((n) => /^coin-pile/.test(n)), before);
}

async function run(browser, base, label, route, opts, heap, density, tiers) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
  await page.waitForSelector('.machine-gem-rush .hud-cell.win', { timeout: 15000 });
  await page.waitForTimeout(800);
  for (const tier of tiers) {
    const spec = heap[tier];
    const want = spec[density];
    const got = [...new Set(await fetchedFor(page, spec))];
    check(got.length === 1 && got[0] === want, `${label}: the ${tier} heap fetches ${want} (fetched: ${got.join(', ') || 'nothing'})`);
  }
  await ctx.close();
}

const DESKTOP = { viewport: { width: 1280, height: 800 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    await run(browser, base, 'gold 1x desktop', 'slots', { ...DESKTOP, deviceScaleFactor: 1 }, GOLD, 'x1', ['large', 'medium', 'small']);
    await run(browser, base, 'gold 2x desktop', 'slots', { ...DESKTOP, deviceScaleFactor: 2 }, GOLD, 'x1', ['large', 'medium', 'small']);
    await run(browser, base, 'gold 3x phone', 'slots', PHONE, GOLD, 'x3', ['large', 'medium', 'small']);
    await run(browser, base, 'boost 1x desktop', 'slotsboost', { ...DESKTOP, deviceScaleFactor: 1 }, BOOST, 'x1', ['large', 'medium', 'small']);
    await run(browser, base, 'boost 3x phone', 'slotsboost', PHONE, BOOST, 'x3', ['large', 'medium', 'small']);
    await run(browser, base, 'teal 1x desktop', 'slots', { ...DESKTOP, deviceScaleFactor: 1 }, TEAL, 'x1', ['medium', 'small']);
    await run(browser, base, 'teal 3x phone', 'slots', PHONE, TEAL, 'x3', ['medium', 'small']);
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`${failures.length} check(s) failed`); process.exit(1); }
  console.log('every heap fetches the copy for its density');
  process.exit(0);
});
