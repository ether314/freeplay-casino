// The rendered Dial Spread dials and keys (css/dialspreadskin.css, assets/dialspread/*.webp, made by tools/assets/dialspread-pieces.py and dialspread-pieces-finish.py;
// art lane, 2026-12-15, queue item 16).
//
//   node tools/playtest/dialspread-skin.cjs              run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/dialspread-skin.cjs    blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/dialspread-skin.cjs    also writes a screenshot of the board before, while and after a spin into DIR
//
// It proves, on the real pages (Dial Spread and Dial Spread Boost), over real spins:
//   - THE PICTURES ARE THE PIECES: before a spin the three dials paint the empty window (dials.webp at 0%) and the ten keys the ebony cap (keys.webp at 0%); while a dial
//     rolls it paints the violet blur (50%); a settled dial paints the ivory face (100%); after a spin the keys between the lowest and highest dial are amber (50%) and the
//     digits that came up are lit gold (100%); none keeps the game's own gradient.
//   - THE TEXT STILL READS: the digit on a settled dial and the number on each key keep their text and their color, and each color reads on the average color of the
//     picture under it at 4.5 to 1 or better (measured from the sheet's own pixels).
//   - NOTHING MOVES: a dial and a key are the same size with the skin as without, and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the sheets answer 200 and weigh under 12 KB together; Dice loads neither file.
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

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, block) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (block || CONTROL) await page.route(/dialspreadskin\.css|assets\/dialspread\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForSelector(route === 'dice' ? 'body' : '.ds-dial');
    await page.waitForTimeout(400);
    return page;
  }
  const pos = (v) => parseFloat(String(v).split(' ')[0]);
  const readDials = (page) => page.evaluate(() => [...document.querySelectorAll('.ds-dial')].map((el) => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return { cls: el.className, img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, color: cs.color, text: el.textContent, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }));
  const readKeys = (page) => page.evaluate(() => [...document.querySelectorAll('.ds-cell')].map((el) => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return { cls: el.className, img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, color: cs.color, text: el.textContent, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }));
  // the contrast of a text color on the middle of one picture of a sheet, from the sheet's own pixels
  const onPicture = (page, sheet, count, index, color) => page.evaluate(async ([sheet, count, index, color]) => {
    const img = new Image();
    img.src = sheet;
    await img.decode();
    const w = img.naturalWidth / count, c = document.createElement('canvas');
    c.width = w; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, -index * w, 0);
    const x0 = Math.floor(w * 0.3), y0 = Math.floor(c.height * 0.3), cw = Math.floor(w * 0.4), ch = Math.floor(c.height * 0.4);
    const d = g.getImageData(x0, y0, cw, ch).data;
    let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (R, G, B) => 0.2126 * lin(R) + 0.7152 * lin(G) + 0.0722 * lin(B);
    const bg = L(r / n, gg / n, b / n);
    const m = color.match(/\d+/g).map(Number);
    const fg = L(m[0], m[1], m[2]);
    return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
  }, [sheet, count, index, color]);

  for (const route of ['dialspread', 'dialspreadboost']) {
    const page = await open(route, 390, false);
    const tag = route;
    // before a spin
    let dials = await readDials(page);
    let keys = await readKeys(page);
    const bad0 = [...dials.filter((d) => !/dials\.webp/.test(d.img) || /gradient/.test(d.img) || !near(pos(d.posx), 0, 0.5) || !/^300%/.test(d.size)),
      ...keys.filter((k) => !/keys\.webp/.test(k.img) || /gradient/.test(k.img) || !near(pos(k.posx), 0, 0.5) || !/^300%/.test(k.size))];
    if (bad0.length) fail(`${tag}: ${bad0.length} of 3 dials and 10 keys do not paint the resting pictures (e.g. ${bad0[0].img.slice(0, 50)} at ${bad0[0].posx}, size ${bad0[0].size})`);
    else ok(`${tag}: before a spin the 3 dials paint the empty window and the 10 keys the ebony cap`);
    const dialBox = { w: dials[0].w, h: dials[0].h }, keyBox = { w: keys[0].w, h: keys[0].h };

    // a real spin: catch a dial rolling, then read the settled board
    await page.getByRole('button', { name: 'Spin', exact: true }).click();
    let rolling = null;
    try { await page.waitForSelector('.ds-dial.rolling', { timeout: 3000 }); rolling = (await readDials(page)).find((d) => /rolling/.test(d.cls)); } catch { /* reduced motion or too quick: reported below */ }
    if (!rolling) fail(`${tag}: no dial was seen rolling`);
    else if (!/dials\.webp/.test(rolling.img) || !near(pos(rolling.posx), 50, 0.5)) fail(`${tag}: a rolling dial paints ${rolling.img.slice(0, 50)} at ${rolling.posx} (expected dials.webp at 50%)`);
    else ok(`${tag}: a rolling dial paints the violet blur (dials.webp at 50%)`);
    if (SHOTS) await page.locator('.ds-board').screenshot({ path: path.join(SHOTS, `dialspread-${route}-roll.png`) });
    await page.waitForSelector('.ds-board.done', { timeout: 30000 });
    await page.waitForTimeout(300);
    dials = await readDials(page);
    keys = await readKeys(page);
    const badD = dials.filter((d) => !/dials\.webp/.test(d.img) || /gradient/.test(d.img) || !near(pos(d.posx), 100, 0.5) || !/^\d$/.test(d.text.trim()));
    if (badD.length) fail(`${tag}: ${badD.length} settled dials do not paint the ivory face with a digit (e.g. ${badD[0].img.slice(0, 50)} at ${badD[0].posx}, text "${badD[0].text}")`);
    else ok(`${tag}: the 3 settled dials paint the ivory face and show "${dials.map((d) => d.text.trim()).join(' ')}"`);
    const want = (k) => (/\blit\b/.test(k.cls) ? 100 : /\bspan\b/.test(k.cls) ? 50 : 0);
    const badK = keys.filter((k) => !/keys\.webp/.test(k.img) || /gradient/.test(k.img) || !near(pos(k.posx), want(k), 0.5));
    const lit = keys.filter((k) => /\blit\b/.test(k.cls)).length, span = keys.filter((k) => /\bspan\b/.test(k.cls) && !/\blit\b/.test(k.cls)).length;
    if (badK.length) fail(`${tag}: ${badK.length} keys paint the wrong picture (e.g. "${badK[0].cls}" at ${badK[0].posx})`);
    else if (!lit) fail(`${tag}: no key is lit after a spin`);
    else ok(`${tag}: after a spin ${lit} lit and ${span} span keys each paint their own picture`);

    // the text reads on the pictures
    const checks = [['dial digit on ivory', '/assets/dialspread/dials.webp', 3, 2, dials[0].color], ['key on ebony', '/assets/dialspread/keys.webp', 3, 0, keys.find((k) => !/span|lit/.test(k.cls))?.color || 'rgb(227, 219, 248)']];
    const spanKey = keys.find((k) => /\bspan\b/.test(k.cls) && !/\blit\b/.test(k.cls)), litKey = keys.find((k) => /\blit\b/.test(k.cls));
    if (spanKey) checks.push(['key on amber', '/assets/dialspread/keys.webp', 3, 1, spanKey.color]);
    if (litKey) checks.push(['key on gold', '/assets/dialspread/keys.webp', 3, 2, litKey.color]);
    for (const [what, sheet, count, index, color] of checks) {
      const ratio = await onPicture(page, sheet, count, index, color).catch(() => 0); // a blocked sheet cannot be decoded: that is a failure, not a crash
      if (!(ratio >= 4.5)) fail(`${tag}: ${what}: text ${color} reads ${ratio.toFixed ? ratio.toFixed(2) : ratio}:1 on its picture, under 4.5`);
      else ok(`${tag}: ${what} reads ${ratio.toFixed(1)}:1`);
    }

    // the sheets
    let total = 0;
    for (const f of ['dials', 'keys']) {
      const st = page.hits[`/assets/dialspread/${f}.webp`];
      total += fs.statSync(path.join(ROOT, 'assets', 'dialspread', f + '.webp')).size;
      if (st !== 200) fail(`${tag}: assets/dialspread/${f}.webp answered ${st}`);
    }
    if (total > 12000) fail(`${tag}: the sheets weigh ${total} bytes, over 12000`); else ok(`${tag}: both sheets answered 200 (${total} bytes)`);
    if (page.errs.length) fail(`${tag}: page error ${page.errs[0]}`);
    if (SHOTS) await page.locator('.ds-board').screenshot({ path: path.join(SHOTS, `dialspread-${route}-done.png`) });
    await page.context().close();

    // the same boxes with the skin blocked, and no sideways scroll at 320
    const blocked = await open(route, 390, true);
    const bd = (await readDials(blocked))[0], bk = (await readKeys(blocked))[0];
    if (near(dialBox.w, bd.w, 0.6) && near(dialBox.h, bd.h, 0.6) && near(keyBox.w, bk.w, 0.6) && near(keyBox.h, bk.h, 0.6)) ok(`${tag}: a dial is ${dialBox.w} by ${dialBox.h} and a key ${keyBox.w} by ${keyBox.h} with or without the skin`);
    else fail(`${tag}: a dial is ${dialBox.w} by ${dialBox.h} and a key ${keyBox.w} by ${keyBox.h} with the skin, ${bd.w} by ${bd.h} and ${bk.w} by ${bk.h} without`);
    await blocked.context().close();
    const narrow = await open(route, 320, false);
    const sw = await narrow.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${tag}: ${sw}px of sideways scroll at 320 px`); else ok(`${tag}: no sideways scroll at 320 px`);
    await narrow.context().close();
  }

  {
    const d = await open('dice', 1280, false);
    const loaded = Object.keys(d.hits).filter((u) => /dialspreadskin|assets\/dialspread\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Dial Spread stylesheet nor its pictures');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ndialspread-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
