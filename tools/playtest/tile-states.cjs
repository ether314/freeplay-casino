// Lobby tile checks for the 3D tiles. Three checks, each printed and each saved as a screenshot:
//   row    the Roulette tile at 1280 px: its size and the tiles beside it in the same row (a 3D tile must keep its size beside its neighbours)
//   hover  the Roulette tile at 390 px: the wheel while the tile is hovered and turning, against the tile's edges (the wheel's rotated box can be
//          wider than the wheel drawn, so the screenshot is read as well as the box)
//   tile   the Gem Rush 3D tile at a given width (default 320 px): the picture and the copy in the tile
//
// Usage: node tools/playtest/tile-states.cjs [--out=DIR] [--check=row,hover,tile] [--row-width=1280] [--tile-width=320] [--route=roulette] [--hover-width=390]    (the screens go to --out, default the system temp folder)
// Run it from the repo root. Needs Playwright with Chromium. About a minute.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const out = path.resolve(flag('out', path.join(os.tmpdir(), 'freeplay-tile-states')));
const checks = flag('check', 'row,hover,tile').split(',');
const tileWidth = +flag('tile-width', 320);
const hoverRoute = flag('route', 'roulette');
const hoverWidth = +flag('hover-width', 390);
const rowWidth = +flag('row-width', 1280);
fs.mkdirSync(out, { recursive: true });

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
  let failures = 0;
  const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
  const open = async (width, height, dpr) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    return { ctx, page };
  };

  if (checks.includes('row')) {
    const { ctx, page } = await open(rowWidth, rowWidth < 900 ? 1024 : 900, 1);
    const row = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('a.tile[href^="#/"]')].map((t) => { const r = t.getBoundingClientRect(); return { id: t.getAttribute('href').slice(2), x: r.left, y: r.top, w: r.width, h: r.height }; });
      const rl = boxes.find((b) => b.id === 'roulette');
      return rl ? boxes.filter((b) => Math.abs(b.y - rl.y) < 20).map((b) => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })) : null;
    });
    if (!row) check(false, 'row: the Roulette tile is not on the lobby');
    else {
      const sizes = new Set(row.map((b) => `${b.w}x${b.h}`));
      check(sizes.size === 1, `row at ${rowWidth} px: the Roulette tile beside its neighbours: ${row.map((b) => `${b.id} ${b.w}x${b.h}`).join(', ')}`);
      const tile = page.locator('a.tile[href="#/roulette"]').first();
      await tile.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await tile.screenshot({ path: path.join(out, `row-roulette-${rowWidth}.png`) });
    }
    await ctx.close();
  }

  if (checks.includes('hover')) {
    const { ctx, page } = await open(hoverWidth, 844, 2);
    const tile = page.locator(`a.tile[href="#/${hoverRoute}"]`).first();
    await tile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const edges = () => page.evaluate((route) => {
      const t = document.querySelector(`a.tile[href="#/${route}"]`); const w = t.querySelector('.mini-wheel');
      const tr = t.getBoundingClientRect(); const wr = w.getBoundingClientRect();
      return { tile: [tr.left, tr.top, tr.right, tr.bottom], wheel: [wr.left, wr.top, wr.right, wr.bottom], turn: getComputedStyle(w).transform };
    }, hoverRoute);
    await tile.hover();
    await page.waitForTimeout(350); // a third of the way through the turn
    const mid = await edges();
    const drawnInside = mid.wheel[0] >= mid.tile[0] && mid.wheel[2] <= mid.tile[2];
    check(drawnInside, `hover ${hoverRoute} at ${hoverWidth} px: the wheel mid-turn (${mid.turn === 'none' ? 'no turn' : 'turning'}) keeps inside the tile's left and right edges; its box top ${Math.round(mid.wheel[1])} against the tile's top ${Math.round(mid.tile[1])} (rotated box, read on the screenshot)`);
    await tile.screenshot({ path: path.join(out, `hover-${hoverRoute}-${hoverWidth}-mid.png`) });
    await ctx.close();
  }

  if (checks.includes('tile')) {
    const { ctx, page } = await open(tileWidth, 844, 2);
    const tile = page.locator('a.tile[href="#/gem3d"]').first();
    await tile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    // the light rays bleed past the tile on purpose. A symbol counts by its drawn pixels (its alpha), not its image box: the box has transparent margin, and the
    // art's overflow hidden clips that margin without cutting the picture
    const over = await page.evaluate(() => {
      const t = document.querySelector('a.tile[href="#/gem3d"]'); const tr = t.getBoundingClientRect();
      const drawnBox = (e) => {
        const box = e.getBoundingClientRect();
        if (e.tagName.toUpperCase() !== 'IMG' || !e.complete || !e.naturalWidth) return box;
        const c = document.createElement('canvas'); c.width = e.naturalWidth; c.height = e.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        try { g.drawImage(e, 0, 0); } catch (err) { return box; }
        const px = g.getImageData(0, 0, c.width, c.height).data;
        let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return box;
        const sx = box.width / c.width, sy = box.height / c.height;
        return { left: box.left + x0 * sx, right: box.left + (x1 + 1) * sx, top: box.top + y0 * sy, bottom: box.top + (y1 + 1) * sy };
      };
      return [...t.querySelectorAll('.art img, .art svg, .art canvas')].map((e) => { const r = drawnBox(e); return Math.max(tr.left - r.left, r.right - tr.right, 0); });
    });
    const worst = over.length ? Math.max(...over) : 0;
    check(worst <= 4, `tile: the Gem Rush 3D symbols are inside the tile at ${tileWidth} px (the largest drawn overhang is ${worst.toFixed(1)} px, against a 4 px margin; the rays bleed by design)`);
    await tile.screenshot({ path: path.join(out, `tile-gem3d-${tileWidth}.png`) });
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(failures ? `${failures} check(s) failed; screens in ${out}` : `all checks passed; screens in ${out}`);
  process.exitCode = failures ? 1 : 0;
});
