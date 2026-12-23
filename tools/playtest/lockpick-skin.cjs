// The rendered Lockpick dials: a brass bezel round a satin-ebony drum with a knurled flange and an up-and-down cue (css/lockpickskin.css, assets/lockpick/dials.webp, made by
// tools/assets/lockpick-pieces.py and lockpick-pieces-finish.py; art lane, 2026-12-15, queue item 26).
//
//   node tools/playtest/lockpick-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/lockpick-skin.cjs      blocks the stylesheet and the picture; the check must FAIL
//   SHOTS=DIR node tools/playtest/lockpick-skin.cjs      also writes a screenshot of the board after two guesses into DIR
//
// It proves, on the real page, over a real round (guessing by the game's own higher / lower hints until the code opens):
//   - THE PICTURES ARE THE DIALS: each of the three dials paints dials.webp (200% wide, none of the game's gradient, no native arrow) at 0% while it waits, and at 100% for
//     the one dial that has the keyboard focus (Tab reaches each in turn); the others stay at 0%.
//   - A DIAL IS STILL A SELECT: ten options, the digit is its own text in gold, a chosen value sticks, and the arrow keys step it.
//   - THE GAME IS STILL THE GAME'S: the hints the game prints solve the code, the board then says Cracked, and the history numbers are gold.
//   - NOTHING MOVES: a dial is 107.5 by 49 px with the skin and without it (two contexts), and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the sheet answers 200 and weighs under 12 KB; Dice loads it not.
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
    if (opts.block || CONTROL) await page.route(/lockpickskin\.css|assets\/lockpick\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'lockpick'}`);
    if (!opts.route) {
      await page.getByRole('button', { name: 'Start', exact: true }).first().click();
      await page.waitForSelector('.lp-try', { state: 'visible' });
    }
    await page.waitForTimeout(700);
    return page;
  }
  const readDials = (page) => page.evaluate(() => [...document.querySelectorAll('.lp-digit')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, appearance: cs.appearance, color: cs.color, value: el.value, options: el.options.length, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  }));
  const isPicture = (c) => /dials\.webp/.test(c.img) && !/gradient/.test(c.img) && /^200%/.test(c.size) && c.appearance === 'none';

  const page = await open(390);
  await page.evaluate(() => document.activeElement.blur()); // Start hands the focus to the first dial, which shows its focus picture
  const dials = await readDials(page);
  if (dials.length !== 3) fail(`${dials.length} dials, expected 3`);
  else if (dials.every((c) => isPicture(c) && near(pos(c.posx), 0, 0.03))) ok('three dials, each painting dials.webp (200% wide, no gradient, no native arrow) at its idle picture');
  else fail(`the dials do not paint the picture: ${JSON.stringify(dials.map((c) => [c.img.slice(0, 50), c.size, c.posx, c.appearance]))}`);
  if (dials.every((c) => c.options === 10 && c.color === 'rgb(255, 226, 138)')) ok('each dial is still a select of ten digits with its digit in gold');
  else fail(`options ${dials.map((c) => c.options)}, color ${dials.map((c) => c.color)}`);
  const box = dials[0];
  const sheetUrl = Object.keys(page.hits).find((u) => /assets\/lockpick\/dials\.webp/.test(u));
  if (!sheetUrl) fail('the sheet was never fetched');
  else {
    const st = page.hits[sheetUrl], size = fs.statSync(path.join(ROOT, 'assets/lockpick/dials.webp')).size;
    if (st === 200 && size < 12288) ok(`the sheet answers ${st} and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`the sheet answers ${st}, ${size} bytes`);
  }

  // the keyboard focus: Tab reaches each dial in turn and only that one takes the lit picture
  {
    let seen = 0, bad = 0;
    await page.locator('.lp-digit').first().focus();
    for (let i = 0; i < 3; i++) {
      const st = await page.evaluate(() => [...document.querySelectorAll('.lp-digit')].map((el) => ({ focus: el === document.activeElement, pos: getComputedStyle(el).backgroundPosition })));
      const f = st.findIndex((x) => x.focus);
      if (f < 0) { bad++; fail(`Tab ${i + 1}: no dial has the focus`); }
      else {
        seen++;
        const wrongSelf = !near(pos(st[f].pos), 100, 0.03), wrongOthers = st.some((x, k) => k !== f && !near(pos(x.pos), 0, 0.03));
        if (wrongSelf || wrongOthers) { bad++; fail(`dial ${f + 1} focused: it paints ${st[f].pos}, others ${st.filter((x, k) => k !== f).map((x) => x.pos)} (expected 100% and 0%)`); }
      }
      await page.keyboard.press('Tab');
    }
    if (!bad && seen === 3) ok('Tab reaches the three dials in turn; the focused one takes the warm picture (100%) and the others stay idle (0%)');
  }

  // a dial is still a select: choose a value, step it with the arrow keys
  {
    const sel = page.locator('.lp-digit').first();
    await sel.selectOption('3');
    await sel.focus();
    await page.keyboard.press('ArrowDown');
    const v = await sel.inputValue();
    if (v === '4') ok('a chosen digit sticks (3) and the arrow key steps it (4)'); else fail(`after choosing 3 and pressing ArrowDown the dial reads ${v}, expected 4`);
  }

  // a real round, solved by the game's own hints: each digit keeps a [lo, hi] range and the guess is its middle
  {
    const lo = [0, 0, 0], hi = [9, 9, 9];
    let cracked = false, guesses = 0;
    for (let g = 0; g < 10 && !cracked; g++) {
      const guess = lo.map((l, i) => Math.floor((l + hi[i]) / 2));
      for (let i = 0; i < 3; i++) await page.locator('.lp-digit').nth(i).selectOption(String(guess[i]));
      await page.locator('.lp-try').click();
      guesses++;
      const last = await page.evaluate(() => { const li = document.querySelector('.lp-history li:last-child'); return li ? li.textContent : ''; });
      const hints = [...last.matchAll(/(first|second|third) (higher|lower|right)/g)].map((m) => m[2]);
      if (hints.length === 3 && hints.every((x) => x === 'right')) { cracked = true; break; }
      if (hints.length === 3) hints.forEach((hnt, i) => { if (hnt === 'higher') lo[i] = guess[i] + 1; else if (hnt === 'lower') hi[i] = guess[i] - 1; else { lo[i] = guess[i]; hi[i] = guess[i]; } });
      else { fail(`the history line "${last}" has no three hints`); break; }
    }
    await page.waitForTimeout(500);
    const end = await page.evaluate(() => ({ status: document.querySelector('.lp-status').textContent, dialog: !!document.querySelector('[role=dialog]') && /Cracked/.test(document.querySelector('[role=dialog]').textContent), marker: getComputedStyle(document.querySelector('.lp-history li'), '::marker').color }));
    if (cracked && /Cracked in/.test(end.status)) ok(`the game's own hints opened the code in ${guesses} guesses ("${end.status}")`); else fail(`the round did not end cracked: ${cracked}, status "${end.status}"`);
    if (end.marker === 'rgb(217, 178, 90)') ok('the history numbers are gold'); else fail(`the history marker color is ${end.marker}`);
    const after = await readDials(page);
    if (after.every((c) => isPicture(c))) ok('the dials still paint the picture after the round'); else fail('a dial lost its picture after the round');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'lockpick-skin.png') }); }
  }
  if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
  await page.context().close();

  // the same size with the skin blocked, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    const c = (await readDials(blk))[0];
    if (near(box.w, c.w, 0.6) && near(box.h, c.h, 0.6)) ok(`a dial is ${box.w} by ${box.h} with or without the skin`); else fail(`a dial is ${box.w} by ${box.h} with the skin and ${c.w} by ${c.h} without`);
    await blk.context().close();
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  {
    const d = await open(1280, { route: 'dice' });
    const loaded = Object.keys(d.hits).filter((u) => /lockpickskin|assets\/lockpick\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Lockpick stylesheet nor its picture');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\nlockpick-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
