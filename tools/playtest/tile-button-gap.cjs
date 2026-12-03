// The gap between each lobby tile's title and its ENTER label, and the ENTER pill's edge against the tile's edge, measured
// on the glyphs (art lane, round 252, item VW5). A screenshot cannot give these numbers: the title's box and the pill's box are
// wider than their text. Read this before writing that a title and ENTER collide.
//
// Usage: node tools/playtest/tile-button-gap.cjs [TILE_TITLE]    (default: Penalty Shootout; ALL=1 checks every tile)
// For each width it prints: the title's last glyph, the ENTER label's first glyph, the glyph gap in px (negative = the two
// overlap sideways), whether they overlap vertically, and how far the ENTER pill's right edge is inside the tile's right edge.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const TITLE = process.argv[2] || 'Penalty Shootout';
const ALL = process.env.ALL === '1';
const WIDTHS = [[390, 844], [320, 568], [768, 1024], [1280, 800], [1366, 768]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const MEASURE = ([title, all]) => {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('^' + title.trim().split(/\s+/).map(esc).join('\\s+') + '$');
  const titles = [...document.querySelectorAll('.tile-title')].filter((x) => all || re.test(x.textContent.trim()));
  const rows = [];
  for (const title of titles) {
    const tile = title.closest('.tile');
    if (!tile) continue;
    const leaves = [...tile.querySelectorAll('*')].filter((e) => e.children.length === 0);
    const enter = leaves.find((e) => e.textContent.trim().toUpperCase() === 'ENTER');
    if (!enter) continue;
    const rt = document.createRange(); rt.selectNodeContents(title);
    const re2 = document.createRange(); re2.selectNodeContents(enter);
    const a = rt.getBoundingClientRect(), b = re2.getBoundingClientRect(), t = tile.getBoundingClientRect();
    const pill = enter.parentElement.getBoundingClientRect();
    rows.push({
      name: title.textContent.trim(),
      glyphGap: Math.round(b.left - a.right),
      overlapY: Math.round(Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))),
      pillInsetRight: Math.round(t.right - pill.right),
    });
  }
  return rows;
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
  let worst = null, same = 0, total = 0;
  for (const [w, h] of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    for (let y = 0; y < 30; y++) { await page.evaluate(() => window.scrollBy(0, 300)); await page.waitForTimeout(80); }
    await page.waitForTimeout(800);
    const rows = await page.evaluate(MEASURE, [TITLE, ALL]);
    if (!rows.length) console.log(`${w}x${h}: no tile titled "${TITLE}" found`);
    total += rows.length;
    for (const r of rows) {
      console.log(`${w}x${h} ${r.name.padEnd(20)} glyph gap ${String(r.glyphGap).padStart(4)} px, overlap in y ${r.overlapY} px, ENTER pill inset ${r.pillInsetRight} px`);
      if (r.overlapY > 0) same++;
      if (r.overlapY > 0 && (!worst || r.glyphGap < worst.glyphGap)) worst = { ...r, width: `${w}x${h}` };
    }
    await page.close();
  }
  console.log(`${same} of ${total} title/ENTER pairs share a row (the only ones that can collide)`);
  if (worst) console.log(`smallest same-row glyph gap: ${worst.glyphGap} px at ${worst.width} (${worst.name})`);
  await browser.close();
  server.close();
  process.exit(0);
});
