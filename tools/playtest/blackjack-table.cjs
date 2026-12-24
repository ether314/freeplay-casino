// Blackjack's rendered table (art lane, 2026-12-14). The table is a path-traced picture (tools/assets/blackjack-plates.py) with the cards and
// chips drawn over it by js/bj3d.js through the same camera. This check opens Blackjack and Blackjack Boost at a desktop and a phone size and proves:
//   - the stage shows the right picture (wide or tall seat, base or Boost lettering), loaded, at the picture's own shape (16:10 or 5:6),
//     and the canvas covers it exactly;
//   - with a bet down, a chip is drawn in the bet circle (the stage's pixels there differ from the bare picture);
//   - after Deal, cards are drawn beside each hand label (the pixels right of each label changed), each label is on the stage and ends
//     left of its hand, and a far corner of the picture did not change (nothing else was redrawn over it);
//   - no page error.
// And in every picture file: the shoe shows the pack standing in it (pale card edges where a closed black box was), and the discard tray is
// clear (the cloth shows green through its back wall, where a red block was) with face-down cards on its floor (red backs, cream borders).
//
// Usage: node tools/playtest/blackjack-table.cjs [--shots DIR | --art]     (from the repo root; headless, about a minute; exit 0 when all hold)
// --art checks only the picture files (the shoe and the tray), in seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const SHOTS = argv.includes('--shots') ? argv[argv.indexOf('--shots') + 1] : '';
const ART_ONLY = argv.includes('--art');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

const CASES = [
  { route: 'blackjack', variant: 'base', w: 1280, h: 900, view: 'wide', ratio: 16 / 10 },
  { route: 'blackjack', variant: 'base', w: 390, h: 844, view: 'tall', ratio: 5 / 6 },
  { route: 'blackjackboost', variant: 'boost', w: 1280, h: 900, view: 'wide', ratio: 16 / 10 },
  { route: 'blackjackboost', variant: 'boost', w: 390, h: 844, view: 'tall', ratio: 5 / 6 },
  // a phone held sideways (since 2026-12-14): the wide seat beside the bet bar, at the two sizes the sideways check uses and the smallest one
  { route: 'blackjack', variant: 'base', w: 844, h: 390, view: 'wide', ratio: 16 / 10, sideways: true },
  { route: 'blackjackboost', variant: 'boost', w: 667, h: 375, view: 'wide', ratio: 16 / 10, sideways: true },
  { route: 'blackjack', variant: 'base', w: 568, h: 320, view: 'wide', ratio: 16 / 10, sideways: true },
  // a 2x screen (since 2026-12-14): a narrow window gets the wide seat's 1280 px copy, and the full picture once the window grows; only the picture is checked here
  { route: 'blackjack', variant: 'base', w: 620, h: 900, view: 'wide', ratio: 16 / 10, dpr: 2, grow: 1280 },
  // the picture follows the stage's own width, not the window's (since 2026-12-14): a sideways phone at 3x has a 419 px stage (1,257 device
  // pixels) and a short 2x window a 512 px one, so both get the 1280 px copy, and it is the only picture they load; only the picture is checked
  { route: 'blackjack', variant: 'base', w: 844, h: 390, view: 'wide', ratio: 16 / 10, dpr: 3, pictureOnly: true, small: true },
  { route: 'blackjack', variant: 'base', w: 1280, h: 620, view: 'wide', ratio: 16 / 10, dpr: 2, pictureOnly: true, small: true },
  { route: 'blackjack', variant: 'base', w: 1440, h: 900, view: 'wide', ratio: 16 / 10, dpr: 2, pictureOnly: true, small: false },
];
// the wide seat has a 1280 px copy for a stage of 1280 device pixels or fewer (js/bj3d.js: by the stage's own width)
const SIZE = (c, stageW) => (c.view === 'wide' && Math.ceil(stageW) * (c.dpr || 1) <= 1280 ? '-1280' : '');

// the mean absolute difference (0 to 255) between two PNGs inside each rectangle (shares of the picture)
const DIFF = async ({ a, b, rects }) => {
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + src; });
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  const data = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height); };
  const da = data(ia);
  const db = data(ib);
  return rects.map(([x0, y0, x1, y1]) => {
    let sum = 0;
    let n = 0;
    for (let y = Math.max(0, Math.round(y0 * da.height)); y < Math.min(da.height, Math.round(y1 * da.height)); y++) {
      for (let x = Math.max(0, Math.round(x0 * da.width)); x < Math.min(da.width, Math.round(x1 * da.width)); x++) {
        const i = (y * da.width + x) * 4;
        sum += Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]);
        n += 3;
      }
    }
    return n ? sum / n : 0;
  });
};

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [];
  for (const c of ART_ONLY ? [] : CASES) {
    const tag = `${c.route} ${c.w}x${c.h}${c.dpr ? ' at ' + c.dpr + 'x' : ''}`;
    const fail = (m) => { fails.push(`${tag}: ${m}`); };
    const page = await browser.newPage({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: c.dpr || 1 });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    const pictures = [];
    page.on('request', (r) => { if (/assets\/blackjack\/table-/.test(r.url())) pictures.push(r.url().split('/').pop()); });
    try {
      await page.goto(`http://127.0.0.1:${port}/#/${c.route}`);
      await page.waitForSelector('.felt.is3d .bj3d canvas', { timeout: 30000 });
      await page.waitForTimeout(1500);
      const stage = page.locator('.felt.is3d').first();
      const shot = async () => (await stage.screenshot()).toString('base64');
      const facts = await page.evaluate(() => {
        const felt = document.querySelector('.felt.is3d');
        const plate = felt.querySelector('.bj-plate');
        const canvas = felt.querySelector('canvas');
        const r = felt.getBoundingClientRect();
        const k = canvas.getBoundingClientRect();
        return { src: plate ? plate.currentSrc || plate.src : '', natural: plate ? plate.naturalWidth : 0, w: r.width, h: r.height, off: Math.max(Math.abs(k.left - r.left), Math.abs(k.top - r.top), Math.abs(k.width - r.width), Math.abs(k.height - r.height)) };
      });
      const want = `assets/blackjack/table-${c.view}-${c.variant}${SIZE(c, facts.w)}.webp`;
      if (!facts.src.endsWith(want)) fail(`the picture is ${facts.src.split('/').slice(-3).join('/') || 'missing'}, expected ${want}`);
      if (c.small !== undefined && want.includes('-1280.') !== c.small) fail(`the stage is ${Math.round(facts.w)} px wide at ${c.dpr}x: expected the ${c.small ? '1280 px copy' : 'full picture'}`);
      // one picture of the table is loaded: the first choice, made before the stage is laid out, is the right one
      if (pictures.length !== 1) fail(`${pictures.length} pictures of the table were loaded (${pictures.join(', ')}), expected one`);
      if (!facts.natural) fail('the picture did not load');
      // the picture is never drawn larger than it is: it holds at least the stage's device pixels
      else if (facts.natural < Math.floor(facts.w * (c.dpr || 1))) fail(`the picture is ${facts.natural} px wide on a stage of ${Math.round(facts.w * (c.dpr || 1))} device pixels`);
      if (c.grow) {
        // a window that grows past 1280 device pixels of stage swaps to the full picture, and one that shrinks again keeps it
        const srcAt = async (w) => {
          await page.setViewportSize({ width: w, height: c.h });
          await page.waitForTimeout(1500);
          return page.evaluate(() => { const p = document.querySelector('.felt.is3d .bj-plate'); return (p.currentSrc || p.src).split('/').pop(); });
        };
        const seen = [await srcAt(c.grow), await srcAt(c.w)];
        const full = `table-${c.view}-${c.variant}.webp`;
        if (seen[0] !== full || seen[1] !== full) fail(`the picture was ${seen[0]} at ${c.grow} px wide and ${seen[1]} back at ${c.w} px, expected ${full} both times`);
        if (errs.length) fail('page error: ' + errs[0]);
        console.log(`${tag}: picture ${want.split('/').pop()} (${facts.natural} px on ${Math.round(facts.w * c.dpr)} device pixels), then ${seen[0]} at ${c.grow} px wide, and ${seen[1]} back at ${c.w} px`);
        await page.close();
        continue;
      }
      if (c.pictureOnly) {
        if (errs.length) fail('page error: ' + errs[0]);
        console.log(`${tag}: picture ${want.split('/').pop()} (${facts.natural} px on a ${Math.round(facts.w)} px stage, ${Math.round(facts.w * c.dpr)} device pixels), ${pictures.length} loaded`);
        await page.close();
        continue;
      }
      if (Math.abs(facts.w / facts.h / c.ratio - 1) > 0.015) fail(`the stage is ${facts.w.toFixed(0)} by ${facts.h.toFixed(0)} (${(facts.w / facts.h).toFixed(3)}), expected ${c.ratio.toFixed(3)}`);
      if (facts.off > 1.5) fail(`the canvas is ${facts.off.toFixed(1)} px off the stage`);
      // the bare picture, to compare with: the same file drawn at the stage's size
      const bare = await page.evaluate(async ({ w, h }) => {
        const plate = document.querySelector('.felt.is3d .bj-plate');
        const cv = document.createElement('canvas');
        cv.width = Math.round(w); cv.height = Math.round(h);
        cv.getContext('2d').drawImage(plate, 0, 0, cv.width, cv.height);
        return cv.toDataURL('image/png').split(',')[1];
      }, facts);
      const before = await shot();
      // the bet circle is on the table's middle line, in the lower part of the cloth; the far corner is the top left of the lounge
      const [chip] = await page.evaluate(DIFF, { a: bare, b: before, rects: [[0.44, c.view === 'wide' ? 0.62 : 0.66, 0.56, c.view === 'wide' ? 0.78 : 0.8]] });
      if (chip < 4) fail(`no chip shows in the bet circle (pixel difference ${chip.toFixed(1)})`);
      await page.locator('button', { hasText: /^Deal$/ }).click();
      await page.waitForFunction(() => { const t = document.querySelector('.hand-player .total'); return t && t.textContent.trim() && t.textContent.trim() !== '0'; }, null, { timeout: 15000 });
      await page.waitForTimeout(2600);
      const after = await shot();
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${c.route}-${c.w}-dealt.png`), Buffer.from(after, 'base64')); }
      const labels = await page.evaluate(() => {
        const felt = document.querySelector('.felt.is3d');
        const r = felt.getBoundingClientRect();
        const cs = getComputedStyle(felt);
        return ['dealer', 'player'].map((side) => {
          const l = felt.querySelector(`.hand-${side} .hand-label`).getBoundingClientRect();
          return { side, x: parseFloat(cs.getPropertyValue(`--bj-${side}-x`)) / 100, y: parseFloat(cs.getPropertyValue(`--bj-${side}-y`)) / 100, l: (l.left - r.left) / r.width, r: (l.right - r.left) / r.width, t: (l.top - r.top) / r.height, b: (l.bottom - r.top) / r.height };
        });
      });
      // the widest label a hand can carry ("You 17 (soft)") left the phone stage by 6 px, and only a soft hand showed it: this asks for it every run
      const widest = await page.evaluate(() => {
        const felt = document.querySelector('.felt.is3d');
        const r = felt.getBoundingClientRect();
        const total = felt.querySelector('.hand-player .total');
        const was = total.textContent;
        total.textContent = '17 (soft)';
        const l = felt.querySelector('.hand-player .hand-label').getBoundingClientRect();
        const out = { l: (l.left - r.left) / r.width, r: (l.right - r.left) / r.width };
        total.textContent = was;
        return out;
      });
      if (widest.l < -0.002 || widest.r > 1.002) fail(`the player's widest label leaves the stage (${(widest.l * 100).toFixed(1)}% to ${(widest.r * 100).toFixed(1)}%)`);
      // the longest result line the game can show must stay on one line (two lines covered the bet circle on phones), and on a sideways phone the
      // table and the main button must both be on screen
      const line = await page.evaluate(() => {
        const m = document.querySelector('.felt.is3d .bj-message');
        const was = [m.className, m.textContent];
        m.className = 'bj-message win'; m.textContent = 'Blackjack! Pays 2.2 to 1.  +\u0e3f1,250.00';
        const cs = getComputedStyle(m);
        const lines = Math.round((m.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.15));
        m.className = was[0]; m.textContent = was[1];
        const b = [...document.querySelectorAll('.bj-panel button')].filter((x) => x.offsetParent && /^(Deal|Hit|Stand)$/.test(x.textContent.trim())).map((x) => Math.round(x.getBoundingClientRect().bottom));
        return { lines, font: cs.fontSize, buttons: b, feltBottom: Math.round(document.querySelector('.felt.is3d').getBoundingClientRect().bottom) };
      });
      if (line.lines !== 1) fail(`the longest result line takes ${line.lines} lines at ${line.font}`);
      if (c.sideways) {
        if (!line.buttons.length) fail('sideways: no Deal, Hit or Stand button is shown');
        if (line.buttons.some((y) => y > c.h)) fail(`sideways: a main button ends at ${Math.max(...line.buttons)} px on a ${c.h} px tall screen`);
        if (line.feltBottom > c.h) fail(`sideways: the table ends at ${line.feltBottom} px on a ${c.h} px tall screen`);
      }
      // the far corner is sampled just inside the stage's edge: the outermost row of pixels is blended with the page when the stage sits at a
      // fraction of a pixel, which read as a change of 2.0 in about one run in four while the picture inside was identical (2026-12-14)
      const rects = labels.map((l) => [l.r + 0.012, l.y - 0.04, l.r + 0.1, l.y + 0.04]).concat([[0.03, 0.03, 0.09, 0.09]]);
      const diffs = await page.evaluate(DIFF, { a: before, b: after, rects });
      labels.forEach((l, i) => {
        if (!(l.x > 0 && l.x < 1 && l.y > 0 && l.y < 1)) fail(`the ${l.side} label has no place (${l.x}, ${l.y})`);
        if (l.l < -0.002 || l.r > 1.002 || l.t < 0 || l.b > 1) fail(`the ${l.side} label leaves the stage (${(l.l * 100).toFixed(1)}% to ${(l.r * 100).toFixed(1)}%)`);
        if (diffs[i] < 12) fail(`no cards show right of the ${l.side} label (pixel difference ${diffs[i].toFixed(1)})`);
      });
      // a natural ends the round at the deal, and a win showers coins and sparkles over the stage by design (js/games/blackjack.js: celebrate,
      // coinShower): the far corner is not compared then. It read 9.6 once in 13 runs before this (2026-12-14).
      const said = await page.evaluate(() => { const m = document.querySelector('.felt.is3d .bj-message'); return m ? { text: m.textContent || '', win: m.classList.contains('win') } : { text: '', win: false }; });
      // A loss at the deal (a dealer blackjack under an ace or a ten) glows red over the stage for 0.9 s as well (js/fx.js, resultGlow): the corner
      // read 1.3 to 1.5 during it and 0.00 two seconds later, on this code and on the code before the dealer's peek, and 2.2 in one run (2026-12-14).
      const ended = said.win || !/hit, stand/i.test(said.text);
      if (ended) console.log(`${tag}: the deal ended the hand ("${said.text}"), so the far corner is not compared`);
      else if (diffs[2] > 2) fail(`the far corner of the picture changed (pixel difference ${diffs[2].toFixed(1)}; the result line read "${said.text}")`);
      if (errs.length) fail('page error: ' + errs[0]);
      console.log(`${tag}: picture ${want.split('/').pop()}, stage ${facts.w.toFixed(0)}x${facts.h.toFixed(0)}, chip ${chip.toFixed(1)}, dealer cards ${diffs[0].toFixed(1)}, player cards ${diffs[1].toFixed(1)}, corner ${diffs[2].toFixed(2)}`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await page.close();
  }
  // The table before its picture has loaded, and where it cannot load: the flat felt. On a phone held sideways the bet bar, then Hit and Stand,
  // must still be on screen beside it (since 2026-12-14; stacked, Deal ended at 631 px on a 390 px tall screen). The picture is blocked to hold that state.
  const FLAT = [{ route: 'blackjack', w: 844, h: 390 }, { route: 'blackjackboost', w: 667, h: 375 }, { route: 'blackjack', w: 568, h: 320 }];
  for (const c of ART_ONLY ? [] : FLAT) {
    const tag = `${c.route} ${c.w}x${c.h} without the picture`;
    const fail = (m) => { fails.push(`${tag}: ${m}`); };
    const page = await browser.newPage({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1 });
    try {
      await page.route(/assets\/blackjack\/table-/, (r) => r.abort());
      await page.goto(`http://127.0.0.1:${port}/#/${c.route}`);
      await page.waitForSelector('section.game.blackjack .felt', { timeout: 30000 });
      await page.waitForTimeout(1500);
      const read = () => page.evaluate(() => {
        const bottom = (re) => { const b = [...document.querySelectorAll('button')].find((x) => re.test(x.textContent.trim()) && x.offsetParent); return b ? Math.round(b.getBoundingClientRect().bottom) : null; };
        return { is3d: !!document.querySelector('.felt.is3d'), deal: bottom(/^Deal$/), hit: bottom(/^Hit$/), stand: bottom(/^Stand$/), wide: document.documentElement.scrollWidth - innerWidth, hands: [...document.querySelectorAll('.felt .hand')].map((e) => Math.round(e.getBoundingClientRect().bottom)) };
      });
      const bet = await read();
      if (bet.is3d) fail('the rendered table loaded although its picture was blocked');
      if (bet.deal === null || bet.deal > c.h) fail(`Deal ends at ${bet.deal} px on a ${c.h} px tall screen`);
      if (bet.wide > 1) fail(`the page scrolls sideways by ${bet.wide} px`);
      let play = null;
      for (let tries = 0; tries < 5 && !(play && play.hit); tries++) { // a natural ends the round at once: deal again
        await page.locator('button', { hasText: /^Deal$/ }).click().catch(() => {});
        await page.waitForTimeout(2600);
        play = await read();
        if (!play.hit) await page.waitForTimeout(2500);
      }
      if (!play || play.hit === null) fail('no hand reached Hit or Stand in five deals');
      else if (play.hit > c.h || play.stand > c.h) fail(`Hit ends at ${play.hit} px and Stand at ${play.stand} px on a ${c.h} px tall screen`);
      // both hands' cards are on screen too (since 2026-12-14: the flat felt is compact on a sideways phone; the player's hand ended at 492 px on a 390 px tall screen)
      if (play && play.hands.some((b) => b > c.h)) fail(`the hands end at ${play.hands.join(' and ')} px on a ${c.h} px tall screen`);
      console.log(`${tag}: Deal ends at ${bet.deal} px, Hit at ${play ? play.hit : '-'} px, the hands at ${play ? play.hands.join(' and ') : '-'} px`);
    } catch (e) {
      fail(String(e.message || e).split('\n')[0]);
    }
    await page.close();
  }
  // The shoe and the tray in the picture files themselves: each patch is [x0, y0, x1, y1] as shares of the picture.
  const PATCH = {
    wide: { pack: [0.755, 0.2, 0.775, 0.23], wall: [0.21, 0.197, 0.228, 0.208], floor: [0.19, 0.22, 0.29, 0.34] },
    tall: { pack: [0.91, 0.26, 0.94, 0.28], wall: [0.085, 0.238, 0.1, 0.248], floor: [0.0, 0.25, 0.1, 0.38] },
  };
  const FILES = ['wide-base', 'wide-base-1280', 'wide-boost', 'wide-boost-1280', 'tall-base', 'tall-boost'];
  const art = await browser.newPage();
  await art.goto(`http://127.0.0.1:${port}/assets/blackjack/table-wide-base.webp`);
  for (const file of FILES) {
    const tag = `table-${file}.webp`;
    const seen = await art.evaluate(async ({ src, patch }) => {
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
      const cv = document.createElement('canvas');
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const share = ([x0, y0, x1, y1], test) => {
        const d = g.getImageData(Math.round(x0 * cv.width), Math.round(y0 * cv.height), Math.round((x1 - x0) * cv.width), Math.round((y1 - y0) * cv.height)).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (test(d[i], d[i + 1], d[i + 2])) n++;
        return n / (d.length / 4);
      };
      const cream = (r, gr, b) => r > 150 && gr > 140 && b > 120 && r - b < 60;
      return {
        pack: share(patch.pack, cream),
        wall: share(patch.wall, (r, gr) => gr - r > 25),
        back: share(patch.floor, (r, gr, b) => r > 110 && r - gr > 60 && r - b > 50),
        border: share(patch.floor, cream),
      };
    }, { src: `/assets/blackjack/${tag}`, patch: PATCH[file.slice(0, 4)] });
    if (seen.pack < 0.6) fails.push(`${tag}: the shoe shows no pack (${(seen.pack * 100).toFixed(0)}% card edges where the pack stands)`);
    if (seen.wall < 0.6) fails.push(`${tag}: the discard tray is not clear (${(seen.wall * 100).toFixed(0)}% of its back wall shows the cloth)`);
    if (seen.back < 0.08 || seen.border < 0.02) fails.push(`${tag}: no cards in the discard tray (${(seen.back * 100).toFixed(0)}% card back, ${(seen.border * 100).toFixed(1)}% cream border)`);
    console.log(`${tag}: pack ${(seen.pack * 100).toFixed(0)}%, clear wall ${(seen.wall * 100).toFixed(0)}%, card back ${(seen.back * 100).toFixed(0)}%, border ${(seen.border * 100).toFixed(1)}%`);
  }
  await art.close();
  await browser.close();
  server.close();
  if (fails.length) { console.log('BLACKJACK TABLE: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log(ART_ONLY ? `BLACKJACK TABLE: clean (${FILES.length} pictures)` : 'BLACKJACK TABLE: clean (' + CASES.length + ' stages, ' + FLAT.length + ' without the picture)');
});
