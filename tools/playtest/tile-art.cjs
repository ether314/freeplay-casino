// The lobby tiles' pictures, checked on the lobby at a width. Two findings:
//   BLANK     the tile's art has no drawn picture: nothing but its light rays. (The Sic Bo tiles were blank in the lobby for this reason: their dice were
//             styled on the Craps route, which the lobby does not load, and nothing checked it.)
//   OVERFLOW  a picture of the art leaves the art's box by more than 4 px (the art is cut there; a deliberate overhang is decided in docs/lanes/art.md).
//             An image counts by its drawn pixels (its alpha), not its box: a box has transparent margin, which the art's overflow hidden clips without cutting the picture.
// A picture is an element that paints: an image, an SVG, a canvas, or an element with a background image, or a styled element with a visible box (the dice,
// the cards, the symbols, the chips). The rays (`.art-rays`) and the tile's badge do not count.
//
// Usage: node tools/playtest/tile-art.cjs [--width=390] [--jobs=4] [tileId ...]     (no ids: every tile on the lobby)
// Run it from the repo root. Needs Playwright with Chromium. About half a minute for every tile.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const width = +flag('width', 390);
const jobs = +flag('jobs', 4);
const given = args.filter((a) => !a.startsWith('--'));
const dir = process.cwd();

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width, height: 844 } })).newPage();
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  // every tile on the page, by its route id (the tile links to it)
  const ids = given.length ? given : await page.evaluate(() => [...new Set([...document.querySelectorAll('a.tile[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)))]);
  const findings = [];
  let next = 0;
  const worker = async () => {
    const pg = await (await browser.newContext({ viewport: { width, height: 844 } })).newPage();
    await pg.goto(base, { waitUntil: 'load' });
    await pg.waitForTimeout(1500);
    while (next < ids.length) {
      const id = ids[next++];
      // the lobby builds a tile's art when the tile nears the screen (ui lane, section 120): scroll the tile in, then wait for its art
      await pg.evaluate((id) => { const t = document.querySelector(`a.tile[href="#/${id}"]`); if (t) t.scrollIntoView({ block: 'center' }); }, id);
      await pg.waitForFunction((id) => { const t = document.querySelector(`a.tile[href="#/${id}"]`); return !t || !!t.querySelector('.art'); }, id, { timeout: 3000 }).catch(() => {});
      const res = await pg.evaluate((id) => {
        const tile = document.querySelector(`a.tile[href="#/${id}"]`);
        if (!tile) return { missing: true };
        tile.scrollIntoView({ block: 'center' });
        const art = tile.querySelector('.art');
        if (!art) return { noArt: true };
        const ar = art.getBoundingClientRect();
        const visible = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false; } return true; };
        const paints = (e) => {
          const s = getComputedStyle(e);
          const tag = e.tagName.toUpperCase(); // SVG elements are lowercase in an HTML document
          if (tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS' || tag === 'PATH') return true;
          if (s.backgroundImage && s.backgroundImage !== 'none') return true;
          const r = e.getBoundingClientRect();
          return r.width >= 6 && r.height >= 6 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.borderTopWidth !== '0px' || s.boxShadow !== 'none');
        };
        const parts = [...art.querySelectorAll('*')].filter((e) => !e.closest('.art-rays') && !e.classList.contains('art-rays') && visible(e) && paints(e));
        const blank = parts.length === 0;
        // an image's drawn pixels (its alpha bounds); any other element's box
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
          return { left: box.left + x0 * sx, right: box.left + (x1 + 1) * sx, top: box.top + y0 * sy, bottom: box.top + (y1 + 1) * sy, width: (x1 + 1 - x0) * sx, height: (y1 + 1 - y0) * sy };
        };
        const overflow = [];
        for (const e of parts) {
          const r = drawnBox(e);
          if (r.width < 6 || r.height < 6) continue;
          const over = Math.max(ar.left - r.left, r.right - ar.right, ar.top - r.top, r.bottom - ar.bottom, 0);
          if (over > 4) overflow.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0] || '-'} by ${Math.round(over)}px`);
        }
        return { blank, parts: parts.length, overflow: overflow.slice(0, 4), artCls: String(art.className).split(' ').slice(0, 3).join('.') };
      }, id);
      if (res.missing) { findings.push({ id, kind: 'MISSING', detail: 'no tile on the lobby' }); continue; }
      if (res.noArt) { findings.push({ id, kind: 'NO ART', detail: 'the tile has no art element' }); continue; }
      if (res.blank) findings.push({ id, kind: 'BLANK', detail: `only its rays (${res.artCls})` });
      if (res.overflow.length) findings.push({ id, kind: 'OVERFLOW', detail: res.overflow.join('; ') });
    }
    await pg.context().close();
  };
  await Promise.all(Array.from({ length: Math.min(jobs, ids.length) }, worker));
  await browser.close();
  server.close();
  findings.sort((a, b) => a.id.localeCompare(b.id));
  for (const f of findings) console.log(`${f.kind.padEnd(8)} ${f.id.padEnd(20)} ${f.detail}`);
  console.log(`${findings.length} finding(s) on ${ids.length} tile(s) at ${width} px`);
  process.exitCode = findings.length ? 1 : 0;
});
