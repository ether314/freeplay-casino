// Checks that every asset the app refers to exists and loads.
//
// A missing image, model or font does not raise a page error, so tools/playtest/smoke.cjs cannot see it. Two passes:
//   1. Static: every literal `assets/...` path in js/, css/ and index.html, and every icon in assets/manifest.webmanifest, must exist on disk. A path that stops at a `${...}` template (for example
//      `assets/symbols/${name}.svg`) or at a folder name counts as a reference to the whole folder, so those folders are not reported as unused.
//   2. Crawl: visit every route linked from the lobby and report any response with a 4xx or 5xx status and any request that failed.
// It also lists files under assets/ that nothing refers to. That is a report, not a verdict: a file can be referenced in a way a text search cannot see.
//
// Usage: node tools/assets/check-assets.cjs [--static] [--routes=id,id]      (--static skips the crawl; --routes limits it to those routes)
// Exit code 1 if a literal path is missing or the crawl saw a failed request. Needs Playwright with Chromium for the crawl (npm i -g playwright).
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const walk = (dir, filter) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return e.name === 'node_modules' || e.name === '.git' ? [] : walk(p, filter);
  return filter(p) ? [p] : [];
});
const rel = (p) => path.relative(root, p).split(path.sep).join('/');

// ---- 1. static ----
const sources = [...walk(path.join(root, 'js'), (p) => p.endsWith('.js')), ...walk(path.join(root, 'css'), (p) => p.endsWith('.css')), path.join(root, 'index.html')];
const literal = new Map(); // path -> files that mention it
const prefixes = new Set();
for (const file of sources) {
  const text = fs.readFileSync(file, 'utf8');
  // (?<!tools\/) skips the generators' own paths, which comments mention (tools/assets/coinfaces.py is not an asset)
  for (const m of text.matchAll(/(?<!tools\/)assets\/[A-Za-z0-9_\-.\/]*/g)) {
    let ref = m[0];
    const next = text[m.index + ref.length];
    if (next === '$' || !/\.[A-Za-z0-9]+$/.test(ref)) {
      // a folder or a template prefix; a bare `assets/` (a comment saying "under assets/") would mark every file as referenced, so it is ignored
      const pre = ref.endsWith('/') ? ref : ref + '/';
      if (pre !== 'assets/') prefixes.add(pre);
      continue;
    }
    ref = ref.replace(/[.\/]+$/, '');
    // a numbered file named with a placeholder (`face-N.png`, `face-N-128.webp`, `die-N.png`, in a comment that says which picture a numbered file is) is a pattern, not a path: the real files are face-1 to face-6 and die-1 to die-6 (round-sixty-seven)
    if (/-N[-.]/.test(ref)) continue;
    if (!literal.has(ref)) literal.set(ref, new Set());
    literal.get(ref).add(rel(file));
  }
}
// the web manifest names its icons relative to its own folder (assets/), so they have no `assets/` prefix for the search above to find
const manifestPath = path.join(root, 'assets', 'manifest.webmanifest');
if (fs.existsSync(manifestPath)) {
  for (const icon of JSON.parse(fs.readFileSync(manifestPath, 'utf8')).icons || []) {
    const ref = 'assets/' + icon.src.replace(/^\.\//, '');
    if (!literal.has(ref)) literal.set(ref, new Set());
    literal.get(ref).add('assets/manifest.webmanifest');
  }
}
let failures = 0;
for (const [ref, files] of literal) {
  if (!fs.existsSync(path.join(root, ref))) {
    failures++;
    console.log(`MISSING   ${ref}   (named in ${[...files].join(', ')})`);
  }
}
console.log(`static: ${literal.size} literal asset paths checked, ${prefixes.size} folder or template prefixes noted`);

const assetFiles = walk(path.join(root, 'assets'), () => true).map(rel).filter((p) => !p.startsWith('assets/vendor/'));
const unreferenced = assetFiles.filter((f) => !literal.has(f) && ![...prefixes].some((pre) => f.startsWith(pre)));
console.log(`unreferenced (report only): ${unreferenced.length} of ${assetFiles.length} files under assets/ (excluding vendor)`);
for (const f of unreferenced) console.log('  ' + f);

if (process.argv.includes('--static')) {
  console.log(failures ? `static check FAILED: ${failures} missing asset path(s)` : `static check passed: ${literal.size} asset paths exist`);
  process.exit(failures ? 1 : 0);
}

// ---- 2. crawl ----
const { chromium } = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const bad = new Map();
  const note = (route, what) => { const k = what; if (!bad.has(k)) bad.set(k, new Set()); bad.get(k).add(route); };
  const visit = async (route, url) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    page.on('response', (r) => { if (r.status() >= 400) note(route, `${r.status()} ${r.url().replace(base, '')}`); });
    page.on('requestfailed', (r) => note(route, `failed ${r.url().replace(base, '')}`));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const links = route === '(lobby)' ? await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]) : [];
    await page.close();
    return links;
  };
  const only = (process.argv.find((a) => a.startsWith('--routes=')) || '').slice(9).split(',').filter(Boolean);
  const found = await visit('(lobby)', base);
  const routes = only.length ? only : found;
  for (const id of routes) await visit(id, base + '#/' + id);
  for (const [what, where] of bad) {
    failures++;
    console.log(`CRAWL     ${what}   (on ${[...where].slice(0, 4).join(', ')}${where.size > 4 ? ' and ' + (where.size - 4) + ' more' : ''})`);
  }
  console.log(`crawl: the lobby and ${routes.length} routes visited, ${bad.size} distinct failing requests`);
  console.log(failures ? `asset check FAILED: ${failures} problem(s)` : `asset check passed: ${literal.size} paths exist and the lobby and ${routes.length} routes load with no failed request`);
  await browser.close();
  server.close();
  process.exit(failures ? 1 : 0);
});
