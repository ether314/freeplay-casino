// The game families (js/families.js, css/families.css). Serves the repo on a free port under the hosted headers and checks:
//   - every lobby route has a family, no id is listed twice and no listed id is missing from the lobby;
//   - every route, played at a 320 px phone: the screen names its family, the game's own dark parts get the family's
//     tokens, the parts with no background of their own get its backdrop (no game's art is replaced), and the shared
//     light parts keep the tokens of css/theme.css;
//   - the named exceptions: a family may ship its own table backdrop (OWN_BACKDROP below), which replaces the shared cloth, its own
//     pieces on a game's part (OWN_PIECES below: the arcade family's Bucket Pick pegs and ball), its own cloth over a game's flat
//     felt (OWN_CLOTH below: the card family's felt.webp on .felt:not(.is3d), checked by tools/playtest/family-cards-check.cjs),
//     the numbers family's lilac tile on an unsorted Stack Sort tile (OWN_TILES below),
//     and one stage picture per wheel on the named parts of a wheel game (OWN_STAGE below: the stand, rim or pointer); every other
//     family's cloth is assets/family/bg-<family>.webp;
//   - the family lettering adds no sideways overflow or spilled text (measured with the family on and off);
//   - the lobby, header, footer and a dialog keep the theme tokens, and the same holds at 390 and 1280 px.
// Usage: node tools/playtest/families-check.cjs      (needs Playwright with Chromium)
//   FAMILIES_GAMES=dice,slots   only these routes (default: every lobby route)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const FAMILY_NAMES = ['cards', 'dice', 'wheels', 'slots', 'arcade', 'numbers'];
// The exceptions to the cloth rule: the wheels family's own backdrop (css/families/wheels.css) and the dice family's own tray
// (css/families/dice.css), pictures under assets/families/. A family listed here must still have its cloth under the path given;
// any other family's cloth is assets/family/bg-<family>.webp.
const OWN_BACKDROP = { wheels: 'families/wheels/backdrop.webp', dice: 'families/dice/tray.webp' };
// The named exception for a flat felt (decision 2026-12-25, recorded in css/families.css): the card family's cloth lies over a card route's
// .felt:not(.is3d) and replaces that felt's own art, and only there. Only that selector and only that picture under assets/families/.
const OWN_CLOTH = { cards: [{ part: '.felt:not(.is3d)', picture: 'families/cards/felt.webp' }] };
// The named exception for unsorted tiles (css/families.css, the numbers and puzzles tiles): the numbers family's lilac tile replaces the
// tile's own gradient on the rows of Stack Sort that are not sorted yet, and only there. Only that selector and that picture under assets/family/.
const OWN_TILES = { numbers: [{ part: '.ss-row:not(.sorted) .ss-tile:not(.empty)', picture: 'family/tile-numbers.webp' }] };
// The other named exception: a family's own pieces on a game's part (the arcade family's Bucket Pick pegs and ball, assets/family/arcade-pellet.webp and
// arcade-token.webp). Only these classes, and only a picture from that family's assets/family/<family>- files; tools/playtest/family-arcade-pieces-check.cjs checks them.
const OWN_PIECES = { arcade: ['bkt-peg', 'bkt-ball'] };
// The named exception for a stage picture (decision 2026-12-25: one documented picture per wheel; css/families/wheels.css). Each entry is one
// route (and its Boost), the one element or ::before/::after that takes the picture, and the picture: the Lucky Wheel's brass stand under its stage panel,
// the family rim on Orbit Match, Compass Pick and Respin Wheel, the family pointer on Ring Echo and Twin Wheels. Allowed only there and only
// while the family is on. On an element (the stand, Ring Echo's pointer) it is one more url() in the list: the pictures the game drew must be
// the same once it is taken out. Only the url() pictures are compared; gradients, background-size and background-position are not, and
// css/families/wheels.css keeps them by review. Any other part or pseudo-element that shows one of these pictures, a second picture on a
// route, or a listed route without its picture is a failure. A part that gains any other picture is still a change of the game's art.
const OWN_STAGE = { wheels: [
  { route: 'wheel', part: '.wheel-game .wheel-screen', picture: 'families/wheels/stand.webp' },
  { route: 'orbitmatch', part: '.ob-stage', pseudo: '::before', picture: 'families/wheels/rim.webp' },
  { route: 'compasspick', part: '.cp2-compass', pseudo: '::before', picture: 'families/wheels/rim.webp' },
  { route: 'respinwheel', part: '.rsw-svg image.rsw-rim', svg: true, picture: 'families/wheels/rim.webp' },
  { route: 'ringecho', part: '.rg-pointer', picture: 'families/wheels/pointer.webp' },
  { route: 'twinwheels', part: '.twn-wheel', pseudo: '::after', picture: 'families/wheels/pointer.webp' },
] };
// the pictures that may hang over their part, taken away while spilled content is measured: Orbit Match's rim, by its own box (Compass Pick's had it
// already, from css/dialskin.css), and the numbers lilac frame, which stands 8 px out of its board to meet the slim tray (css/families.css): Balance Beam's,
// Weighing Scale's and Zigzag's ::after (the frame's box is inset -8px there, css/families.css)
const OVERHANG = ['.ob-stage::before', '.bb-board::after', '.wsc-board::after', '.zz-board::after'];
const TOKENS = ['--gold', '--gold2', '--gold3', '--line', '--panel', '--gold-text', '--display', '--isle-bg'];

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };
// The dice family's own pictures must exist, and its sheet must name only files that exist (a missing picture would be a silent fallback).
for (const f of ['tray', 'material', 'rail', 'pips']) if (!fs.existsSync(path.join(ROOT, `assets/families/dice/${f}.webp`))) fail(`missing assets/families/dice/${f}.webp`);
for (const u of read('css/families/dice.css').matchAll(/url\('([^']+)'\)/g)) if (!fs.existsSync(path.resolve(ROOT, 'css/families', u[1]))) fail(`css/families/dice.css names ${u[1]}, which is not there`);
if (!/css\/families\/dice\.css/.test(read('index.html'))) fail('index.html does not load css/families/dice.css');

// The tokens the light parts must keep, read from the text of css/theme.css, so a rule that leaked onto :root is caught too.
const rootBlock = read('css/theme.css').match(/\n:root \{([\s\S]*?)\n\}/);
const THEME = Object.fromEntries([...(rootBlock ? rootBlock[1] : '').matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
// a token that names another (--display: var(--fun)) is compared by the value it resolves to
for (const k of Object.keys(THEME)) for (let i = 0; i < 4; i++) THEME[k] = THEME[k].replace(/var\((--[a-z0-9-]+)\)/g, (all, n) => THEME[n] || all);
for (const t of ['--gold', '--gold2', '--line', '--panel', '--display']) if (!THEME[t]) fail(`cannot read ${t} from the :root of css/theme.css`);

if (/(animation|transition|@keyframes)\s*[:\s]/.test(read('css/families.css').replace(/\/\*[\s\S]*?\*\//g, ''))) fail('css/families.css animates something: no animation or transition is allowed there (layout changes are named exceptions in its header)');

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: what one open route looks like. `theme` is the light tokens, `id` the route.
async function look({ id, theme, tokens, ownBackdrop, ownPieces, ownCloth, ownTiles, ownStage }) {
  const { familyOf } = await import('./js/families.js');
  const out = [];
  const view = document.querySelector('main.view');
  const family = familyOf(id);
  const flat = (s) => s.replace(/\s+/g, ' ').trim();
  const token = (el, t) => flat(getComputedStyle(el).getPropertyValue(t));
  const name = (el) => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].join('.') : '');
  if ((view.dataset.family || null) !== family) out.push(`main.view says family ${view.dataset.family || 'none'}, the registry says ${family}`);
  const light = [document.body, ...document.querySelectorAll('.topbar, .footer, main.view, main.view .game-head, main.view .bet-line, main.view .chip, main.view .btn-primary, .modal, .modal .btn')]
    .filter((el) => !el.closest('[data-isle]'));
  for (const el of light) {
    const off = tokens.filter((t) => theme[t] && token(el, t) !== flat(theme[t]));
    if (off.length) { out.push(`light part ${name(el)} lost the theme.css token ${off[0]}: ${token(el, off[0])}`); break; }
  }
  const isles = [...view.querySelectorAll('[data-isle]:not([data-band])')].filter((el) => !el.parentElement.closest('[data-isle]'));
  if (family && isles.length) {
    const accent = token(view, '--fam-accent');
    const bg = token(view, '--fam-bg');
    if (!accent || !bg) out.push(`family ${family} has no --fam-accent or --fam-bg`);
    for (const el of isles) {
      if (token(el, '--gold') !== accent || token(el, '--isle-bg') !== bg) { out.push(`game part ${name(el)} did not get the ${family} tokens`); break; }
    }
  }
  // the cloth goes only where a game names no background: every picture and gradient a game drew is still there
  let cloth = 0;
  if (family) {
    const parts = [...view.querySelectorAll('[data-isle], [data-isle] *')];
    const images = () => parts.map((el) => getComputedStyle(el).backgroundImage);
    const on = images();
    delete view.dataset.family;
    const off = images();
    view.dataset.family = family;
    const art = (v) => (v.match(/url\([^)]*\)/g) || []).join();
    parts.forEach((el, i) => {
      const own = ownBackdrop[family];
      const piece = (ownPieces[family] || []).some((c) => el.classList.contains(c)) && on[i].includes(`/assets/family/${family}-`);
      if (piece) return;
      // the named flat-felt cloth (OWN_CLOTH): it replaces that felt's own art on purpose, so only its own selector and picture are let through
      if ((ownCloth[family] || []).some((c) => el.matches(c.part) && on[i].includes(`/assets/${c.picture}`))) { cloth++; return; }
      // the named tile picture (OWN_TILES): it replaces the tile's own art on purpose, only on its selector and picture
      if ((ownTiles[family] || []).some((c) => el.matches(c.part) && on[i].includes(`/assets/${c.picture}`))) return;
      const ours = on[i].includes('/assets/family/') || (own !== undefined && on[i].includes(`/assets/${own}`));
      const stage = (ownStage[family] || []).find((s) => !s.pseudo && !s.svg && el.matches(s.part) && on[i].includes(`/assets/${s.picture}`));
      if (ours) cloth++;
      const drawn = stage ? art(on[i]).split(',').filter((u) => !u.includes(`/assets/${stage.picture}`)).join() : art(on[i]);
      if (ours ? off[i] !== 'none' || !on[i].includes(own !== undefined ? own : `bg-${family}.webp`) : drawn !== art(off[i])) out.push(`the family changed the art of ${name(el)}`);
    });
  }
  // the stage pictures, wherever they show (elements, ::before, ::after and SVG images): only the documented places, one picture per route
  const listed = Object.values(ownStage).flat();
  const stagePictures = [...new Set(listed.map((s) => s.picture))];
  const shown = [];
  const game = id.replace(/boost$/, ''); // a Boost route draws with its game's parts
  for (const el of view.querySelectorAll('*')) {
    for (const pseudo of [undefined, '::before', '::after']) {
      const image = getComputedStyle(el, pseudo).backgroundImage + (!pseudo && el.tagName === 'image' ? ` /${el.getAttribute('href')}` : '');
      for (const picture of stagePictures.filter((p) => image.includes(`/${p}`))) {
        const entry = listed.find((s) => s.route === game && s.pseudo === pseudo && s.picture === picture && el.matches(s.part));
        if (entry) shown.push(entry); else out.push(`${picture} is on ${name(el)}${pseudo || ''}, which is not a documented stage-picture place`);
      }
    }
  }
  if (new Set(shown.map((s) => s.picture)).size > 1) out.push('more than one stage picture on one wheel');
  for (const s of listed.filter((s) => s.route === game)) if (!shown.includes(s)) out.push(`the documented stage picture ${s.picture} is not on ${s.part}${s.pseudo || ''}`);
  return { out: out.slice(0, 3), isles: isles.length, cloth };
}

// In the page: the sideways overflow of the page and the game parts whose content spills out of them. A documented stage picture on a ::before or
// ::after may hang over its part on purpose (Orbit Match's rim): it counts in the page's width, and is taken away while the parts are measured.
async function spill(overhang) {
  await document.fonts.ready;
  const els = [...document.querySelectorAll('main.view [data-isle], main.view [data-isle] *')];
  const page = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const hide = document.head.appendChild(document.createElement('style'));
  hide.textContent = overhang.map((s) => `main.view[data-family] ${s} { display: none !important; }`).join('\n');
  const spilled = els.flatMap((el, i) => (!(el instanceof SVGElement) && el.clientWidth > 0 && getComputedStyle(el).overflowX === 'visible' && el.scrollWidth > el.clientWidth + 2
    ? [`${i}:${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${el.scrollWidth}/${el.clientWidth}`] : []));
  hide.remove();
  return { page, spilled };
}

async function open(page, id) {
  await page.evaluate((id) => { location.hash = '#/' + id; }, id);
  await page.waitForFunction((id) => location.hash === '#/' + id && document.querySelector('main.view > section'), id, { timeout: 15000 });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    let errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    const tiles = await page.$$eval('a.tile', (els) => els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')));
    const sins = [...(read('js/games/sins.js').match(/export const SINS = \[([\s\S]*?)\n\];/) || ['', ''])[1].matchAll(/id: '([a-z0-9]+)'/g)].map((m) => m[1]);
    const listed = [...read('js/main.js').matchAll(/\{ id: '([a-z0-9]+)', name:/g)].map((m) => m[1]);
    const routes = [...new Set([...tiles, ...listed, ...sins])].filter(Boolean);

    const registry = await page.evaluate(async () => (await import('./js/families.js')).FAMILIES);
    if (Object.keys(registry).join() !== FAMILY_NAMES.join()) fail(`the families are ${Object.keys(registry).join()}, expected ${FAMILY_NAMES.join()}`);
    const ids = Object.values(registry).flat();
    for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) fail(`'${id}' is listed twice in js/families.js`);
    const known = new Set(routes);
    for (const id of ids) if (!known.has(id) && !known.has(id + 'boost')) fail(`js/families.js lists '${id}', which is not a route`);
    const unmapped = await page.evaluate(async (routes) => { const { familyOf } = await import('./js/families.js'); return routes.filter((id) => !familyOf(id)); }, routes);
    if (unmapped.length) fail(`routes with no family: ${unmapped.join(' ')}`);
    for (const f of FAMILY_NAMES) {
      const r = await page.request.get(`${base}assets/family/bg-${f}.webp`);
      if (!r.ok()) fail(`assets/family/bg-${f}.webp is missing`);
    }

    const check = async (id, at) => {
      const r = await page.evaluate(look, { id, theme: THEME, tokens: TOKENS, ownBackdrop: OWN_BACKDROP, ownPieces: OWN_PIECES, ownCloth: OWN_CLOTH, ownTiles: OWN_TILES, ownStage: OWN_STAGE });
      for (const m of r.out) fail(`${id || 'lobby'} at ${at}px: ${m}`);
      return r;
    };
    await check('', 320);
    const only = (process.env.FAMILIES_GAMES || '').split(',').filter(Boolean);
    const play = only.length ? only : routes;
    let themed = 0;
    const clothed = new Map();
    const samples = new Map();
    for (const id of play) {
      try {
        await open(page, id);
        const r = await check(id, 320);
        if (r.isles) themed++;
        const family = await page.evaluate(() => document.querySelector('main.view').dataset.family);
        if (r.cloth) clothed.set(family, (clothed.get(family) || 0) + 1);
        if (r.isles && (samples.get(family) || []).length < 3) samples.set(family, [...(samples.get(family) || []), id]);
        // on, off, on again: a picture or a 3D table still arriving must not be read as the lettering's doing
        const setFamily = (f) => page.evaluate((f) => { const v = document.querySelector('main.view'); if (f) v.dataset.family = f; else delete v.dataset.family; }, f);
        const on = await page.evaluate(spill, OVERHANG);
        await setFamily('');
        const off = await page.evaluate(spill, OVERHANG);
        await setFamily(family);
        const again = await page.evaluate(spill, OVERHANG);
        const wider = Math.min(on.page, again.page) - off.page;
        if (wider > 1) fail(`${id} at 320px: the family makes the page ${wider}px wider`);
        const bare = (x) => x.replace(/ .*/, '');
        const added = again.spilled.filter((x) => on.spilled.some((y) => bare(y) === bare(x)) && !off.spilled.some((y) => bare(y) === bare(x)));
        if (added.length) fail(`${id} at 320px: the family lettering spills out of its box: ${added.slice(0, 2).join(', ')}`);
      } catch (e) { fail(`${id}: ${String(e.message || e).split('\n')[0]}`); }
      for (const m of errors.slice(0, 2)) fail(`${id}: ${m}`);
      errors = [];
    }

    if (!only.length) for (const f of FAMILY_NAMES) if (!clothed.get(f)) fail(`no ${f} route shows the family's backdrop`);

    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page, 'progress').catch(() => {});
      await check('progress', width);
      for (const id of [...samples.values()].flat()) {
        await open(page, id);
        await check(id, width);
      }
    }
    await open(page, play[0]);
    await page.locator('button.numbers-btn').click();
    await page.waitForSelector('.modal', { timeout: 5000 });
    await check(play[0], 1280);
    for (const m of errors.slice(0, 2)) fail(m);

    console.log(`families: ${play.length} routes played, ${themed} with marked game parts, ${FAMILY_NAMES.map((f) => `${f} ${registry[f] ? registry[f].length : 0}`).join(', ')}`);
    console.log(`routes with the backdrop on a part: ${FAMILY_NAMES.map((f) => `${f} ${clothed.get(f) || 0}`).join(', ')}`);
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  }
  await browser.close();
  server.close();
  for (const p of problems) console.log('FAIL  ' + p);
  console.log(problems.length ? `families check: ${problems.length} problem(s)` : 'families check passed');
  process.exit(problems.length ? 1 : 0);
});
