// The numbers family's win moment: the big-win banner (js/fx.js winBanner) and the result glow, coloured in css/families.css. Serves the repo on a free port and, at 320, 390 and
// 1280 px, stakes through js/store.js on a numbers route and on a dice route (a family with no banner colour) and raises a banner.
// The colour must follow the game that took the stake, not the open screen. Checks:
//   - no stake yet: the banner has no data-family;
//   - stake on the numbers route: the banner carries data-family="numbers" and its rays are painted in the family's rgb;
//   - a banner that the game gives its own tone keeps that tone and is not marked;
//   - stake on the dice route: gold; and still gold if the player has moved to the numbers route before the banner shows;
//   - stake on the numbers route: still the numbers colour if the player has moved to the dice route before the banner shows;
//   - a 20x round settled through the store, with no call to winBanner here, raises a numbers-coloured banner;
//   - a winning result glow (js/fx.js resultGlow) has a rim in the family's rgb on the numbers screen, and none on the dice
//     screen, after a loss, or once the glow has ended.
// It fails if the banner is not found: a call that shows nothing proves nothing. Usage: node tools/playtest/numbers-win-banner.cjs
// (needs Playwright with Chromium).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const NUMBERS_ROUTE = process.env.NUMBERS_ROUTE || 'stacksort';
const DICE_ROUTE = process.env.DICE_ROUTE || 'dice';
const NUMBERS_RGB = '179, 157, 255'; // css/families.css, [data-family='numbers'] --fam-rgb
const WIDTHS = [320, 390, 1280];
const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: take one minimum stake on the open screen, the way a game's Play button does.
async function stake() {
  const store = await import('/js/store.js');
  const ok = store.placeBet(store.MIN_BET);
  store.finishRound();
  return ok;
}

// In the page: read the banner that is up and take it away.
async function read() {
  const el = document.querySelector('.bw');
  if (!el) return { found: false };
  const rays = el.querySelector('.bw-rays');
  const out = {
    found: true,
    family: el.dataset.family || null,
    tone: getComputedStyle(el).getPropertyValue('--tone').trim(),
    rays: rays ? getComputedStyle(rays).backgroundImage : '',
  };
  el.remove();
  return out;
}

// In the page: raise one banner as a game does. `tone` is an optional tone the game passes.
async function raise(tone = null) {
  const fx = await import('/js/fx.js');
  document.querySelectorAll('.bw').forEach((e) => e.remove());
  fx.winBanner('BIG WIN', 500, tone);
}

// In the page: light the open screen as a result does (ret against a stake of 1) and read its rim, then again after the glow.
async function glow(ret) {
  const fx = await import('/js/fx.js');
  const main = document.querySelector('main.view');
  main.classList.remove('fx-win', 'fx-lose');
  const rim = () => {
    const s = getComputedStyle(main);
    return s.outlineStyle === 'none' ? '' : s.outlineColor;
  };
  fx.resultGlow(main, ret, 1);
  await new Promise((r) => setTimeout(r, 200)); // the colour settles a moment after the class goes on
  const lit = rim();
  await new Promise((r) => setTimeout(r, 900)); // js/fx.js takes the class off after 900 ms
  return { lit, after: rim() };
}

// In the page: a 20x round paid through the store, which js/fx.js celebrates by itself.
async function settleBigWin() {
  const store = await import('/js/store.js');
  document.querySelectorAll('.bw').forEach((e) => e.remove());
  store.placeBet(store.MIN_BET);
  store.payout(store.MIN_BET * 20);
  store.finishRound();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      const go = async (route) => {
        await page.evaluate((r) => { location.hash = `#/${r}`; }, route);
        await page.waitForSelector(route === NUMBERS_ROUTE ? 'main.view[data-family="numbers"]' : 'main.view:not([data-family="numbers"])', { timeout: 15000 });
        await page.waitForTimeout(300);
      };
      const banner = async (tone) => {
        await page.evaluate(raise, tone);
        return page.evaluate(read);
      };
      const lilac = (b, what) => {
        if (!b.found) fail(`${width}px: ${what}: no banner`);
        else if (b.family !== 'numbers' || !b.rays.includes(NUMBERS_RGB)) fail(`${width}px: ${what}: not in the numbers colour (data-family ${b.family}, rays ${b.rays.slice(0, 90)})`);
      };
      const gold = (b, what) => {
        if (!b.found) fail(`${width}px: ${what}: no banner`);
        else if (b.family || b.rays.includes(NUMBERS_RGB)) fail(`${width}px: ${what}: took the numbers colour`);
      };
      const bet = async () => {
        if (!(await page.evaluate(stake))) fail(`${width}px: the stake was refused, so this case proves nothing`);
      };
      try {
        await page.goto(`${base}#/${NUMBERS_ROUTE}`, { waitUntil: 'load' });
        await page.waitForSelector('main.view[data-family="numbers"]', { timeout: 15000 });
        await page.waitForTimeout(300);
        gold(await banner(), 'numbers screen, no stake yet');
        const win = await page.evaluate(glow, 2);
        if (!win.lit.includes(NUMBERS_RGB)) fail(`${width}px: a win on the numbers screen: no rim in the numbers colour (rim "${win.lit}")`);
        if (win.after) fail(`${width}px: the numbers rim stayed after the glow (rim "${win.after}")`);
        const loss = await page.evaluate(glow, 0);
        if (loss.lit) fail(`${width}px: a loss on the numbers screen has a rim ("${loss.lit}")`);

        await bet();
        lilac(await banner(), 'stake and banner on the numbers screen');
        const own = await banner('255, 80, 110');
        if (!own.found) fail(`${width}px: a banner with its own tone showed nothing`);
        else if (own.family || !own.tone.includes('255, 80, 110')) fail(`${width}px: a game's own tone was replaced (data-family ${own.family}, tone "${own.tone}")`);

        await go(DICE_ROUTE);
        lilac(await banner(), 'numbers stake, banner after moving to dice');
        await bet();
        gold(await banner(), 'stake and banner on the dice screen');
        const dice = await page.evaluate(glow, 2);
        if (dice.lit) fail(`${width}px: a win on the dice screen took a rim ("${dice.lit}")`);
        await go(NUMBERS_ROUTE);
        gold(await banner(), 'dice stake, banner after moving to numbers');

        await page.waitForTimeout(500); // js/fx.js raises no banner of its own within 300 ms of another
        await page.evaluate(settleBigWin);
        await page.waitForSelector('.bw', { timeout: 5000 });
        lilac(await page.evaluate(read), 'a 20x round settled through the store');
        for (const e of errors) fail(`${width}px: ${e}`);
      } catch (e) {
        fail(`${width}px: ${e.message.split('\n')[0]}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) {
    console.log(problems.join('\n'));
    console.log(`numbers-win-banner: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(`numbers-win-banner: ok at ${WIDTHS.join(', ')} px (${NUMBERS_ROUTE} numbers colour, ${DICE_ROUTE} gold, follows the stake, own tone kept, result rim on numbers only)`);
});
