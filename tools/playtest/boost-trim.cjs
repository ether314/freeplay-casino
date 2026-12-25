// The gold Boost trim (css/app.css "Boost trim"; js/main.js route() sets boost-route on the view of every Boost game).
//
//   node tools/playtest/boost-trim.cjs
//
// For the Boost and base pairs Hat Check, Dice Hands and European Roulette, at 390 and 1280 px wide, it proves:
//   - BOOST ON: the view carries boost-route on a Boost route and not on its base route, and the heading row shows a gold box-shadow there only, and the bet panel a gold outline there only.
//   - DOCK SHADOW: the bet panel keeps its own box-shadow with the trim on (European Roulette Boost at 390 px is a sticky dock).
//   - NO LAYOUT MOVE: the heading and the bet panel keep the same rectangle with the class on and with it off (the trim is shadow only).
//   - NO PAGE ERROR.
// Exit 1 on any failure. About 30 seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

const PAIRS = [['hatcheckboost', 'hatcheck'], ['dicehandsboost', 'dicehands'], ['rouletteboost', 'roulette']];

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const w of [390, 1280]) {
      for (const [boost, base] of PAIRS) {
        const page = await browser.newPage({ viewport: { width: w, height: 900 } });
        const errs = [];
        page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
        const measure = () => page.evaluate(() => {
          const head = document.querySelector('.view .game-head');
          const panel = document.querySelector('.view .bj-panel');
          const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10); };
          return {
            view: document.querySelector('#main').classList.contains('boost-route'),
            headShadow: head ? getComputedStyle(head).boxShadow : null,
            headBox: r(head),
            panelBox: r(panel),
            panelShadow: panel ? getComputedStyle(panel).boxShadow : null,
            panelOutline: panel ? getComputedStyle(panel).outlineStyle : null,
          };
        });
        for (const [id, isBoost] of [[boost, true], [base, false]]) {
          await page.goto(`http://localhost:${port}/#/${id}`);
          await page.waitForSelector('.view .game-head', { timeout: 20000 }).catch(() => {});
          await page.waitForTimeout(300);
          const m = await measure();
          const tag = `${id}@${w}px`;
          if (m.view !== isBoost) fail(`${tag}: boost-route is ${m.view}, expected ${isBoost}`);
          else ok(`${tag}: boost-route ${isBoost ? 'on' : 'off'}`);
          if (!m.headBox) fail(`${tag}: no game heading rendered`);
          if (isBoost && (m.headShadow === 'none' || !m.headShadow)) fail(`${tag}: the heading row has no gold trim`);
          if (!isBoost && m.headShadow !== 'none') fail(`${tag}: a base screen has a trim (${m.headShadow})`);
          if (m.panelBox) {
            if (isBoost && m.panelOutline !== 'solid') fail(`${tag}: the bet panel has no gold edge`);
            if (!isBoost && m.panelOutline !== 'none') fail(`${tag}: a base bet panel has an edge (${m.panelOutline})`);
          }
          if (isBoost) {
            // the same screen with the class taken off: the boxes must not move
            await page.evaluate(() => document.querySelector('#main').classList.remove('boost-route'));
            const off = await measure();
            if (JSON.stringify(off.headBox) !== JSON.stringify(m.headBox)) fail(`${tag}: the heading moves with the trim (${off.headBox} to ${m.headBox})`);
            else ok(`${tag}: heading box unchanged by the trim`);
            if (JSON.stringify(off.panelBox) !== JSON.stringify(m.panelBox)) fail(`${tag}: the bet panel moves with the trim`);
            else if (m.panelBox) ok(`${tag}: bet panel box unchanged by the trim`);
            // the phone dock keeps its drop shadow with the trim on (a sticky dock on a 560 px screen has one)
            if (m.panelBox && off.panelShadow !== m.panelShadow) fail(`${tag}: the trim changes the bet panel shadow (${off.panelShadow} to ${m.panelShadow})`);
            else if (m.panelBox) ok(`${tag}: bet panel shadow unchanged by the trim`);
          }
        }
        if (errs.length) fail(`${boost}@${w}px: page errors: ${errs.join(' | ')}`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`${failures.length} failure(s)`); process.exit(1); }
  console.log('all boost trim checks passed');
});
