// The rendered Gem Echo pads: a faceted gem in a gold bezel, dark while it waits and lit when it plays or is tapped (css/gemechoskin.css, assets/gemecho/plates.webp, made by
// tools/assets/gemecho-pieces.py and gemecho-pieces-finish.py; art lane, 2026-12-15, queue item 25).
//
//   node tools/playtest/gemecho-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/gemecho-skin.cjs      blocks the stylesheet and the picture; the check must FAIL
//   SHOTS=DIR node tools/playtest/gemecho-skin.cjs      also writes a screenshot of the board with one pad lit into DIR
//
// It proves, on the real page, over a real game (three rounds repeated back correctly, then a wrong tap):
//   - THE PICTURES ARE THE PADS: before the game each of the four pads paints its dark picture (plates.webp, 800% wide, none of the game's gradient, full opacity) at
//     n * 14.2857% (ruby 0, emerald 2, topaz 4, amethyst 6); every time the game lights a pad (the sequence, or your tap) that pad moves to its lit picture (n + 1) and
//     goes back when the game puts the light out, while the other three stay dark; the game's own pop and glow (a scale, a box-shadow) are still on a lit pad.
//   - THE GAME IS STILL THE GAME'S: the sequence the pads showed is the one the game accepts, and a wrong tap ends the round with every pad dark.
//   - NOTHING MOVES: a pad is the same size with the skin as without, the board is 2 across, and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the sheet answers 200 and weighs under 40 KB; Dice loads it not.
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
const STEP = 100 / 7;
const NAMES = ['ruby', 'emerald', 'topaz', 'amethyst'];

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
    if (opts.block || CONTROL) await page.route(/gemechoskin\.css|assets\/gemecho\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'echo'}`);
    await page.waitForTimeout(900);
    return page;
  }
  const readPads = (page) => page.evaluate(() => [...document.querySelectorAll('.ge-pad')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { cls: el.className, img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, opacity: cs.opacity, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  }));
  const dimOk = (c, i) => /plates\.webp/.test(c.img) && !/gradient/.test(c.img) && /^800%/.test(c.size) && near(pos(c.posx), 2 * i * STEP, 0.03) && c.opacity === '1';

  const page = await open(390);
  // the pads before the game
  const before = await readPads(page);
  if (before.length !== 4) fail(`${before.length} pads, expected 4`);
  const bad0 = before.map((c, i) => ({ c, i })).filter((x) => !dimOk(x.c, x.i));
  if (bad0.length) fail(`${bad0.length} of 4 waiting pads do not paint their dark picture (e.g. ${NAMES[bad0[0].i]}: ${bad0[0].c.img.slice(0, 50)} at ${bad0[0].c.posx}, size ${bad0[0].c.size}, opacity ${bad0[0].c.opacity})`);
  else ok('all four waiting pads paint their dark picture (plates.webp at 0%, 28.57%, 57.14% and 85.71%, full opacity)');
  const box = { w: before[0].w, h: before[0].h };
  const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.ge-grid')).gridTemplateColumns.split(' ').length);
  if (cols !== 2) fail(`the board is ${cols} across, expected 2`); else ok('the board is 2 across');

  // watch every light the game turns on or off: which pad, and where each pad's picture is at that moment
  await page.evaluate(() => {
    window.__ev = []; window.__seq = []; window.__phase = 'show';
    const pads = [...document.querySelectorAll('.ge-pad')];
    new MutationObserver((muts) => {
      for (const m of muts) {
        const el = m.target, i = pads.indexOf(el), on = el.classList.contains('on');
        const old = (m.oldValue || '').split(/\s+/).includes('on');
        if (on === old) continue;
        const cs = getComputedStyle(el);
        window.__ev.push({ i, on, phase: window.__phase, posx: cs.backgroundPosition, shadow: cs.boxShadow, transform: cs.transform,
          all: pads.map((p) => ({ on: p.classList.contains('on'), posx: getComputedStyle(p).backgroundPosition })) });
        if (on && window.__phase === 'show') window.__seq.push(i);
      }
    }).observe(document.querySelector('.ge-grid'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
  await page.getByRole('button', { name: 'Start', exact: true }).first().click();
  const pads = page.locator('.ge-pad');
  let shot = false;
  for (let round = 1; round <= 3; round++) {
    await page.waitForFunction(() => /your turn/i.test(document.querySelector('.ge-status').textContent), null, { timeout: 30000 });
    const seq = await page.evaluate(() => window.__seq.slice());
    if (seq.length !== round) fail(`round ${round}: the game showed ${seq.length} gems, expected ${round}`);
    await page.evaluate(() => { window.__seq.length = 0; window.__phase = 'input'; });
    for (const i of seq) {
      await pads.nth(i).click();
      await page.waitForTimeout(90);
      if (SHOTS && !shot && !CONTROL) { shot = true; await page.locator('.ge-grid').screenshot({ path: path.join(SHOTS, 'gemecho-lit-390.png') }); }
      await page.waitForTimeout(160);
    }
    await page.evaluate(() => { window.__phase = 'show'; });
  }
  await page.waitForFunction(() => /your turn/i.test(document.querySelector('.ge-status').textContent), null, { timeout: 30000 });
  // a wrong tap in round 4
  const seq4 = await page.evaluate(() => window.__seq.slice());
  await page.evaluate(() => { window.__seq.length = 0; window.__phase = 'input'; });
  const wrong = (seq4[0] + 1) % 4;
  await pads.nth(wrong).click();
  await page.waitForTimeout(500);
  const status = await page.evaluate(() => document.querySelector('.ge-status').textContent);
  const after = await readPads(page);
  if (!/Wrong gem in round 4/.test(status)) fail(`a wrong tap in round 4 gave the status "${status}"`); else ok('a wrong tap ends the game ("Wrong gem in round 4.")');
  // the game then shows what was wanted: the right pad stays lit and ringed (.answer), the tapped one is crossed (.wrong) and dark
  const right = seq4[0];
  const lit = after.map((c, i) => ({ c, i })).filter((x) => /\bon\b/.test(x.c.cls)).map((x) => x.i);
  const badEnd = after.map((c, i) => ({ c, i })).filter((x) => x.i !== right && !dimOk(x.c, x.i));
  const shown = after[right];
  if (lit.join() !== String(right) || !/\banswer\b/.test(shown.cls) || !/\bwrong\b/.test(after[wrong].cls)) fail(`after the wrong tap pads ${lit.join() || 'none'} are lit, expected only ${NAMES[right]} as the answer, with ${NAMES[wrong]} crossed`);
  else if (!near(pos(shown.posx), (2 * right + 1) * STEP, 0.03) || badEnd.length) fail(`after the wrong tap the answer paints ${shown.posx} and ${badEnd.length} other pads are not on their dark picture`);
  else ok('after a wrong tap the right pad stays on its lit picture as the answer, and the other three are dark');
  if (SHOTS && !CONTROL) await page.locator('.ge-grid').screenshot({ path: path.join(SHOTS, 'gemecho-answer-390.png') });

  // every light the game turned on or off, against the picture
  const ev = await page.evaluate(() => window.__ev);
  const ons = ev.filter((e) => e.on), offs = ev.filter((e) => !e.on);
  if (ons.length < 12) fail(`only ${ons.length} lights were seen over the game`);
  const wrongOn = ons.filter((e) => !near(pos(e.posx), (2 * e.i + 1) * STEP, 0.03));
  const wrongOff = offs.filter((e) => !near(pos(e.posx), 2 * e.i * STEP, 0.03));
  const wrongOthers = ev.filter((e) => e.all.some((p, j) => !near(pos(p.posx), (2 * j + (p.on ? 1 : 0)) * STEP, 0.03)));
  if (wrongOn.length) fail(`${wrongOn.length} of ${ons.length} lit pads were not on their lit picture (e.g. ${NAMES[wrongOn[0].i]} at ${wrongOn[0].posx})`);
  else if (wrongOff.length) fail(`${wrongOff.length} of ${offs.length} pads put out were not back on their dark picture`);
  else if (wrongOthers.length) fail(`${wrongOthers.length} light changes left some pad on the wrong picture (a pad off its own state)`);
  else ok(`${ons.length} lights over the game (${ons.filter((e) => e.phase === 'show').length} in the sequences, ${ons.filter((e) => e.phase === 'input').length} by tap): each lit pad is on its lit picture, each pad put out back on its dark one, the other three dark`);
  const noGlow = ons.filter((e) => e.shadow === 'none' || e.transform === 'none');
  if (noGlow.length) fail(`${noGlow.length} lit pads lost the game's own glow or pop (box-shadow ${noGlow[0].shadow}, transform ${noGlow[0].transform})`); else ok("a lit pad keeps the game's own glow and pop");
  if (page.errs.length) fail(`page error ${page.errs[0]}`);
  const sheet = fs.statSync(path.join(ROOT, 'assets', 'gemecho', 'plates.webp')).size;
  if (page.hits['/assets/gemecho/plates.webp'] !== 200) fail(`assets/gemecho/plates.webp answered ${page.hits['/assets/gemecho/plates.webp']}`);
  else if (sheet > 40000) fail(`the sheet weighs ${sheet} bytes, over 40000`); else ok(`the sheet answered 200 (${sheet} bytes)`);
  await page.context().close();

  // the same size with the skin blocked, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    const c = (await readPads(blk))[0];
    if (near(box.w, c.w, 0.6) && near(box.h, c.h, 0.6)) ok(`a pad is ${box.w} by ${box.h} with or without the skin`); else fail(`a pad is ${box.w} by ${box.h} with the skin and ${c.w} by ${c.h} without`);
    await blk.context().close();
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  {
    const d = await open(1280, { route: 'dice' });
    const loaded = Object.keys(d.hits).filter((u) => /gemechoskin|assets\/gemecho\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Gem Echo stylesheet nor its picture');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ngemecho-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
