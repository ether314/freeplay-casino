// Idle boards playtest: before the first deal, the two peg and pile boards that were blank show sample pieces, dimmed and labelled not yet placed or
// not dropped yet. Tower Moves shows four disks stacked on peg A (Moves: 0); Coin Towers shows one sample coin on each of six piles. Neither reads as
// dealt (no done class, no win or lose), and the first deal removes the idle class and replaces the sample. Checks each route and its Boost twin at 390 by 844 px.
// Usage: node tools/playtest/idle-boards.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
// pieces: the piece selector; want: what the idle state must show; label: the aria-label words the idle board must carry
const GAMES = [
  { id: 'towermoves', board: '.tm-board', pieces: '.tm-disk', label: /not placed yet/i, want: (s) => s.pieces === 4 && s.onPegA === 4 && s.counter === 'Moves: 0' },
  { id: 'cointowers', board: '.cot-board', pieces: '.cot-coin', label: /not dropped yet/i, want: (s) => s.pieces === 6 && s.perCol.every((n) => n === 1) },
];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const g of GAMES) {
      for (const route of [g.id, g.id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await page.waitForTimeout(400);
        const state = await page.evaluate((s) => {
          const board = document.querySelector('section.game ' + s.board);
          if (!board) return null;
          const pieces = [...board.querySelectorAll(s.pieces)];
          const perCol = [...board.querySelectorAll('.cot-col')].map((c) => c.querySelectorAll('.cot-coin').length);
          const counter = board.querySelector('.tm-count');
          const msg = document.querySelector('.dice-message');
          return {
            idle: board.classList.contains('idle'),
            label: board.getAttribute('aria-label') || '',
            pieces: pieces.length,
            onPegA: pieces.filter((p) => p.getAttribute('data-peg') === '0').length,
            counter: counter ? counter.textContent : '',
            perCol,
            opacity: pieces.length ? parseFloat(getComputedStyle(pieces[0]).opacity) : 1,
            done: board.classList.contains('done'),
            msgClass: msg ? msg.className : '',
          };
        }, { board: g.board, pieces: g.pieces });
        checked++;
        const seen = failures.length;
        if (!state) failures.push(`${route}: board not found (${g.board})`);
        else {
          if (!state.idle) failures.push(`${route}: board lacks the idle class`);
          if (!g.label.test(state.label)) failures.push(`${route}: board label does not read as not dealt yet (${state.label})`);
          if (!g.want(state)) failures.push(`${route}: idle sample is wrong (${JSON.stringify({ pieces: state.pieces, onPegA: state.onPegA, counter: state.counter, perCol: state.perCol })})`);
          if (!(state.opacity < 0.9)) failures.push(`${route}: sample pieces are not dimmed (opacity ${state.opacity})`);
          if (state.done || /\b(win|lose)\b/.test(state.msgClass)) failures.push(`${route}: reads as dealt before the first deal`);
        }
        if (failures.length === seen) console.log(`ok: ${route} shows its idle sample before the first deal`);
        // the first deal removes the idle state at once and replaces the sample
        await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
        await page.waitForTimeout(150);
        const afterDeal = await page.evaluate((s) => {
          const board = document.querySelector('section.game ' + s.board);
          return board ? board.classList.contains('idle') : null;
        }, { board: g.board });
        if (afterDeal !== false) failures.push(`${route}: the first deal did not clear the idle state (${afterDeal})`);
        if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
      }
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
  console.log('all idle boards shown');
});
