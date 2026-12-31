// Idle Andar Bahar playtest: before the first deal, the felt shows the card shoe (assets/table/card-shoe.webp) at the right of the stage and two
// dimmed card backs in each empty Andar and Bahar row. Both are drawn by CSS alone and are gone from the moment the first joker is turned: not
// while the rows wait for their cards, not under a result that left the Bahar row empty (a match on card 1), and not on any later deal. The deck
// is stacked so each of those rounds happens every run. The stage height must not change with them: it is measured with and without the shoe and
// backs at 320 and 390 px. Checks the route and its Boost twin.
// Usage: node tools/playtest/idle-andarbahar.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
// js/rng.js with a shuffle the test can stack: window.__matchAt = n puts a card of the joker's rank at place n after the joker
const RNG = fs.readFileSync(path.join(ROOT, 'js', 'rng.js'), 'utf8').replace('export function shuffle(arr) {', `export function shuffle(arr) {
  if (window.__matchAt) {
    const rest = arr.slice().sort((a, b) => a - b).filter((c) => c !== 0 && c !== 13);
    rest.splice(window.__matchAt - 1, 0, 13);
    return [0, ...rest];
  }`);
// press Deal and read the table in the same task: the joker is turned, no row has its first card yet
const dealAndRead = `(() => {
  [...document.querySelectorAll('section.game button')].find((b) => b.textContent === 'Deal').click();
  return (DECOR)();
})()`;
// the idle decoration as the page computes it: the shoe on the stage, the two backs on each row
const decor = () => {
  const stage = document.querySelector('section.game .anb-stage');
  const rows = [...document.querySelectorAll('section.game .anb-cards')];
  const shoe = getComputedStyle(stage, '::after').backgroundImage;
  return {
    stageH: stage.getBoundingClientRect().height,
    shoe: shoe.includes('card-shoe.webp'),
    rows: rows.length,
    emptyRows: rows.filter((r) => r.children.length === 0).length,
    cards: rows.map((r) => r.children.length),
    backs: rows.filter((r) => { const cs = getComputedStyle(r, '::before'); return cs.backgroundImage.includes('back.webp') && parseFloat(cs.opacity) < 0.9; }).length,
  };
};
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const route of ['andarbahar', 'andarbaharboost']) {
      for (const [w, h] of [[390, 844], [320, 640]]) {
        const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.route('**/js/rng.js', (r) => r.fulfill({ contentType: 'text/javascript', body: RNG }));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game .anb-stage', { timeout: 15000 });
        await page.waitForTimeout(400);
        const idle = await page.evaluate(decor);
        // the same stage with the decoration switched off: the height must be the same
        await page.addStyleTag({ content: '.anb-stage::after, .anb-cards::before { display: none !important; }' });
        await page.waitForTimeout(100);
        const bare = await page.evaluate(() => document.querySelector('section.game .anb-stage').getBoundingClientRect().height);
        checked++;
        const tag = `${route} at ${w}`;
        const seen = failures.length;
        if (idle.rows !== 2 || idle.emptyRows !== 2) failures.push(`${tag}: ${idle.rows} row(s), ${idle.emptyRows} empty (want 2 and 2)`);
        if (!idle.shoe) failures.push(`${tag}: the card shoe is not drawn at the right of the stage before the first deal`);
        if (idle.backs !== 2) failures.push(`${tag}: ${idle.backs} row(s) with two dimmed backs (want 2)`);
        if (Math.abs(idle.stageH - bare) > 0.5) failures.push(`${tag}: the decoration changes the stage height (${idle.stageH} with, ${bare} without)`);
        if (failures.length === seen) console.log(`ok: ${tag}: shoe and backs drawn, stage ${idle.stageH.toFixed(1)} px either way`);
        if (w === 390) {
          // a match on card 1 (Bahar stays empty), then on card 2, then a longer round: each is also a later deal over the last result
          for (const [n, cards] of [[1, [1, 0]], [2, [1, 1]], [7, [4, 3]]]) {
            await page.evaluate((v) => { window.__matchAt = v; }, n);
            const dealing = await page.evaluate(dealAndRead.replace('DECOR', decor.toString()));
            if (dealing.emptyRows !== 2) failures.push(`${route}, match on card ${n}: the rows were not empty when read (${dealing.cards})`);
            if (dealing.shoe || dealing.backs) failures.push(`${route}, match on card ${n}: while dealing, shoe ${dealing.shoe} and ${dealing.backs} row(s) with backs`);
            await page.waitForSelector('section.game .anb-stage.done', { timeout: 15000 });
            const dealt = await page.evaluate(decor);
            if (String(dealt.cards) !== String(cards)) failures.push(`${route}, match on card ${n}: rows hold ${dealt.cards}, want ${cards}`);
            if (dealt.shoe) failures.push(`${route}, match on card ${n}: the card shoe is back under the result`);
            if (dealt.backs !== 0) failures.push(`${route}, match on card ${n}: ${dealt.backs} row(s) show backs under the result`);
          }
        }
        if (errors.length) failures.push(`${tag}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`checked ${checked} viewports`);
  if (failures.length) {
    for (const f of failures) console.log('FAIL: ' + f);
    process.exit(1);
  }
  console.log('all idle Andar Bahar decoration shown');
});
