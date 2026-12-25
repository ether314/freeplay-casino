// The numbers family's big-win banner (js/fx.js winBanner, css/families.css). Serves the repo on a free port and, at 320, 390 and
// 1280 px, opens a numbers route and a dice route (the family with no banner colour of its own), then calls winBanner the way a
// win does. Checks:
//   - on the numbers route the banner carries data-family="numbers" and its --tone is the family's rgb ("179, 157, 255");
//   - on the numbers route the banner's rays are painted in that colour (the computed background names the rgb);
//   - on the dice route the banner has no data-family and its rays keep the gold (no 179, 157, 255);
//   - a banner that the game gives its own tone keeps that tone on the numbers route.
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

// In the page: raise one banner, read it, and take it away. `tone` is an optional tone the game passes.
async function raise({ tone = null, family = null } = {}) {
  const fx = await import("/js/fx.js");
  fx.winBanner("BIG WIN", 500, tone, null, family);
  await new Promise((r) => setTimeout(r, 120));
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

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      try {
        await page.goto(`${base}#/${NUMBERS_ROUTE}`, { waitUntil: 'load' });
        await page.waitForSelector('main.view[data-family="numbers"]', { timeout: 15000 });
        await page.waitForTimeout(300);
        const num = await page.evaluate(raise, { family: 'numbers' });
        if (!num.found) fail(`${NUMBERS_ROUTE} at ${width}px: winBanner showed no banner`);
        else {
          if (num.family !== 'numbers') fail(`${NUMBERS_ROUTE} at ${width}px: the banner has data-family ${num.family}, not numbers`);
          if (!num.tone.replace(/\s+/g, ' ').includes(NUMBERS_RGB)) fail(`${NUMBERS_ROUTE} at ${width}px: the banner tone is "${num.tone}", not the numbers rgb`);
          if (!num.rays.includes(NUMBERS_RGB)) fail(`${NUMBERS_ROUTE} at ${width}px: the rays are not painted in the numbers colour: ${num.rays.slice(0, 90)}`);
        }
        const own = await page.evaluate(raise, { tone: '255, 80, 110', family: 'numbers' });
        if (!own.found) fail(`${NUMBERS_ROUTE} at ${width}px: a banner with its own tone showed nothing`);
        else if (!own.tone.includes('255, 80, 110')) fail(`${NUMBERS_ROUTE} at ${width}px: a game's own tone was replaced: "${own.tone}"`);

        await page.goto(`${base}#/${DICE_ROUTE}`, { waitUntil: 'load' });
        await page.waitForSelector('main.view', { timeout: 15000 });
        await page.waitForTimeout(300);
        const dice = await page.evaluate(raise, {});
        if (!dice.found) fail(`${DICE_ROUTE} at ${width}px: winBanner showed no banner`);
        else {
          if (dice.family) fail(`${DICE_ROUTE} at ${width}px: a non-numbers banner has data-family ${dice.family}`);
          if (dice.rays.includes(NUMBERS_RGB)) fail(`${DICE_ROUTE} at ${width}px: a non-numbers banner takes the numbers colour`);
        }
        // A dice banner raised after a hashchange to a numbers route keeps the gold: the colour follows the game that won.
        await page.evaluate((r) => { location.hash = `#/${r}`; }, NUMBERS_ROUTE);
        await page.waitForSelector('main.view[data-family="numbers"]', { timeout: 15000 });
        await page.waitForTimeout(300);
        const late = await page.evaluate(raise, {});
        if (!late.found) fail(`${width}px: a dice banner raised on a numbers route showed nothing`);
        else if (late.family || late.rays.includes(NUMBERS_RGB)) fail(`${width}px: a dice banner raised on a numbers route took the numbers colour`);
        // A numbers banner raised after a hashchange to a dice route keeps the numbers colour.
        await page.evaluate((r) => { location.hash = `#/${r}`; }, DICE_ROUTE);
        await page.waitForSelector('main.view:not([data-family="numbers"])', { timeout: 15000 });
        await page.waitForTimeout(300);
        const late2 = await page.evaluate(raise, { family: 'numbers' });
        if (!late2.found) fail(`${width}px: a numbers banner raised on a dice route showed nothing`);
        else if (late2.family !== 'numbers' || !late2.rays.includes(NUMBERS_RGB)) fail(`${width}px: a numbers banner raised on a dice route lost the numbers colour`);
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
  console.log(`numbers-win-banner: ok at ${WIDTHS.join(', ')} px (${NUMBERS_ROUTE} numbers colour, ${DICE_ROUTE} gold, own tone kept)`);
});
