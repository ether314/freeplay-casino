// A screenshot for each lane asset that has none (art lane, 2026-11-24). The "Done when" rule of docs/lanes/art.md: each asset has a screenshot
// under screenshots/ named asset-<name>.png. Each asset is drawn alone on a dark background at 2x (its own alpha and edges show; nothing else of the game
// is in the frame), and an existing screenshot with that name is never overwritten.
//
// Usage: node tools/playtest/asset-shots.cjs [name ...]   (no names: every name in NAMES that has no screenshot yet). Run from the repo root.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'screenshots');
// the asset names that have no screenshot yet (the list of 2026-11-24); a name maps to its picture in assets/ (webp or svg first, then png)
const NAMES = ['archer', 'astronaut', 'bell-gold', 'bulb-ring', 'bulb-ring-wide', 'chef', 'cherry', 'coin-pile', 'envy', 'explorer', 'gemrush-frame',
  'gemrush-plaque', 'glow-ring', 'gluttony', 'grape', 'greed', 'halo', 'lemon', 'logo-gem-rush', 'lust', 'mage', 'musician', 'painter', 'queen',
  'reel-glass', 'reel-velvet', 'reel-velvet-1024', 'roulette-wheel', 'sloth', 'spin-gem', 'stage-gem', 'stage-gem-portrait', 'star-burst',
  'window-bezel', 'wrath'];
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
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : NAMES;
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
    await page.screenshot({ path: out });
    made++;
    console.log(`asset-${name}.png  <- ${file}`);
  }
  await browser.close();
  server.close();
  console.log(`made ${made}, already had one ${skipped}${missing.length ? `, no file for: ${missing.join(', ')}` : ''}`);
  process.exitCode = missing.length ? 1 : 0;
})();
