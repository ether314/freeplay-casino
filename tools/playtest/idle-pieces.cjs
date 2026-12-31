// Idle pieces playtest: before the first deal, each of the fifteen games shows its own pieces on the board (a dimmed sample for the
// blank boards and dashed grids, a face-down back for the empty tile rows), and the board reads as not dealt: no win or lose
// tint, no result line. Checks each route and its Boost twin at 390 by 844 px.
// Usage: node tools/playtest/idle-pieces.cjs      (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
// piece: the elements that are the drawn pieces (min: how many at least); face: the empty slots that must carry a rendered back (a background image)
const GAMES = [
  ['stacksort', { piece: '.ss-tile:not(.empty)', min: 6 }],
  ['pancakesort', { piece: '.pk-cake', min: 6 }],
  ['treeheight', { piece: '.th-node', min: 7 }],
  ['geartrain', { piece: '.gt-gear[data-teeth]', min: 3 }],
  ['nimheaps', { piece: '.nh-stick', min: 3 }],
  ['magicsquare', { piece: '.ms-cell', min: 9 }],
  ['slidepuzzle', { piece: '.sp-tile', min: 5 }],
  ['latincheck', { piece: '.lc-cell', min: 9 }],
  ['cheapestroute', { piece: '.cr-cell:not(.empty)', min: 9 }],
  ['symmetrygrid', { piece: '.sg2-cell.light, .sg2-cell.dark', min: 9 }],
  ['zigzag', { face: '.zz-bar.empty' }],
  ['colorruns', { face: '.cr-gem.empty' }],
  ['chainreact', { face: '.crx-tile.empty' }],
  ['subsetsum', { face: '.sb-tile.empty' }],
  ['mirrorrun', { face: '.mr-tile.empty' }],
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const [id, spec] of GAMES) {
      for (const route of [id, id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await page.waitForTimeout(400);
        const got = await page.evaluate((s) => {
          const msg = document.querySelector('.dice-message');
          const msgClass = msg ? msg.className : '';
          const pieces = s.piece ? document.querySelectorAll(s.piece).length : -1;
          let backed = -1;
          if (s.face) {
            const el = document.querySelector(s.face);
            backed = el ? getComputedStyle(el).backgroundImage : 'missing';
          }
          const dealt = !!document.querySelector('section.game .done, section.game .win, section.game .lose');
          return { msgClass, pieces, backed, dealt };
        }, spec);
        checked++;
        const label = route;
        if (spec.piece) {
          if (got.pieces < spec.min) failures.push(`${label}: ${got.pieces} pieces before the first deal (want at least ${spec.min})`);
          else console.log(`ok: ${label} shows ${got.pieces} pieces before the first deal`);
        } else if (got.backed === 'none' || got.backed === 'missing') {
          failures.push(`${label}: the empty slots have no rendered back (${got.backed})`);
        } else {
          console.log(`ok: ${label} empty slots carry a rendered back`);
        }
        if (got.dealt || /\b(win|lose)\b/.test(got.msgClass)) failures.push(`${label}: reads as dealt before the first deal (${got.msgClass})`);
        if (errors.length) failures.push(`${label}: page errors: ${errors.slice(0, 2).join(' | ')}`);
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
  console.log('all idle pieces shown');
});
