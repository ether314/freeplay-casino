// Finds game boards that sit on a bare page: the piece containers (dice, cards, reels, grids, stages) with no picture behind them.
//
// Every route is loaded at 390 px and each play surface from the list below is looked for. A surface counts as having a picture when it, or an ancestor inside the game's own root (`.game`,
// `.mg`, `.pg-page`), has a computed background-image with a `url(` in it: a backdrop, a felt, or a designed pattern. A surface with none is reported with its route and selector.
// A surface counts as having a picture when one of the pieces inside it draws one (Horse Race's lanes each draw the turf). A surface that holds a canvas (Gem Stack, Pachinko and the like paint their picture on it) is "not checked", and so is a bare canvas: their pixels are not in the CSS. The number of such routes is printed.
//
// It is a note, not a verdict: a board can be deliberately plain. Its job is to show the next bare board, so a person can decide. `--strict` exits 1 if any board is bare.
// Usage: node tools/assets/check-boards.cjs [--width=390] [--jobs=3] [--json] [--strict] [routeId ...]      (the id - is the lobby; no ids: every route linked from the lobby)
// Run it from the repo root (or from a `git archive` copy with `--dir=...`). Needs Playwright with Chromium. About 4 minutes for all routes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const width = +flag('width', 390);
const jobs = +flag('jobs', 3);
const dir = path.resolve(flag('dir', '.'));
const asJson = args.includes('--json');
const strict = args.includes('--strict');
const given = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));

// the play surfaces: piece containers the games draw their pieces in
const SURFACES = [
  '.ck-screen', '.hl-slot', '.sd-reels', '.cs-reels', '.lr-coins', '.vk-cards', '.vk-doors', '.mn-grid', '.kn-board', '.lt-panel', '.gp-grid', '.wg-grid',
  '.gw-board', '.gs-screen', '.st-board', '.gc-field', '.mg-stage', '.dice-screen', '.tcp-hand', '.hr-track', '.dice-board', '.bj-screen', '.bj-table',
];
const ROOT = '.game, .mg, .pg-page';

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
  let routes = given;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const findings = [];
  const notChecked = [];
  let next = 0;
  const worker = async () => {
    while (next < routes.length) {
      const id = routes[next++];
      const ctx = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
      await page.waitForTimeout(1000);
      const result = await page.evaluate(({ SURFACES, ROOT }) => {
        const hasUrl = (el) => {
          // a picture on a piece inside the surface counts too: Horse Race's lanes each draw the track's turf
          for (const d of el.querySelectorAll('*')) if ((getComputedStyle(d).backgroundImage || '').includes('url(')) return true;
          for (let e = el; e && e !== document.body; e = e.parentElement) {
            const bg = getComputedStyle(e).backgroundImage || '';
            if (bg.includes('url(')) return true;
            if (e.matches && e.matches(ROOT)) break; // the game's own root is the edge of the search
          }
          return false;
        };
        const seen = new Set();
        const bare = [];
        const onCanvas = []; // a surface that holds a canvas: its picture is painted on the canvas, not in CSS
        const canvases = [...document.querySelectorAll('canvas')].filter((c) => { const r = c.getBoundingClientRect(); const s = getComputedStyle(c); return r.width > 8 && r.height > 8 && s.visibility !== 'hidden' && s.display !== 'none' && !c.closest('.ambient'); }).length;
        for (const sel of SURFACES) {
          for (const el of document.querySelectorAll(sel)) {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            if (r.width < 60 || r.height < 30 || s.display === 'none' || s.visibility === 'hidden') continue;
            if (el.closest('.ambient')) continue;
            // one report per route and selector, from its first visible instance
            if (seen.has(sel)) continue;
            seen.add(sel);
            if (el.querySelector('canvas')) { onCanvas.push(sel); continue; }
            if (!hasUrl(el)) bare.push(sel);
          }
        }
        const root = document.querySelector('.game, .mg, .pg-page');
        return { game: root ? (root.className.toString().split(' ').find((c) => c !== 'game' && c !== 'mg' && c !== 'pg-page') || root.className.toString().split(' ')[0]) : '', bare, onCanvas, canvases };
      }, { SURFACES, ROOT });
      if (result.bare.length) findings.push({ route: id || '(lobby)', game: result.game, surfaces: result.bare });
      if (result.canvases || result.onCanvas.length) notChecked.push({ route: id || '(lobby)', canvases: result.canvases, surfaces: result.onCanvas });
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, routes.length) }, worker));
  await browser.close();
  server.close();

  findings.sort((a, b) => a.route.localeCompare(b.route));
  if (asJson) {
    console.log(JSON.stringify({ routes: routes.length, bare: findings, canvasesNotChecked: notChecked }, null, 1));
    process.exitCode = strict && findings.length ? 1 : 0;
    return;
  }
  for (const f of findings) console.log(`BARE  ${f.route.padEnd(20)} ${f.surfaces.join(', ')}`);
  console.log(`${findings.length} route(s) with a bare play surface, of ${routes.length}; ${notChecked.length} route(s) have a canvas or a surface that holds one, not checked here`);
  process.exitCode = strict && findings.length ? 1 : 0;
});
