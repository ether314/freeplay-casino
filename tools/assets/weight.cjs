// Measures the cold first-load weight of every route, as nginx would serve it.
//
// The page is loaded in a fresh browser context for each route (no cache), served by a small server that gzips html, css, js and svg exactly as nginx.conf does (`gzip_types text/css application/javascript
// image/svg+xml`, minimum length 256) and leaves everything else (png, webp, glb, fonts) as it is. What is counted is the bytes the server sends, so it is what a visitor's connection carries, not the
// uncompressed size on disk. `python3 -m http.server` does not compress, so its numbers are much larger and are not what is measured here.
//
// Usage: node tools/assets/weight.cjs [--width=390] [--dpr=1] [--wait=4000] [--json] [--budget=-:1600,gemhd:1500,*:620] [routeId ...]      (the id - is the lobby; no ids: the lobby and every route linked from it)
// --budget is a list of route:KB limits, with * as the limit for any route not named; a route over its limit is reported and the exit code is 1.
// Prints routes heaviest first with the largest kinds of file in each. Run it from the repo root. Needs Playwright with Chromium. About 10 minutes for all 146 routes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const width = +((args.find((a) => a.startsWith('--width=')) || '--width=390').slice(8));
const dpr = +((args.find((a) => a.startsWith('--dpr=')) || '--dpr=1').slice(6)); // device pixel ratio: a srcset image is chosen by it
const wait = +((args.find((a) => a.startsWith('--wait=')) || '--wait=4000').slice(7));
const asJson = args.includes('--json');
const given = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));
const budget = new Map(((args.find((a) => a.startsWith('--budget=')) || '--budget=').slice(9)).split(',').filter(Boolean).map((p) => { const [r, kb] = p.split(':'); return [r === '-' ? '(lobby)' : r, +kb]; }));

const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const GZ = new Set(['text/html', 'application/javascript', 'text/css', 'image/svg+xml']);
let sent = new Map();
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const p = path.join(process.cwd(), url.replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    const type = types[path.extname(p)] || 'application/octet-stream';
    let body = data;
    const headers = { 'content-type': type };
    if (GZ.has(type) && data.length >= 256 && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(data, { level: 6 }); headers['content-encoding'] = 'gzip'; }
    sent.set(url, body.length);
    res.writeHead(200, headers);
    res.end(body);
  });
});

const kind = (url) => {
  if (url.startsWith('/assets/vendor/')) return 'vendor (three, matter)';
  if (url.startsWith('/assets/3d/')) return 'models (glb)';
  if (url.startsWith('/assets/symbols-3d/')) return 'reel sprites';
  if (url.startsWith('/assets/fonts/')) return 'fonts';
  if (url.startsWith('/assets/')) return 'other art';
  if (url.startsWith('/css/')) return 'css';
  if (url.startsWith('/js/')) return 'js';
  return 'html';
};

// a fixed random sequence (as fingerprint.cjs does): a game that deals reels at load shows the same symbols every run, so the figure
// measures the art, not the draw (a slots load measured 761 to 807 KB on the same tree before this). It is defined before the server
// starts: the listen callback uses it, and a const declared after that use throws (the run of 2026-11-30 failed on it).
const seed = () => {
  let a = 0x9e3779b9;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = given;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.addInitScript(seed);
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const rows = [];
  for (const id of routes) {
    sent = new Map();
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    await page.addInitScript(seed);
    await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
    await page.waitForTimeout(wait);
    const groups = {};
    let total = 0;
    for (const [url, bytes] of sent) { total += bytes; const k = kind(url); groups[k] = (groups[k] || 0) + bytes; }
    const largest = [...sent.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
    rows.push({ route: id || '(lobby)', requests: sent.size, bytes: total, groups, largest: { url: largest[0], bytes: largest[1] } });
    await ctx.close();
  }
  await browser.close();
  server.close();
  rows.sort((a, b) => b.bytes - a.bytes);
  const over = budget.size ? rows.filter((r) => { const lim = budget.get(r.route) ?? budget.get('*'); r.limitKB = lim; return lim !== undefined && r.bytes > lim * 1024; }) : [];
  if (asJson) { console.log(JSON.stringify(rows, null, 1)); process.exitCode = over.length ? 1 : 0; return; }
  const kb = (n) => (n / 1024).toFixed(0).padStart(5);
  console.log(`cold first load at ${width} px, pixel ratio ${dpr}, gzip as nginx.conf, heaviest first (${rows.length} routes)`);
  for (const r of rows.slice(0, 20)) {
    const top = Object.entries(r.groups).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${(v / 1024).toFixed(0)}`).join(', ');
    console.log(`${r.route.padEnd(16)} ${kb(r.bytes)} KB  ${String(r.requests).padStart(3)} requests   ${top}`);
  }
  const totals = rows.map((r) => r.bytes).sort((a, b) => a - b);
  console.log(`median ${kb(totals[Math.floor(totals.length / 2)]).trim()} KB, lightest ${kb(totals[0]).trim()} KB, heaviest ${kb(totals[totals.length - 1]).trim()} KB`);
  if (budget.size) {
    for (const r of over) console.log(`OVER BUDGET  ${r.route}: ${(r.bytes / 1024).toFixed(0)} KB, limit ${r.limitKB} KB`);
    console.log(over.length ? `${over.length} route(s) over budget` : `all ${rows.length} measured route(s) within budget`);
    process.exitCode = over.length ? 1 : 0;
  }
});
