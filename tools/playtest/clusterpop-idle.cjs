// Cluster Pop idle grid playtest (games lane): before the first deal the nine cells show a dimmed spread of the game's own gems, labelled not dealt
// yet. The spread has no two touching gems of one color, so it implies no cluster, and no cell is lit. The first deal removes the idle state at once.
// Checks Cluster Pop and its Boost at 390 by 844 px.
// Usage: node tools/playtest/clusterpop-idle.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { watchLoads, wrongPictures } = require('./painted.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const ROUTES = ['clusterpop', 'clusterpopboost'];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const route of ROUTES) {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message)));
      watchLoads(page, route, failures);
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('section.game', { timeout: 15000 });
      // the gem pictures come with css/slotskin.css, which js/card-skin.js loads once the board is up
      await page.waitForFunction(() => /tile-forge/.test(getComputedStyle(document.querySelector('section.game .cp-cell')).backgroundImage), null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(400);
      const state = await page.evaluate(() => {
        const board = document.querySelector('section.game .cp-board');
        if (!board) return null;
        const cells = [...board.querySelectorAll('.cp-cell')].map((c) => ({
          color: (c.className.match(/\bc(\d)\b/) || [])[1] ?? null,
          hit: c.classList.contains('hit'),
          opacity: parseFloat(getComputedStyle(c).opacity),
        }));
        return { idle: board.classList.contains('idle'), label: board.getAttribute('aria-label') || '', cells };
      });
      checked++;
      const seen = failures.length;
      if (!state) failures.push(`${route}: board not found`);
      else {
        if (!state.idle) failures.push(`${route}: board lacks the idle class`);
        if (!/not dealt yet/i.test(state.label)) failures.push(`${route}: board label does not read as not dealt yet (${state.label})`);
        if (state.cells.length !== 9) failures.push(`${route}: idle grid has ${state.cells.length} cells, not nine`);
        if (state.cells.some((c) => c.color === null)) failures.push(`${route}: an idle cell shows no gem`);
        if (state.cells.some((c) => c.hit)) failures.push(`${route}: an idle cell is lit as a cluster`);
        if (state.cells.some((c) => !(c.opacity < 0.9))) failures.push(`${route}: idle gems are not dimmed`);
        // the nine cells are a 3 by 3 grid: no two gems of one color may touch along a side
        for (let i = 0; i < 9; i++) {
          const r = Math.floor(i / 3), col = i % 3;
          if (col < 2 && state.cells[i].color !== null && state.cells[i].color === state.cells[i + 1].color) failures.push(`${route}: idle gems ${i + 1} and ${i + 2} touch in one color`);
          if (r < 2 && state.cells[i].color !== null && state.cells[i].color === state.cells[i + 3].color) failures.push(`${route}: idle gems ${i + 1} and ${i + 4} touch in one color`);
        }
      }
      // each cell paints the gem picture of its color, and the picture loads
      const wrong = await wrongPictures(page, 'section.game .cp-cell', (i) => `/slotscenes/tile-forge-${state?.cells[i]?.color}.webp`, 9);
      failures.push(...wrong.map((w) => `${route}: ${w}`));
      if (failures.length === seen) console.log(`ok: ${route} shows a dimmed spread of nine gems before the first deal`);
      // the first deal removes the idle state at once
      await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
      await page.waitForTimeout(150);
      const afterDeal = await page.evaluate(() => {
        const board = document.querySelector('section.game .cp-board');
        return board ? board.classList.contains('idle') : null;
      });
      if (afterDeal !== false) failures.push(`${route}: the first deal did not clear the idle state (${afterDeal})`);
      if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
      await page.context().close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`checked ${checked} routes`);
  if (failures.length) {
    for (const f of failures) console.log('FAIL: ' + f);
    process.exit(1);
  }
  console.log('all idle gem grids shown');
});
