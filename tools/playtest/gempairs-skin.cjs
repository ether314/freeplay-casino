// The rendered Gem Pairs cards: the gold-framed violet back, the ivory front with its gold-ringed dish and the glowing dish of a matched card (css/gempairsskin.css,
// assets/gempairs/plates.webp, made by tools/assets/gempairs-pieces.py and gempairs-pieces-finish.py; art lane, 2026-12-15, queue item 24).
//
//   node tools/playtest/gempairs-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/gempairs-skin.cjs      blocks the stylesheet and the picture; the check must FAIL
//   SHOTS=DIR node tools/playtest/gempairs-skin.cjs      also writes a screenshot of the board after a miss and two pairs into DIR
//
// It proves, on the real page, over a real game played to the last pair:
//   - THE PICTURES ARE THE FACES: before any flip all 16 backs paint plates.webp at 0% (300% wide, none of the game's gradient) and all 16 fronts at 50%; a matched pair's two
//     fronts move to 100% and no other card's does; two cards that do not match stay at 50% while they are up and turn back down.
//   - THE FLIP IS STILL THE GAME'S: the card keeps its 3D turn (preserve-3d, hidden backfaces), a turned card's transform flips it, and the whole game plays to "All pairs found".
//   - NOTHING MOVES: a card, and the symbol on it, are the same size with the skin as without, the board is 4 across, and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the sheet answers 200 and weighs under 20 KB; Dice loads it not.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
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
const near = (a, b, t) => Math.abs(a - b) <= t;
const pos = (v) => parseFloat(String(v).split(' ')[0]);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(w, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (opts.block || CONTROL) await page.route(/gempairsskin\.css|assets\/gempairs\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'memory'}`);
    await page.waitForTimeout(900);
    return page;
  }
  async function start(page) {
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    await page.waitForSelector('.gp-card');
    await page.waitForTimeout(300);
  }
  // every card's two faces: the picture, its position and size, the box
  const read = (page) => page.evaluate(() => [...document.querySelectorAll('.gp-card')].map((el) => {
    const cs = getComputedStyle(el), b = getComputedStyle(el.querySelector('.gp-back')), f = getComputedStyle(el.querySelector('.gp-front')), r = el.getBoundingClientRect(), ir = el.querySelector('.gp-front img').getBoundingClientRect();
    return { cls: el.className, src: el.querySelector('img').getAttribute('src'), tstyle: cs.transformStyle, transform: cs.transform, bface: b.backfaceVisibility, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, iw: Math.round(ir.width * 10) / 10,
      back: { img: b.backgroundImage, posx: b.backgroundPosition, size: b.backgroundSize }, front: { img: f.backgroundImage, posx: f.backgroundPosition, size: f.backgroundSize } };
  }));
  const plateOk = (face, want) => /plates\.webp/.test(face.img) && !/gradient/.test(face.img) && near(pos(face.posx), want, 0.5) && /^300%/.test(face.size);

  const page = await open(390);
  await start(page);
  const first = await read(page);
  if (first.length !== 16) fail(`${first.length} cards, expected 16`);
  const badB = first.filter((c) => !plateOk(c.back, 0)), badF = first.filter((c) => !plateOk(c.front, 50));
  if (badB.length) fail(`${badB.length} of ${first.length} backs do not paint the violet back (e.g. ${badB[0].back.img.slice(0, 60)} at ${badB[0].back.posx}, size ${badB[0].back.size})`);
  else ok(`all ${first.length} backs paint the violet back (plates.webp at 0%)`);
  if (badF.length) fail(`${badF.length} of ${first.length} fronts do not paint the ivory front (e.g. ${badF[0].front.img.slice(0, 60)} at ${badF[0].front.posx})`);
  else ok(`all ${first.length} fronts paint the ivory front (plates.webp at 50%)`);
  const bad3d = first.filter((c) => c.tstyle !== 'preserve-3d' || c.bface !== 'hidden');
  if (bad3d.length) fail(`${bad3d.length} cards lost the 3D turn (transform-style ${bad3d[0].tstyle}, backface ${bad3d[0].bface})`); else ok('every card keeps its 3D turn (preserve-3d, hidden backfaces)');
  const box = { w: first[0].w, h: first[0].h, iw: first[0].iw };
  const grid = await page.evaluate(() => { const g = document.querySelector('.gp-grid'); return getComputedStyle(g).gridTemplateColumns.split(' ').length; });
  if (grid !== 4) fail(`the board is ${grid} across, expected 4`); else ok('the board is 4 across');

  // a miss: two cards that differ stay on the ivory front while they are up, then turn back down
  const srcs = first.map((c) => c.src);
  const groups = {};
  srcs.forEach((s, i) => { (groups[s] = groups[s] || []).push(i); });
  const syms = Object.keys(groups);
  const cards = page.locator('.gp-card');
  const a = groups[syms[0]][0], b = groups[syms[1]][0];
  await cards.nth(a).click();
  await page.waitForTimeout(60);
  await cards.nth(b).click();
  await page.waitForTimeout(450);
  let st = await read(page);
  if (!/\bup\b/.test(st[a].cls) || !/\bup\b/.test(st[b].cls)) fail('a miss did not turn both cards up');
  else if (!plateOk(st[a].front, 50) || !plateOk(st[b].front, 50)) fail(`a miss's fronts are not the ivory front (${st[a].front.posx}, ${st[b].front.posx})`);
  else if (!/matrix3d\(-1|matrix\(-1/.test(st[a].transform)) fail(`an up card's transform is not a half turn (${st[a].transform})`);
  else ok('two cards that do not match: both turn up on the ivory front (50%) with a half turn');
  if (SHOTS) await page.locator('.gp-grid').screenshot({ path: path.join(SHOTS, 'gempairs-miss-390.png') });
  await page.waitForTimeout(700);
  st = await read(page);
  if (/\bup\b/.test(st[a].cls) || /\bup\b/.test(st[b].cls)) fail('a miss did not turn back down'); else ok('a miss turns back down');

  // the whole game: every pair in turn; a matched pair's fronts move to the glowing dish and nobody else's do
  let shotDone = false;
  for (let k = 0; k < syms.length; k++) {
    const [i, j] = groups[syms[k]];
    await cards.nth(i).click();
    await page.waitForTimeout(60);
    await cards.nth(j).click();
    await page.waitForTimeout(650);
    st = await read(page);
    const matched = st.map((c, n) => ({ n, m: /\bmatch\b/.test(c.cls) }));
    const nm = matched.filter((x) => x.m).length;
    if (nm !== 2 * (k + 1)) fail(`after pair ${k + 1} ${nm} cards are matched, expected ${2 * (k + 1)}`);
    for (const x of matched) {
      if (!plateOk(st[x.n].front, x.m ? 100 : 50)) fail(`pair ${k + 1}: card ${x.n} (${x.m ? 'matched' : 'not matched'}) front is at ${st[x.n].front.posx}, expected ${x.m ? '100%' : '50%'}`);
      if (!plateOk(st[x.n].back, 0)) fail(`pair ${k + 1}: card ${x.n} back is at ${st[x.n].back.posx}, expected 0%`);
    }
    if (SHOTS && !shotDone && k === 1) { shotDone = true; await page.locator('.gp-grid').screenshot({ path: path.join(SHOTS, 'gempairs-pairs-390.png') }); }
  }
  if (!failures.length) ok(`all ${syms.length} pairs: each matched pair's fronts move to the glowing dish (100%), the rest stay on the ivory front, every back stays violet`);
  await page.waitForTimeout(900);
  const done = await page.evaluate(() => /All pairs found|new best|first score/i.test(document.body.innerText));
  if (!done) fail('the game did not reach "All pairs found"'); else ok('the game plays to "All pairs found"');
  if (page.errs.length) fail(`page error ${page.errs[0]}`);
  const sheet = fs.statSync(path.join(ROOT, 'assets', 'gempairs', 'plates.webp')).size;
  if (page.hits['/assets/gempairs/plates.webp'] !== 200) fail(`assets/gempairs/plates.webp answered ${page.hits['/assets/gempairs/plates.webp']}`);
  else if (sheet > 20000) fail(`the sheet weighs ${sheet} bytes, over 20000`); else ok(`the sheet answered 200 (${sheet} bytes)`);
  await page.context().close();

  // the same sizes with the skin blocked, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    await start(blk);
    const c = (await read(blk))[0];
    if (near(box.w, c.w, 0.6) && near(box.h, c.h, 0.6)) ok(`a card is ${box.w} by ${box.h} with or without the skin`); else fail(`a card is ${box.w} by ${box.h} with the skin and ${c.w} by ${c.h} without`);
    if (near(box.iw, c.iw, 0.6)) ok(`the symbol is ${box.iw} px wide with or without the skin`); else fail(`the symbol is ${box.iw} px wide with the skin and ${c.iw} without`);
    await blk.context().close();
    const n = await open(320);
    await start(n);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  {
    const d = await open(1280, { route: 'dice' });
    const loaded = Object.keys(d.hits).filter((u) => /gempairsskin|assets\/gempairs\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Gem Pairs stylesheet nor its picture');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ngempairs-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
