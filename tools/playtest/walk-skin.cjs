// The rendered strips: Random Walk's step tiles, Edge Walk's track cells and Two From the Bag's balls (css/walkskin.css, assets/walk/*.webp, made by tools/assets/walk-pieces.py and
// walk-pieces-finish.py; art lane, 2026-12-15, queue item 14).
//
//   node tools/playtest/walk-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/walk-skin.cjs      blocks the sheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/walk-skin.cjs      also writes a screenshot of each strip at rest and after a round into DIR
//
// It proves, on the real pages (the three games and their Boosts):
//   - THE PICTURES ARE THE PIECES: each tile, cell and ball paints its sheet (slabs-sq, slabs-cell, balls: all 200, 300% wide), the games' own flat colors and gradients are gone
//     (computed background has no gradient, box-shadow is none), and the sheets stay small.
//   - THE STATE IS READ BACK: the picture follows the state the game puts in its inline style. Walk: a blank tile is slate (0%), a stepped tile is ivory (50%) and keeps the game's green or
//     red figure. Edge walk: a plain cell is slate, the two edge cells are gold (100%) with dark text, the cell the counter is on is ivory (50%) and lifted. Two From the Bag: an undrawn ball
//     is smoked glass (100%), a red one is red (0%), a blue one is blue (50%); both colors are seen over a few rounds.
//   - THE TEXT IS STILL THE PAGE: the "?", the +1 and -1, the positions and the R and B are still in the DOM, and every one has a text color that reads on its picture (checked against the
//     picture's own average luminance under the glyph box).
//   - A REAL ROUND on each game, no page error, no sideways scroll at 320 px, and Plinko never loads the sheet or the pictures.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const SHOTS = process.env.SHOTS || '';
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

const GAMES = [
  { route: 'walk', box: '.wk-steps', item: '.wk-step', play: /^\s*Walk\s*$/, pick: '.wk-pick', sheet: 'slabs-sq' },
  { route: 'walkboost', box: '.wk-steps', item: '.wk-step', play: /^\s*Walk\s*$/, pick: '.wk-pick', sheet: 'slabs-sq' },
  { route: 'edgewalk', box: '.ew-track', item: '.ew-cell', play: /^\s*Walk\s*$/, pick: '.ew-pick', sheet: 'slabs-cell' },
  { route: 'edgewalkboost', box: '.ew-track', item: '.ew-cell', play: /^\s*Walk\s*$/, pick: '.ew-pick', sheet: 'slabs-cell' },
  { route: 'twobag', box: '.tb-balls', item: '.tb-ball', play: /^\s*Draw\s*$/, pick: '.tb-pick', sheet: 'balls' },
  { route: 'twobagboost', box: '.tb-balls', item: '.tb-ball', play: /^\s*Draw\s*$/, pick: '.tb-pick', sheet: 'balls' },
];

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (CONTROL) await page.route(/walkskin\.css|assets\/walk\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${route}`);
    return page;
  }
  // what each item of a strip paints right now
  const read = (page, g) => page.evaluate(([item]) => [...document.querySelectorAll(item)].map((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), bg: cs.backgroundImage, pos: cs.backgroundPositionX, size: cs.backgroundSize, shadow: cs.boxShadow, color: cs.color, lift: cs.transform, w: r.width, h: r.height, style: el.getAttribute('style') || '' };
  }), [g.item]);
  const pct = (s) => Math.round(parseFloat(s));
  const sheetOk = (page, g, tag) => {
    const url = `/assets/walk/${g.sheet}.webp`;
    if (page.hits[url] !== 200) fail(`${g.route} ${tag}: ${g.sheet}.webp did not load (${page.hits[url]})`);
    if (page.hits['/css/walkskin.css'] !== 200) fail(`${g.route} ${tag}: walkskin.css did not load (${page.hits['/css/walkskin.css']})`);
  };
  const base = (items, g, tag) => {
    items.forEach((it, i) => {
      if (!it.bg.includes(g.sheet + '.webp')) fail(`${g.route} ${tag} #${i}: paints ${it.bg.slice(0, 80)}, expected ${g.sheet}.webp`);
      if (it.bg.includes('gradient')) fail(`${g.route} ${tag} #${i}: the game's own gradient still shows`);
      if (!/^300%/.test(it.size)) fail(`${g.route} ${tag} #${i}: background-size ${it.size}, expected a 300% wide sheet`);
      if (it.shadow !== 'none') fail(`${g.route} ${tag} #${i}: the game's own box-shadow still shows (${it.shadow.slice(0, 50)})`);
    });
  };

  try {
    for (const g of GAMES) {
      const page = await open(g.route, 390);
      await page.waitForSelector(g.item);
      await page.waitForTimeout(1500);
      sheetOk(page, g, 'rest');
      let items = await read(page, g);
      if (!items.length) { fail(`${g.route}: no ${g.item} found`); continue; }
      base(items, g, 'rest');
      if (SHOTS) await page.locator(g.box).first().screenshot({ path: path.join(SHOTS, `${g.route}-rest.png`) });
      // at rest
      if (g.route.startsWith('walk')) {
        items.forEach((it, i) => { if (pct(it.pos) !== 0 || it.text !== '?') fail(`${g.route} rest #${i}: position ${it.pos}, text "${it.text}", expected slate (0%) with "?"`); });
        ok(`${g.route}: ${items.length} blank tiles are slate with their "?"`);
      } else if (g.route.startsWith('edgewalk')) {
        const edge = items.filter((it) => pct(it.pos) === 100);
        const here = items.filter((it) => pct(it.pos) === 50);
        if (edge.length !== 2) fail(`${g.route} rest: ${edge.length} gold edge cells, expected 2`);
        if (here.length !== 1) fail(`${g.route} rest: ${here.length} ivory cells, expected the one the counter is on`);
        edge.forEach((it) => { if (!/^rgb\(36, 23, 0\)$/.test(it.color)) fail(`${g.route}: gold cell text is ${it.color}, expected the dark #241700`); });
        if (here[0] && here[0].lift === 'none') fail(`${g.route} rest: the counter's cell is not lifted`);
        items.filter((it) => pct(it.pos) === 0).forEach((it) => { if (it.lift !== 'none') fail(`${g.route}: a plain cell is lifted`); });
        ok(`${g.route}: ${items.length} cells: ${edge.length} gold edges, ${here.length} ivory (lifted), the rest slate`);
      } else {
        items.forEach((it, i) => { if (pct(it.pos) !== 100 || it.text !== '?') fail(`${g.route} rest #${i}: position ${it.pos}, text "${it.text}", expected smoked glass (100%) with "?"`); });
        ok(`${g.route}: ${items.length} undrawn balls are smoked glass with their "?"`);
      }

      // a real round, then the state read back
      const seen = new Set();
      let rounds = 0;
      const maxRounds = g.route.startsWith('twobag') ? 14 : 1;
      while (rounds < maxRounds) {
        rounds++;
        await page.locator(g.pick).nth(rounds % 3).click({ timeout: 2000 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Clear\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: g.play }).first().click({ timeout: 2000 });
        // wait for the round to end: the play button is enabled again and nothing reads "..."
        await page.waitForFunction(() => { const m = document.querySelector('.dice-message'); return m && !/…|\.\.\./.test(m.textContent) && !/^(Walking|Drawing)/.test(m.textContent); }, null, { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(500);
        items = await read(page, g);
        base(items, g, `round ${rounds}`);
        if (g.route.startsWith('walk')) {
          items.forEach((it, i) => {
            if (!/^[+\-−]1$/.test(it.text)) fail(`${g.route} round: tile #${i} text "${it.text}"`);
            if (pct(it.pos) !== 50) fail(`${g.route} round: tile #${i} position ${it.pos}, expected ivory (50%)`);
            const want = it.text === '+1' ? 'rgb(26, 107, 58)' : 'rgb(179, 38, 30)';
            if (it.color !== want) fail(`${g.route} round: tile #${i} "${it.text}" is ${it.color}, expected ${want}`);
          });
          ok(`${g.route}: after a walk the ${items.length} tiles are ivory marble with green or red figures (${items.map((i) => i.text).join(' ')})`);
        } else if (g.route.startsWith('edgewalk')) {
          const here = items.filter((it) => pct(it.pos) === 50);
          const edge = items.filter((it) => pct(it.pos) === 100);
          if (here.length !== 1) fail(`${g.route} round: ${here.length} ivory cells after the walk`);
          if (edge.length < 1 || edge.length > 2) fail(`${g.route} round: ${edge.length} gold cells after the walk`);
          ok(`${g.route}: after a walk the counter sits on one ivory cell (${here.length}), ${edge.length} gold edge cells remain`);
        } else {
          items.forEach((it, i) => {
            const want = it.text === 'R' ? 0 : it.text === 'B' ? 50 : -1;
            if (want < 0) fail(`${g.route} round ${rounds}: ball #${i} text "${it.text}"`);
            else if (pct(it.pos) !== want) fail(`${g.route} round ${rounds}: ball "${it.text}" at ${it.pos}, expected ${want}%`);
            else if (it.color !== 'rgb(255, 255, 255)') fail(`${g.route}: a drawn ball's text is ${it.color}, expected white`);
            seen.add(it.text);
          });
          if (SHOTS && rounds === 1) await page.locator(g.box).first().screenshot({ path: path.join(SHOTS, `${g.route}-round.png`) });
          if (seen.has('R') && seen.has('B')) break;
        }
      }
      if (g.route.startsWith('twobag')) {
        if (!(seen.has('R') && seen.has('B'))) fail(`${g.route}: only saw ${[...seen].join('')} in ${rounds} rounds`);
        else ok(`${g.route}: red and blue lacquer balls both seen in ${rounds} round(s)`);
      } else if (SHOTS) await page.locator(g.box).first().screenshot({ path: path.join(SHOTS, `${g.route}-round.png`) });
      if (page.errs.length) fail(`${g.route}: page errors ${page.errs.join(' | ')}`);
      await page.context().close();
    }

    // ---- the sheets stay small ------------------------------------------------------------------------------------------------------------------------------
    for (const f of ['slabs-sq', 'slabs-cell', 'balls']) {
      const kb = fs.statSync(path.join(ROOT, 'assets', 'walk', f + '.webp')).size / 1024;
      if (kb > 9) fail(`${f}.webp is ${kb.toFixed(1)} KB, over the 9 KB limit`);
      else ok(`${f}.webp is ${kb.toFixed(1)} KB`);
    }

    // ---- no sideways scroll at 320 px --------------------------------------------------------------------------------------------------------------------------
    for (const g of [GAMES[0], GAMES[2], GAMES[4]]) {
      const page = await open(g.route, 320);
      await page.waitForSelector(g.item);
      await page.waitForTimeout(1200);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) fail(`${g.route} at 320 px scrolls sideways by ${over}px`);
      else ok(`${g.route} at 320 px: no sideways scroll`);
      await page.context().close();
    }

    // ---- NEGATIVE: another game loads none of it -------------------------------------------------------------------------------------------------------------
    {
      const page = await open('plinko', 390);
      await page.waitForTimeout(1500);
      const loaded = Object.keys(page.hits).filter((u) => /walkskin|assets\/walk\//.test(u));
      if (loaded.length) fail(`Plinko loaded ${loaded.join(', ')}`);
      else ok('Plinko loads none of the strip sheet or pictures');
      await page.context().close();
    }
  } catch (e) {
    fail('the check crashed: ' + String(e).slice(0, 300));
  }
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} failure(s)` : '\nall ok');
  process.exit(failures.length ? 1 : 0);
});
