// A screenshot for each lane asset that has none (art lane, 2026-11-24). The "Done when" rule of docs/lanes/art.md: each asset has a screenshot
// under screenshots/ named asset-<name>.png. Each asset is drawn alone on a dark background at 2x (its own alpha and edges show; nothing else of the game
// is in the frame), and an existing screenshot with that name is never overwritten.
//
// Usage: node tools/playtest/asset-shots.cjs [name ...]   (no names: every asset family that has no screenshot yet). Run from the repo root.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'screenshots');
// The lane's asset families (the picture folders below), found from the files, so a new asset is picked up without a list here. A family is a file's name
// without its extension and without the art's variant suffixes (-288, -halo, -seal, -win, -burst), so a family's 288 px copy and its glow share its screenshot.
const ROOTS = ['assets/3d', 'assets/machine', 'assets/girls/3d', 'assets/symbols', 'assets/symbols-3d', 'assets/sins'];
const SUFFIX = /-(288|halo|seal|win|burst)$/;
function familyNames() {
  const names = new Set();
  for (const r of ROOTS) {
    const dir = path.join(ROOT, r);
    if (!fs.existsSync(dir)) continue;
    for (const f of walk(dir)) {
      if (!/\.(glb|webp|svg|png)$/.test(f)) continue;
      let b = path.basename(f).replace(/\.[a-z]+$/, '');
      for (let i = 0; i < 3; i++) b = b.replace(SUFFIX, '');
      names.add(b);
    }
  }
  return [...names].sort();
}
const EXT = ['.webp', '.svg', '.png'];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const assetFiles = walk(path.join(ROOT, 'assets'));
function find(name) {
  for (const ext of EXT) {
    const hit = assetFiles.find((f) => path.basename(f) === name + ext);
    if (hit) return path.relative(ROOT, hit).split(path.sep).join('/');
  }
  return null;
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});

(async () => {
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : familyNames();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 2 });
  let made = 0, skipped = 0, missing = [];
  for (const name of wanted) {
    const out = path.join(OUT, `asset-${name}.png`);
    if (fs.existsSync(out)) { skipped++; continue; }
    const file = find(name);
    if (!file) { missing.push(name); continue; }
    // the picture alone on the dark background (the page is about:blank, so the picture is fetched from the local server above)
    await page.setContent(`<body style="margin:0;background:#1a1033;width:480px;height:480px;display:grid;place-items:center">` +
      `<img src="${base}${file}" style="max-width:400px;max-height:400px;display:block"></body>`, { waitUntil: 'load' });
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(150);
    // refuse a blank picture: the image must be on the page and decoded (a page without it was saved as a white square once)
    const drawn = await page.evaluate(() => { const i = document.querySelector('img'); return !!i && i.complete && i.naturalWidth > 0; });
    if (!drawn) { console.log(`NOT DRAWN, not written: ${name} <- ${file}`); missing.push(name); continue; }
    await page.screenshot({ path: out });
    made++;
    console.log(`asset-${name}.png  <- ${file}`);
  }
  await browser.close();
  server.close();
  console.log(`made ${made}, already had one ${skipped}${missing.length ? `, no file for: ${missing.join(', ')}` : ''}`);
  process.exitCode = missing.length ? 1 : 0;
})();
