// The family win moments in a real browser (js/fx.js's watcher and js/fx-families.js). Serves the repo on a free port, opens one
// route per family at 390 px and plays a win of 3x, 10x and 30x the stake through js/store.js (placeBet, payout, finishRound: the
// calls a game makes), then checks, for each win:
//   - the round is counted (so a win that never happened cannot pass the check);
//   - one .fxf-layer appears over #main with the route's family and the size of the win (data-family, data-tier), and holds the
//     planned number of pieces of the family's own kind (planFor in js/fx-families.js);
//   - the layer covers the stage, is fixed, takes no pointer events, and no element at the stage's centre is inside it;
//   - the layer is removed about 1.6 s after it was shown (timed in the page: between 1.4 s and 2.2 s);
// and under reduced motion (a second context): the same wins add no layer at all, while each round is still counted.
// Usage: node tools/playtest/family-fx-browser.cjs   (exit 0 when every check passes; needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));

// one route per family (js/families.js)
const ROUTES = { cards: 'baccarat', dice: 'craps', wheels: 'roulette', slots: 'slots', arcade: 'plinko', numbers: 'tileflip' };
const WINS = [['small', 3], ['big', 10], ['mega', 30]]; // the size js/fx.js picks: small from 3x, big from 10x, mega from 30x
const STAKE = 100; // MIN_BET in js/store.js
const WINDOW_NORMAL = 2600; // ms watched after each win: the layer lives 1.6 s
const WINDOW_CALM = 500; // ms watched under reduced motion: a layer, if any, would show at once

const problems = [];
const fail = (m) => { if (problems.length < 80) problems.push(m); };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: plays one win on the open route and watches the layer for `windowMs`. The MutationObserver times when the layer
// is added and removed, measured from the start of the win, and reads the layer as it is added.
async function playWin(page, stake, ret, windowMs) {
  return page.evaluate(async ({ stake, ret, windowMs }) => {
    const S = await import(new URL('js/store.js', location.origin + '/').href);
    const rounds0 = S.getSession().rounds;
    const seen = [];
    const snap = () => {
      const l = document.querySelector('.fxf-layer');
      const m = document.getElementById('main').getBoundingClientRect();
      const r = l.getBoundingClientRect();
      const cs = getComputedStyle(l);
      const hit = document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2);
      return {
        family: l.dataset.family,
        tier: l.dataset.tier,
        position: cs.position,
        pointerEvents: cs.pointerEvents,
        ariaHidden: l.getAttribute('aria-hidden'),
        pieces: [...l.querySelectorAll('.fxf-piece')].map((p) => p.className),
        rect: [r.left, r.top, r.width, r.height],
        stage: [m.left, m.top, m.width, m.height],
        hitInside: !!(hit && l.contains(hit)),
      };
    };
    const times = { add: null, gone: null, snap: null, layers: 0, layersAtAdd: null };
    const t0 = performance.now();
    const obs = new MutationObserver(() => {
      const l = document.querySelector('.fxf-layer');
      const n = document.querySelectorAll('.fxf-layer').length;
      times.layers = Math.max(times.layers, n);
      if (l && times.add === null) { times.add = performance.now() - t0; times.snap = snap(); times.layersAtAdd = n; }
      if (!l && times.add !== null && times.gone === null) times.gone = performance.now() - t0;
      if (l) seen.push(l.dataset.family + '/' + l.dataset.tier);
    });
    obs.observe(document.body, { childList: true });
    const bet = S.placeBet(stake);
    S.payout(ret);
    S.finishRound();
    await new Promise((r) => setTimeout(r, windowMs));
    obs.disconnect();
    return { bet, rounds: S.getSession().rounds - rounds0, add: times.add, gone: times.gone, snap: times.snap, seen: seen.length, layers: times.layers, layersAtAdd: times.layersAtAdd };
  }, { stake, ret, windowMs });
}

async function open(page, id) {
  await page.evaluate((id) => { location.hash = '#/' + id; }, id);
  await page.waitForFunction((id) => location.hash === '#/' + id && document.querySelector('main.view > section'), id, { timeout: 15000 });
  await page.waitForTimeout(300);
  return page.evaluate(() => document.querySelector('main.view').dataset.family || null);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const fam = await import(pathToFileURL(path.join(ROOT, 'js', 'families.js')).href);
    const fx = await import(pathToFileURL(path.join(ROOT, 'js', 'fx-families.js')).href);
    for (const [f, id] of Object.entries(ROUTES)) check(fam.familyOf(id) === f, `${id} is not in the ${f} family`);

    // normal motion: every family route, every size
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    for (const [family, id] of Object.entries(ROUTES)) {
      const viewFamily = await open(page, id);
      if (viewFamily !== family) fail(`${id}: main.view says family ${viewFamily}, expected ${family}`);
      for (const [tier, mult] of WINS) {
        const where = `${id} (${family}) at ${mult}x`;
        const r = await playWin(page, STAKE, STAKE * mult, WINDOW_NORMAL);
        if (!r.bet) fail(`${where}: the bet was refused, so no win was played`);
        if (r.rounds !== 1) fail(`${where}: the round was counted ${r.rounds} times, expected once`);
        if (r.add === null) { fail(`${where}: no .fxf-layer was added`); continue; }
        if (r.layersAtAdd !== 1) fail(`${where}: ${r.layersAtAdd} .fxf-layer elements when the win was shown, expected exactly 1`);
        if (r.layers !== 1) fail(`${where}: up to ${r.layers} .fxf-layer elements at once during the win, expected exactly 1`);
        const s = r.snap;
        if (r.add > 300) fail(`${where}: the layer came ${Math.round(r.add)} ms after the win, expected at once`);
        if (s.family !== family) fail(`${where}: the layer says family ${s.family}`);
        if (s.tier !== tier) fail(`${where}: the layer says size ${s.tier}, expected ${tier}`);
        const kind = fx.SPEC[family].piece;
        const want = fx.planFor(family, tier).length;
        if (s.pieces.length !== want) fail(`${where}: ${s.pieces.length} pieces, expected ${want}`);
        if (s.pieces.some((c) => !c.split(' ').includes(`fxf-${kind}`))) fail(`${where}: a piece is not of the family's kind ${kind}`);
        if (s.position !== 'fixed') fail(`${where}: the layer is ${s.position}, expected fixed`);
        if (s.pointerEvents !== 'none') fail(`${where}: the layer takes pointer events (${s.pointerEvents})`);
        if (s.ariaHidden !== 'true') fail(`${where}: the layer is not aria-hidden`);
        if (s.hitInside) fail(`${where}: the element at the stage's centre is inside the layer`);
        for (let i = 0; i < 4; i++) if (Math.abs(s.rect[i] - s.stage[i]) > 1) fail(`${where}: the layer does not cover the stage (${s.rect.map(Math.round)} vs ${s.stage.map(Math.round)})`);
        if (r.gone === null) fail(`${where}: the layer was not removed within ${WINDOW_NORMAL} ms`);
        else if (r.gone < 1400 || r.gone > 2200) fail(`${where}: the layer was removed after ${Math.round(r.gone)} ms, expected about 1600`);
        await page.waitForTimeout(100);
      }
      for (const m of errors.splice(0)) fail(`${id}: ${m}`);
    }
    await page.close();

    // reduced motion: the same wins add no layer, and each round is still counted
    const calm = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    calm.on('pageerror', (e) => fail('calm pageerror: ' + e.message));
    await calm.goto(base + '#/', { waitUntil: 'load' });
    await calm.waitForSelector('a.tile', { timeout: 15000 });
    for (const [family, id] of Object.entries(ROUTES)) {
      await open(calm, id);
      for (const [tier, mult] of WINS) {
        const where = `${id} (${family}) at ${mult}x under reduced motion`;
        const r = await playWin(calm, STAKE, STAKE * mult, WINDOW_CALM);
        if (!r.bet) fail(`${where}: the bet was refused, so no win was played`);
        if (r.rounds !== 1) fail(`${where}: the round was counted ${r.rounds} times, expected once`);
        if (r.layers !== 0) fail(`${where}: ${r.layers} .fxf-layer elements at once, expected none`);
        if (r.add !== null || r.seen !== 0) fail(`${where}: a .fxf-layer was added (${r.snap && r.snap.family}/${r.snap && r.snap.tier})`);
      }
    }
    await calm.close();
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(problems.length ? problems.join('\n') : 'family win moments in the browser: passed');
  process.exitCode = problems.length ? 1 : 0;
});

function check(ok, msg) { if (!ok) fail(msg); }
