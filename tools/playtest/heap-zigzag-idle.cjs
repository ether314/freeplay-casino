// Heap Swaps and Zigzag idle boards playtest (games lane): before the first deal the boards are not blank. Heap Swaps shows an unlit heap tree of seven
// blank keys (dimmed, no numbers, no swap lit); Zigzag shows six gold bars at decorative heights (dimmed, no numbers, no turn marked). Both are labelled
// not dealt yet, and the first deal removes the idle state at once. Checks each route and its Boost at 390 by 844 px.
// The pictures on the places and the bars are loaded and decoded. The tree is dimmed as one picture: its places stay solid over the ends of the lines,
// and the wire highlight on the lines is turned down.
// Usage: node tools/playtest/heap-zigzag-idle.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { watchLoads, wrongPictures } = require('./painted.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const GAMES = [
  {
    id: 'heapswaps', board: '.hp-board', label: /not dealt yet/i,
    // seven blank nodes and six edges; no number and no lit node or edge before the deal
    want: (s) => s.nodes === 7 && s.circles === 7 && s.edges === 6 && s.numbers === 0 && s.hot === 0 && s.keysBlank === 7
      && s.solidPlaces === 7 && s.solidKeys === 7 && s.wires === 6 && s.wire <= 0.3,
    why: (s) => `nodes ${s.nodes}, drawn places ${s.circles}, edges ${s.edges}, numbers ${s.numbers}, lit ${s.hot}, blank keys ${s.keysBlank}, solid places ${s.solidPlaces}, solid keys ${s.solidKeys}, wire highlights ${s.wires} at opacity ${s.wire}`,
    // the places wear their struck-coin pictures (js/gloss-skin.js), which come after the board
    ready: '.hp-node image.gl-skin',
    pictures: { selector: '.hp-node image.gl-skin', want: '.webp', count: 7, options: { prop: 'href' } },
    info: () => {
      const board = document.querySelector('section.game .hp-board');
      const nodes = [...board.querySelectorAll('.hp-node')];
      return {
        nodes: nodes.length,
        circles: nodes.filter((n) => n.querySelector('circle')).length,
        edges: board.querySelectorAll('.hp-edge').length,
        numbers: nodes.filter((n) => n.textContent.trim() !== '').length,
        hot: board.querySelectorAll('.hp-node.hot, .hp-edge.on').length,
        keysBlank: [...board.querySelectorAll('.hp-key')].filter((k) => k.textContent.trim() === '').length,
        solidPlaces: nodes.filter((n) => getComputedStyle(n).opacity === '1').length,
        solidKeys: [...board.querySelectorAll('.hp-key')].filter((k) => getComputedStyle(k).opacity === '1').length,
        wires: board.querySelectorAll('.gl-wire').length,
        wire: Math.max(0, ...[...board.querySelectorAll('.gl-wire')].map((w) => parseFloat(getComputedStyle(w).opacity))),
        opacity: parseFloat(getComputedStyle(board.querySelector('.hp-svg')).opacity),
      };
    },
  },
  {
    id: 'zigzag', board: '.zz-board', label: /not dealt yet/i,
    // six bars of visible height, no number and no turn mark before the deal
    want: (s) => s.bars === 6 && s.numbers === 0 && s.marks === 0 && s.turns === 0 && s.minHeight >= 40,
    why: (s) => `bars ${s.bars}, numbers ${s.numbers}, turn marks ${s.marks}, turns ${s.turns}, shortest bar ${Math.round(s.minHeight)} px`,
    // the bars' gloss comes with css/glossskin.css
    ready: '.zz-bar',
    pictures: { selector: '.zz-bar', want: '/pieces/gloss-stick.webp', count: 6, options: { pseudo: '::after' } },
    info: () => {
      const board = document.querySelector('section.game .zz-board');
      const bars = [...board.querySelectorAll('.zz-bar')];
      return {
        bars: bars.length,
        numbers: bars.filter((b) => b.querySelector('b').textContent.trim() !== '').length,
        marks: bars.filter((b) => b.querySelector('.zz-mark').textContent.trim() !== '').length,
        turns: board.querySelectorAll('.zz-bar.turn').length,
        minHeight: bars.length ? Math.min(...bars.map((b) => b.getBoundingClientRect().height)) : 0,
        opacity: bars.length ? parseFloat(getComputedStyle(bars[0]).opacity) : 1,
      };
    },
  },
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
        watchLoads(page, route, failures);
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await page.waitForFunction(([sel]) => {
          const el = document.querySelector('section.game ' + sel);
          return el && (el.tagName !== 'DIV' || getComputedStyle(el, '::after').backgroundImage !== 'none');
        }, [g.ready], { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(400);
        const state = await page.evaluate((s) => {
          const board = document.querySelector('section.game ' + s.board);
          if (!board) return null;
          return { idle: board.classList.contains('idle'), label: board.getAttribute('aria-label') || '' };
        }, { board: g.board });
        const info = await page.evaluate(g.info);
        checked++;
        const seen = failures.length;
        if (!state) failures.push(`${route}: board not found (${g.board})`);
        else {
          if (!state.idle) failures.push(`${route}: board lacks the idle class`);
          if (!g.label.test(state.label)) failures.push(`${route}: board label does not read as not dealt yet (${state.label})`);
          if (!g.want(info)) failures.push(`${route}: idle board is wrong (${g.why(info)})`);
          if (!(info.opacity < 0.9)) failures.push(`${route}: idle pieces are not dimmed (opacity ${info.opacity})`);
        }
        const wrong = await wrongPictures(page, 'section.game ' + g.pictures.selector, g.pictures.want, g.pictures.count, g.pictures.options);
        failures.push(...wrong.map((w) => `${route}: ${w}`));
        if (failures.length === seen) console.log(`ok: ${route} shows its idle board before the first deal`);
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
  console.log('all idle heap and zigzag boards shown');
});
