// Every game screen's elements that run past the screen's own sides (art lane, round one hundred and eighteen, item V118-A).
// The page's sideways scroll is checked by tools/ui/audit.cjs; this checks what the screen clips inside the page: a picture, a
// plaque or a label that is wider than its screen's column, and so is cut at the edge (the Hold & Win Grand plaque at 320 px was one).
// For each route in the lobby it opens the screen, waits for its `.game` root, and lists the elements inside that root whose box
// extends past its left or right edge by more than 2 px. Top and bottom are not checked: a page may scroll down.
//
// Usage: [WIDTH=320] node tools/playtest/art-spill.cjs [route ...]    (from the repo root; default WIDTH 320; no routes: every lobby route)
// Output: one line per route that spills, and a summary. A measurement: it exits 0, and the list goes to the notes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const WIDTH = Number(process.env.WIDTH) || 320;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  fs.readFile(f, (err, data) => { if (err) { res.statusCode = 404; return res.end(); } res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(data); });
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 844 }, deviceScaleFactor: 1 });
  let routes = process.argv.slice(2);
  if (!routes.length) {
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)))]);
  }
  let spilling = 0, noRoot = 0;
  for (const id of routes) {
    await page.goto(`${base}#/${id}`, { waitUntil: 'load' });
    const hasRoot = await page.waitForSelector('.game', { timeout: 4000 }).then(() => true).catch(() => false);
    if (!hasRoot) { noRoot++; continue; }
    await page.waitForTimeout(350);
    const hits = await page.evaluate(() => {
      const root = document.querySelector('.game');
      const cr = root.getBoundingClientRect();
      const out = [];
      for (const el of root.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const over = Math.max(r.right - cr.right, cr.left - r.left);
        if (over > 2) out.push({ tag: el.tagName.toLowerCase(), cls: String(el.getAttribute('class') || '').split(' ').slice(0, 2).join('.').slice(0, 36), over: Math.round(over) });
      }
      out.sort((a, b) => b.over - a.over);
      return out.slice(0, 3);
    });
    if (hits.length) {
      spilling++;
      console.log(`${id.padEnd(22)} ${hits.map((h) => `${h.tag}.${h.cls} ${h.over}px`).join('; ')}`);
    }
  }
  console.log(`\n${WIDTH} px: ${routes.length} routes; ${spilling} spill past the screen's sides; ${noRoot} have no .game root`);
  await browser.close();
  server.close();
})().catch((e) => { console.error('failed:', e.message); process.exit(1); });
