// Diagram boards playtest (casino item: diagram boards rendered pieces and larger), about a minute. It deals once on each of
// Ladder Climb, Link Up and Round Robin and checks what the change draws: the Ladder Climb marker is a rendered image that loads
// from assets/pieces/ (the rails and rungs already get their rendered layers from js/gloss-skin.js), and the Link Up and Round
// Robin cords are brass (a gold gradient stroke, url(#...)). It then checks the board is about 500 px wide at 1280x800 (419 px at
// 900x700, where the game column is that narrow) and 372 px or less at every other size, phones included, and that the Deal
// button sits in view without scrolling at 900x700 and 1280x800.
// Usage: node tools/playtest/diagram-pieces.cjs      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});

// Each game: its route, its board, and what a deal must show: a rendered image (Ladder Climb's marker) or a brass cord (the stroke is a url).
const GAMES = [
  { route: 'ladderclimb', board: '.ldc-board', svg: '.ldc-svg', done: '.ldc-svg image.ldc-marker', image: 'medal-lead.webp' },
  { route: 'linkup', board: '.lu-board', svg: '.lu-svg', done: '.lu-link.on', cord: '.lu-link.on' },
  { route: 'roundrobin', board: '.rr-board', svg: '.rr-svg', done: '.rr-match', cord: '.rr-match' },
];
// Each size: its width and height, the range its board width must fall in (the game column is 419 px wide at 900 px, so the
// board reaches 500 px from about 1100 px up), and whether the Deal button must be in view.
const SIZES = [
  { w: 1280, h: 800, want: [494, 506], deal: true },
  { w: 900, h: 700, want: [373, 500.5], deal: true },
  { w: 899, h: 800, want: [0, 372.5], deal: false },
  { w: 1280, h: 690, want: [0, 372.5], deal: false },
  { w: 390, h: 844, want: [0, 372.5], deal: false },
];

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = true;
  const fail = (msg) => { ok = false; console.log('FAIL ' + msg); };
  try {
    for (const g of GAMES) {
      const page0 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await page0.goto(base + '#/' + g.route, { waitUntil: 'load' });
      await page0.waitForSelector(g.board, { timeout: 15000 });
      await page0.locator('.chip').first().click();
      await page0.locator('button.big', { hasText: /^Deal$/ }).click();
      try {
        // 'attached', not the default 'visible': a flat or upright cord has an empty box, so Playwright never counts it as visible.
        await page0.waitForSelector(g.done, { state: 'attached', timeout: 30000 });
      } catch {
        fail(`${g.route}: nothing drawn after a deal (${g.done})`);
      }
      if (g.image) {
        const hrefs = await page0.$$eval(g.svg + ' image.ldc-marker', (els) => els.map((e) => e.getAttribute('href') || ''));
        if (!hrefs.some((h) => h.endsWith('/' + g.image))) fail(`${g.route}: the marker is not the rendered ${g.image} (hrefs ${JSON.stringify(hrefs)})`);
        const loads = await page0.evaluate(async (list) => Promise.all(list.map(async (u) => { const r = await fetch(u); return [u, r.ok, r.headers.get('content-type') || '']; })), hrefs);
        for (const [u, good, type] of loads) if (!good || !type.startsWith('image/')) fail(`${g.route}: ${u} did not load as an image (${type})`);
      }
      if (g.cord) {
        // The stroke must name a gradient that exists inside this board's svg; a url to a missing id paints nothing.
        const cord = await page0.$eval(g.cord, (el, boardSvg) => {
          const m = /url\(\s*["']?#([^"')\s]+)["']?\s*\)/.exec(getComputedStyle(el).stroke);
          if (!m) return { stroke: getComputedStyle(el).stroke, tag: null };
          const grad = document.getElementById(m[1]);
          return { stroke: getComputedStyle(el).stroke, id: m[1], tag: grad ? grad.tagName.toLowerCase() : null, inside: !!(grad && grad.closest('svg')) && !!grad.closest(boardSvg) };
        }, g.svg).catch(() => null);
        if (!cord || !cord.id) fail(`${g.route}: the cord is not the brass gradient (stroke ${cord && cord.stroke})`);
        else if (cord.tag !== 'lineargradient' || !cord.inside) fail(`${g.route}: the cord's gradient #${cord.id} is missing from the board (tag ${cord.tag})`);
      }
      await page0.close();

      for (const s of SIZES) {
        const page = await browser.newPage({ viewport: { width: s.w, height: s.h } });
        await page.goto(base + '#/' + g.route, { waitUntil: 'load' });
        await page.waitForSelector(g.board, { timeout: 15000 });
        const width = await page.$eval(g.board, (el) => el.getBoundingClientRect().width);
        if (width < s.want[0] || width > s.want[1]) fail(`${g.route} at ${s.w}x${s.h}: board ${width.toFixed(1)} px, want ${s.want[0]} to ${s.want[1]}`);
        if (s.deal) {
          const deal = await page.evaluate(() => {
            const b = [...document.querySelectorAll('button.big')].find((e) => e.textContent.trim() === 'Deal');
            if (!b) return null;
            const r = b.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
          });
          if (!deal) fail(`${g.route} at ${s.w}x${s.h}: no Deal button`);
          else if (deal.bottom > deal.vh || deal.top < 0) fail(`${g.route} at ${s.w}x${s.h}: Deal button ${deal.bottom.toFixed(0)} px bottom, viewport ${deal.vh} px`);
        }
        await page.close();
      }
      console.log(`${g.route}: pieces, sizes and Deal checked`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(ok ? 'diagram pieces: PASS' : 'diagram pieces: FAIL');
  process.exit(ok ? 0 : 1);
})();
