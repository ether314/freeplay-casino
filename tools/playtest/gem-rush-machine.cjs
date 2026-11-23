// Checks the Gem Rush machine (art lane, 2026-11-23): its reels show the HD sprites, spins land on real pictures,
// and the sins keep their own SVG symbols. Headless, about a minute.
//
// Usage: node tools/playtest/gem-rush-machine.cjs            (run from the repo root)
// Exit 0 when every check passes, 1 with the failed checks listed otherwise.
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

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await page.waitForTimeout(800);

    // 1. the reel pictures are the HD sprites and they have loaded
    const sprites = await page.$$eval('.machine-gem-rush .strip img', (imgs) => imgs.map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth })));
    check(sprites.length === 20, `Gem Rush shows its reel pictures (${sprites.length} cells: 5 reels, each a filler and three rows)`);
    check(sprites.every((s) => s.src.includes('assets/symbols-3d/webp/')), 'every Gem Rush cell uses the HD sprites (assets/symbols-3d/webp)');
    check(sprites.every((s) => s.w > 0), 'every HD sprite has loaded (no broken picture)');

    // 2. spins land and show a result, with every picture still loaded
    const bad = [];
    for (let n = 0; n < 6; n++) {
      await page.click('.machine-gem-rush .btn-spin');
      await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
      const after = await page.$$eval('.machine-gem-rush .strip img', (imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0).length);
      bad.push(after);
      await page.waitForTimeout(250);
    }
    check(bad.every((b) => b === 0), 'after six spins no reel picture failed to load');
    const line = await page.$eval('.machine-gem-rush .win-lines', (el) => el.textContent.trim());
    check(line.length > 0 && !/Spinning/.test(line), `a spin shows its result (last: "${line.slice(0, 60)}")`);

    // 3. the sins and Boost keep their own pictures (the dressing is for the base Gem Rush only)
    await page.goto(base + '#/pride', { waitUntil: 'load' });
    await page.waitForSelector('.strip img', { timeout: 15000 });
    await page.waitForTimeout(600);
    const sinSrc = await page.$$eval('.strip img', (imgs) => imgs.map((i) => i.getAttribute('src') || ''));
    check(sinSrc.length > 0 && sinSrc.every((s) => !s.includes('symbols-3d')), 'Pride keeps its own symbols (no HD sprites, no machine dressing)');
    check((await page.$('.machine-gem-rush')) === null, 'Pride does not carry the Gem Rush machine class');

    check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  } catch (e) {
    check(false, `the check ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`\n${failures.length} check(s) failed.`); process.exit(1); }
  console.log('\nGem Rush machine: all checks pass.');
});
