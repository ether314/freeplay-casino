// How much of each stylesheet a route actually uses on first load, from Chromium's CSS coverage.
//
// Every route is loaded cold at 390 px and at 1280 px (so rules inside a phone-only or desktop-only @media count as used if either width uses them) and left for 2 seconds. Per stylesheet it prints the
// size (raw and gzipped, as nginx.conf serves it), the share of its bytes a typical (median) route uses, and the share that no route uses at either width. A rule counts as used when it matches an element
// that exists at that moment, so what only appears after a click (a result overlay, a hover, an open menu) shows as unused. Treat "unused by every route" as "candidate", not "dead": check the game's code
// for the class before deleting a rule, and look for one that a later state adds. The lane that owns the sheet decides; this tool only measures.
//
// Usage: node tools/assets/css-coverage.cjs [--wait=2000] [--jobs=3] [--json] [--unused=css/app.css,css/scene.css] [routeId ...]      (the id - is the lobby; no ids: the lobby and every route linked from it)
// --unused=<file>[,<file>] also lists each sheet's largest rules (one at the top level, or one inside an @media or @supports) that no route used, biggest first, so the owner can look at them.
// Run it from the repo root. Needs Playwright with Chromium. About 5 minutes for all 147 routes at both widths.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const wait = +flag('wait', 2000);
const jobs = +flag('jobs', 3);
const asJson = args.includes('--json');
const unusedFiles = flag('unused', '').split(',').filter(Boolean);
const given = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));
const WIDTHS = [390, 1280];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = given;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const sheets = new Map(); // url -> { length, text, ever: Uint8Array, perRoute: [used bytes] }
  const fonts = new Map(); // font url -> routes that fetched it
  const queue = routes.flatMap((id) => WIDTHS.map((w) => [id, w]));
  let next = 0;
  const worker = async () => {
    while (next < queue.length) {
      const [id, width] = queue[next++];
      const ctx = await browser.newContext({ viewport: { width, height: 800 } });
      const page = await ctx.newPage();
      page.on('request', (r) => { const u = new URL(r.url()).pathname; if (u.startsWith('/assets/fonts/')) { if (!fonts.has(u)) fonts.set(u, new Set()); fonts.get(u).add(id || '(lobby)'); } });
      await page.coverage.startCSSCoverage();
      await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
      await page.waitForTimeout(wait);
      const cov = await page.coverage.stopCSSCoverage();
      for (const e of cov) {
        const url = new URL(e.url).pathname;
        if (!url.endsWith('.css')) continue;
        let s = sheets.get(url);
        if (!s) { s = { length: e.text.length, text: e.text, ever: new Uint8Array(e.text.length), perRoute: new Map() }; sheets.set(url, s); }
        let used = 0;
        for (const r of e.ranges) { used += r.end - r.start; s.ever.fill(1, r.start, r.end); }
        const k = id || '(lobby)';
        s.perRoute.set(k, Math.max(s.perRoute.get(k) || 0, used)); // the larger of the two widths
      }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));
  await browser.close();
  server.close();

  const rows = [...sheets.entries()].map(([url, s]) => {
    const used = [...s.perRoute.values()].sort((a, b) => a - b);
    const median = used[used.length >> 1] || 0;
    const ever = s.ever.reduce((a, b) => a + b, 0);
    return { file: url.slice(1), bytes: s.length, gzip: zlib.gzipSync(Buffer.from(s.text), { level: 6 }).length, medianUsedPct: +(100 * median / s.length).toFixed(1), everUsedPct: +(100 * ever / s.length).toFixed(1), unusedEverBytes: s.length - ever, routesUsingAnything: used.filter((u) => u > 0).length };
  }).sort((a, b) => b.bytes - a.bytes);
  const fontRows = [...fonts.entries()].map(([u, r]) => ({ file: u.slice(1), size: fs.statSync(path.join(process.cwd(), u)).size, routes: r.size }));
  if (asJson) { console.log(JSON.stringify({ routes: routes.length, rows, fontRows })); return; }

  for (const unusedFile of unusedFiles) {
    const s = sheets.get('/' + unusedFile);
    if (!s) { console.error(`no coverage for ${unusedFile}`); process.exit(2); }
    // split into rules: depth-0 blocks, and depth-1 blocks inside @media / @supports / @container (keyframes and font-face stay whole)
    const chunks = [];
    const t = s.text;
    let depth = 0, start = 0, groupStart = -1;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '{') {
        if (depth === 0) { const head = t.slice(start, i).trim(); if (/^@(media|supports|container|layer)/.test(head)) groupStart = i; }
        depth++;
      } else if (c === '}') {
        depth--;
        if (depth === 0) { if (groupStart < 0) chunks.push([start, i + 1]); groupStart = -1; start = i + 1; }
        else if (depth === 1 && groupStart >= 0) { chunks.push([start, i + 1]); start = i + 1; }
      } else if (c === '/' && t[i + 1] === '*') { const e = t.indexOf('*/', i + 2); const end = e < 0 ? t.length : e + 2; if (depth === 0 || (depth === 1 && groupStart >= 0)) { if (t.slice(start, i).trim() === '') start = end; } i = end - 1; }
      else if (depth === 1 && groupStart >= 0 && c === '{') { /* nested rule inside a group */ }
    }
    const rows2 = chunks.map(([a, b]) => { let u = 0; for (let k = a; k < b; k++) u += s.ever[k]; return { text: t.slice(a, b).trim(), len: b - a, used: u }; }).filter((r) => r.used === 0);
    rows2.sort((x, y) => y.len - x.len);
    const total = rows2.reduce((n, r) => n + r.len, 0);
    console.log(`${unusedFile}: ${rows2.length} rules (${(total / 1024).toFixed(1)} KB of ${(s.length / 1024).toFixed(1)}) were not used by any route; the largest:`);
    for (const r of rows2.slice(0, 30)) console.log(`${String(r.len).padStart(6)} B  ${r.text.replace(/\s+/g, ' ').slice(0, 110)}`);
  }
  const kb = (n) => (n / 1024).toFixed(1).padStart(6);
  console.log(`CSS coverage on first load, ${routes.length} routes at ${WIDTHS.join(' and ')} px (a rule counts as used if any width uses it)`);
  console.log('file'.padEnd(22) + '   raw KB  gzip KB  median route uses  any route uses  never used (KB)');
  let raw = 0, gz = 0, never = 0;
  for (const r of rows) {
    raw += r.bytes; gz += r.gzip; never += r.unusedEverBytes;
    console.log(`${r.file.padEnd(22)} ${kb(r.bytes)}  ${kb(r.gzip)}  ${(r.medianUsedPct + '%').padStart(17)}  ${(r.everUsedPct + '%').padStart(14)}  ${kb(r.unusedEverBytes)}`);
  }
  console.log(`${'all'.padEnd(22)} ${kb(raw)}  ${kb(gz)}  never used by any route at either width: ${(never / 1024).toFixed(1)} KB raw (${(100 * never / raw).toFixed(0)}%)`);
  for (const f of fontRows) console.log(`font ${f.file}: ${kb(f.size).trim()} KB, fetched by ${f.routes} of ${routes.length} routes`);
});
