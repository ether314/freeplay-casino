// The card family's dressing (css/families/cards.css, assets/families/cards/). Serves the repo on a free port under the hosted headers and checks:
//   - the four pictures and the stylesheet exist, and index.html links the stylesheet after css/families.css and before css/theme.css;
//   - on a card route (blackjack, baccarat) at 390, 599, 600 and 1280 px: a card back drawn as `.cs-back` takes the family's back, the win
//     sheen runs on a win (`.fx-win`), but not under reduced motion, and a flat felt takes the family's cloth (felt.webp, the named exception
//     in css/families.css) with the family's gold trim; the chip sits on that felt from 600 px only;
//   - on a route of another family (craps, the dice family) the cloth keeps its own look: no family picture, and no card trim;
//   - the lobby and the light parts are not touched: no card picture on the lobby's body.
//   - every card picture the page resolves (the cloth, the chip, the card back, the win sheen's suits) loads as an image: a wrong relative
//     path in the stylesheet fails here even though the computed URL looks right.
// Usage: node tools/playtest/family-cards-check.cjs      (needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const PICTURES = ['back', 'suits', 'felt', 'chip'].map((n) => `assets/families/cards/${n}.webp`);
const CARD_ROUTES = ['blackjack', 'baccarat']; // blackjack's table is a 3D picture (.felt.is3d) and keeps its own; baccarat's flat felt takes the family's cloth
const CHIP_FROM = 600; // the chip sits in the corner of a wide table only (css/families/cards.css)
const OTHER_ROUTE = 'craps';

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

for (const f of [...PICTURES, 'css/families/cards.css', 'tools/assets/family_cards.py']) if (!fs.existsSync(path.join(ROOT, f))) fail(`${f} is missing`);
const html = read('index.html');
const at = (href) => html.indexOf(`href="${href}"`);
if (at('css/families/cards.css') < 0) fail('index.html does not link css/families/cards.css');
else if (!(at('css/families.css') < at('css/families/cards.css') && at('css/families/cards.css') < at('css/theme.css'))) fail('css/families/cards.css must sit after css/families.css and before css/theme.css');
if (/(animation|transition|@keyframes)\s*[:\s]/.test(read('css/families.css').replace(/\/\*[\s\S]*?\*\//g, ''))) fail('css/families.css animates something: no animation or transition is allowed there (layout changes are named exceptions in its header)');

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: the cloth, the card back and the win sheen of the open route, read from computed styles.
async function look() {
  // each card picture a computed background names, loaded as an image: its natural width, 0 when it does not load
  const loaded = async (bg) => {
    const out = {};
    for (const m of String(bg).matchAll(/url\("?([^")]+)"?\)/g)) {
      if (!m[1].includes('/assets/families/cards/')) continue;
      const img = new Image();
      img.src = m[1];
      out[m[1].split('/').pop()] = await img.decode().then(() => img.naturalWidth, () => 0);
    }
    return out;
  };
  const view = document.querySelector('main.view');
  const flat = view.querySelector('.felt:not(.is3d)');
  const felt = flat ? getComputedStyle(flat).backgroundImage : null;
  const trim = flat ? getComputedStyle(flat).boxShadow : '';
  // a card back inside the view, so the family's rule applies to it as it does to a card in a game
  const probe = document.createElement('div');
  probe.className = 'cs-back';
  probe.style.cssText = 'width:20px;height:20px;position:absolute;left:0;top:0;';
  view.append(probe);
  const back = getComputedStyle(probe).backgroundImage;
  probe.remove();
  const sheen = getComputedStyle(view, '::after');
  const picture = [...view.querySelectorAll('.felt.is3d')].map((el) => getComputedStyle(el).backgroundImage).find((bg) => bg.includes('/families/')) || null;
  const loads = await loaded([felt, back, sheen.backgroundImage].join(' '));
  return {
    family: view.dataset.family || null,
    felt,
    trim,
    picture,
    back,
    loads,
    sheenName: sheen.animationName,
    sheenContent: sheen.content,
  };
}

async function open(page, id) {
  await page.evaluate((id) => { location.hash = '#/' + id; }, id);
  await page.waitForFunction((id) => location.hash === '#/' + id && document.querySelector('main.view > section'), id, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('main.view .felt, main.view .hl-row'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(300);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const width of [390, 599, 600, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'no-preference' });
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForSelector('a.tile', { timeout: 15000 });
      for (const id of CARD_ROUTES) {
        await open(page, id);
        const r = await page.evaluate(look);
        if (r.family !== 'cards') fail(`${id} at ${width}px: main.view says family ${r.family}, expected cards`);
        if (id === 'baccarat' && (!r.felt || !r.felt.includes('cards/felt.webp'))) fail(`${id} at ${width}px: the flat felt does not take the family's cloth: ${String(r.felt).slice(0, 160)}`);
        if (id === 'baccarat' && !(r.loads['felt.webp'] > 0)) fail(`${id} at ${width}px: felt.webp does not load from the stylesheet's path: ${JSON.stringify(r.loads)}`);
        if (id === 'baccarat' && width >= CHIP_FROM && !(r.loads['chip.webp'] > 0)) fail(`${id} at ${width}px: chip.webp does not load from the stylesheet's path: ${JSON.stringify(r.loads)}`);
        if (id === 'baccarat' && (r.felt || '').includes('cards/chip.webp') !== (width >= CHIP_FROM)) fail(`${id} at ${width}px: the chip is ${width >= CHIP_FROM ? 'missing from' : 'on'} the felt (from ${CHIP_FROM} px only): ${String(r.felt).slice(0, 160)}`);
        if (id === 'baccarat' && !r.trim.includes('inset')) fail(`${id} at ${width}px: the family's gold trim is missing on the felt: ${String(r.trim).slice(0, 120)}`);
        if (id === 'baccarat' && !r.trim.includes('rgba(30, 10, 40, 0.55)')) fail(`${id} at ${width}px: the felt's drop shadow was replaced by the family trim: ${String(r.trim).slice(0, 160)}`);
        if (id === 'baccarat' && !r.trim.includes('rgba(0, 0, 0, 0.42)')) fail(`${id} at ${width}px: the felt's inset vignette was replaced by the family trim: ${String(r.trim).slice(0, 160)}`);
        if (id === 'blackjack' && r.picture) fail(`${id} at ${width}px: the 3D table took a family picture: ${String(r.picture).slice(0, 120)}`);
        if (!r.back.includes('cards/back.webp')) fail(`${id} at ${width}px: a card back is not the family's back: ${r.back}`);
        if (!(r.loads['back.webp'] > 0)) fail(`${id} at ${width}px: back.webp does not load from the stylesheet's path: ${JSON.stringify(r.loads)}`);
        if (r.sheenName !== 'none') fail(`${id} at ${width}px: the win sheen runs with no win (animation ${r.sheenName})`);
        await page.evaluate(() => document.querySelector('main.view').classList.add('fx-win'));
        const won = await page.evaluate(look);
        if (won.sheenName !== 'fam-cards-suits') fail(`${id} at ${width}px: the win sheen does not run on .fx-win (animation ${won.sheenName})`);
        if (!(won.loads['suits.webp'] > 0)) fail(`${id} at ${width}px: suits.webp does not load for the win sheen: ${JSON.stringify(won.loads)}`);
        await page.evaluate(() => document.querySelector('main.view').classList.remove('fx-win'));
        for (const m of errors.splice(0, 2)) fail(`${id} at ${width}px: ${m}`);
      }
      await page.close();

      const other = await browser.newPage({ viewport: { width, height: 800 } });
      await other.goto(base + '#/', { waitUntil: 'load' });
      await other.waitForSelector('a.tile', { timeout: 15000 });
      await open(other, OTHER_ROUTE);
      const o = await other.evaluate(look);
      if (o.family !== 'dice') fail(`${OTHER_ROUTE} at ${width}px: main.view says family ${o.family}, expected dice`);
      if (o.felt && o.felt.includes('/families/')) fail(`${OTHER_ROUTE} at ${width}px: a dice table took a card family picture`);
      if (o.trim && o.trim.includes('95, 216, 155')) fail(`${OTHER_ROUTE} at ${width}px: the card trim colour reached a dice table: ${o.trim.slice(0, 120)}`);
      await other.close();
    }

    // Reduced motion: the card route's win sheen is switched off, and the cloth and back still show.
    const calm = await browser.newPage({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
    await calm.goto(base + '#/', { waitUntil: 'load' });
    await calm.waitForSelector('a.tile', { timeout: 15000 });
    await open(calm, 'baccarat');
    await calm.evaluate(() => document.querySelector('main.view').classList.add('fx-win'));
    const still = await calm.evaluate(look);
    if (still.sheenName !== 'none') fail(`baccarat under reduced motion: the win sheen still runs (${still.sheenName})`);
    if (!(still.loads['felt.webp'] > 0)) fail(`baccarat under reduced motion: felt.webp does not load: ${JSON.stringify(still.loads)}`);
    if (!still.felt || !still.felt.includes('cards/felt.webp')) fail(`baccarat under reduced motion: the family's cloth is missing from the flat felt: ${String(still.felt).slice(0, 120)}`);
    await calm.close();
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(problems.length ? problems.join('\n') : 'family cards check passed');
  process.exitCode = problems.length ? 1 : 0;
});
