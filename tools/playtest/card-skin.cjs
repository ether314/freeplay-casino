// Every card game's cards wear Blackjack's faces and back (js/card-skin.js, js/card-art.js, css/cardskin.css; art lane, 2026-12-14).
//
//   node tools/playtest/card-skin.cjs
//
// For each game below it deals a hand and checks every skinned card on the screen:
//   - it has a picture (a blob: background) that decodes, is not blank, and is that card's own face: the same 16 by 22 thumbnail as a
//     fresh drawing of the rank and suit read from the card's text (so a king on a seven fails);
//   - the text is still in the page, invisible (the screen-reader and playtest contract);
//   - the card is the size it was without the skin (the skin changes a background, never a layout);
//   - a dealer's card that is face down wears the rendered back.
// And that a page with no cards never loads the drawing code or the stylesheet. Exit 1 on any failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
// game, the family it is checked for, and a step before Deal when Deal starts disabled
const GAMES = [
  ['hilo', 'hl'], ['baccarat', 'bac'], ['dragontiger', 'dt'], ['threecard', 'tcp'], ['fivecard', 'hl'], ['twin', 'hl'], ['reddog', 'hl'], ['aces5', 'hl'],
  ['letitride', 'whole'], ['pickrank', 'whole'],
];
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };

// runs in the page: for each skinned card, the thumbnail of its picture next to the thumbnail of a fresh drawing of its face
async function inspect() {
  const art = await import('/js/card-art.js');
  // a 16 by 22 thumbnail made of block averages: the picture on the card is half the size of a fresh drawing on a small card, and sampling two
  // sizes straight down to 16 by 22 aliases differently, so both are brought to 128 by 176 first and then averaged in 8 px blocks
  const thumb = (src, w, h) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 176;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h, 0, 0, 128, 176);
    const d = g.getImageData(0, 0, 128, 176).data; const out = new Float32Array(16 * 22 * 3);
    for (let by = 0; by < 22; by++) for (let bx = 0; bx < 16; bx++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = ((by * 8 + y) * 128 + bx * 8 + x) * 4; for (let k = 0; k < 3; k++) out[(by * 16 + bx) * 3 + k] += d[i + k] / 64; }
    return out;
  };
  const out = [];
  for (const el of document.querySelectorAll('.cs-on, .cs-back')) {
    const back = el.classList.contains('cs-back');
    const bg = getComputedStyle(el).backgroundImage;
    const m = bg.match(/url\("?(blob:[^")]+)"?\)/);
    const r = { back, key: el.dataset.cs, cls: String(el.className).slice(0, 40), blob: !!m, ok: false, why: '' };
    const rect = el.getBoundingClientRect();
    r.w = Math.round(rect.width * 10) / 10; r.h = Math.round(rect.height * 10) / 10;
    r.kids = [...el.children].every((k) => getComputedStyle(k).opacity === '0');
    r.fontSize = getComputedStyle(el).fontSize;
    r.text = (el.textContent || '').trim().length;
    // the same card without the skin
    el.classList.remove(back ? 'cs-back' : 'cs-on');
    const bare = el.getBoundingClientRect();
    el.classList.add(back ? 'cs-back' : 'cs-on');
    r.same = Math.abs(bare.width - rect.width) < 0.6 && Math.abs(bare.height - rect.height) < 0.6;
    if (m) {
      const img = new Image(); img.src = m[1];
      try { await img.decode(); } catch (e) { r.why = 'does not decode'; out.push(r); continue; }
      r.px = img.naturalWidth + 'x' + img.naturalHeight;
      const a = thumb(img, img.naturalWidth, img.naturalHeight);
      const want = back ? art.cardBackCanvas() : art.cardFaceCanvas(el.dataset.cs.slice(0, -1), el.dataset.cs.slice(-1));
      const b = thumb(want, want.width, want.height);
      let worst = 0, sum = 0, dark = 0;
      for (let i = 0; i < a.length; i += 3) { let cell = 0; for (let k = 0; k < 3; k++) { const d = Math.abs(a[i + k] - b[i + k]); cell = Math.max(cell, d); sum += d; } worst = Math.max(worst, cell); if (a[i] + a[i + 1] + a[i + 2] < 540) dark++; }
      r.worst = Math.round(worst); r.mean = Math.round(sum / a.length * 10) / 10; r.inked = dark;
      // not blank: the sparsest face, the 2 of diamonds, has 8 inked blocks in this thumbnail (measured over all 52), so 4 is the floor
      r.ok = worst < 30 && dark >= 4;
    } else r.why = 'no blob background: ' + bg.slice(0, 60);
    out.push(r);
  }
  return out;
}

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const [id, family] of GAMES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fail(`${id}: page error ${String(e).slice(0, 160)}`));
    await page.goto(`http://127.0.0.1:${port}/#/${id}`, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    const deal = page.locator('main button', { hasText: /^Deal$/ }).first();
    if (await deal.isDisabled()) { const pick = page.locator('main button.pr-rank').first(); if (await pick.count()) await pick.click(); }
    await deal.click({ timeout: 8000 });
    try { await page.waitForFunction(() => document.querySelectorAll('.cs-on').length > 0, null, { timeout: 8000 }); } catch (e) { fail(`${id}: no card was skinned within 8 s`); await ctx.close(); continue; }
    await page.waitForTimeout(1500);
    const cards = await page.evaluate(inspect);
    const faces = cards.filter((c) => !c.back);
    if (!faces.length) fail(`${id}: no skinned face`);
    for (const c of cards) {
      const tag = `${id} ${c.back ? 'back' : c.key}`;
      if (!c.blob) fail(`${tag}: ${c.why}`);
      else if (c.why) fail(`${tag}: ${c.why}`);
      else if (!c.ok) fail(`${tag}: the picture is not that card (worst thumbnail difference ${c.worst}, ${c.inked} inked cells)`);
      if (!c.same) fail(`${tag}: the card changed size with the skin (${c.w} by ${c.h})`);
      if (!c.kids) fail(`${tag}: its text is still showing`);
      if (c.fontSize !== '0px') fail(`${tag}: font size ${c.fontSize}, not collapsed`);
    }
    if (family === 'tcp' && !cards.some((c) => c.back)) fail(`${id}: the dealer's face-down cards wear no back`);
    console.log(`${id.padEnd(12)} ${faces.length} face(s)${cards.some((c) => c.back) ? ', ' + cards.filter((c) => c.back).length + ' back(s)' : ''}; worst thumbnail difference ${Math.max(...cards.map((c) => c.worst || 0))}; ${cards[0] ? cards[0].px : ''}`);
    await ctx.close();
  }
  // the check can fail: a card told it is another card is reported
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/#/hilo`, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    await page.locator('main button', { hasText: /^Deal$/ }).first().click();
    await page.waitForFunction(() => document.querySelectorAll('.cs-on').length > 0, null, { timeout: 8000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => { const el = document.querySelector('.cs-on'); el.dataset.cs = el.dataset.cs.startsWith('K') ? '2' + el.dataset.cs.slice(-1) : 'K' + el.dataset.cs.slice(-1); });
    const wrong = await page.evaluate(inspect);
    if (wrong.some((c) => !c.ok)) console.log('control      a wrong face is reported: ok');
    else fail('control: a card showing the wrong face was not reported');
    await ctx.close();
  }
  // Blackjack's flat felt (no WebGL): the cards in its page take the faces and the back too
  {
    const flat = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis', '--disable-gpu'] });
    const ctx = await flat.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/#/blackjack`, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const is3d = await page.evaluate(() => !!document.querySelector('.felt.is3d'));
    if (is3d) console.log('blackjack    WebGL was still available; the flat felt is not checked');
    else {
      await page.locator('main button', { hasText: /^Deal$/ }).first().click();
      try { await page.waitForFunction(() => document.querySelectorAll('.card .face.cs-on').length > 0, null, { timeout: 8000 }); } catch (e) { fail('blackjack (flat): no face was skinned'); }
      await page.waitForTimeout(1500);
      const cards = await page.evaluate(inspect);
      const before = failures.length;
      for (const c of cards) { const tag = `blackjack (flat) ${c.back ? 'back' : c.key}`; if (!c.ok) fail(`${tag}: the picture is not that card (worst thumbnail difference ${c.worst}, ${c.inked} inked cells, ${c.px})`); if (!c.same) fail(`${tag}: the card changed size with the skin`); }
      console.log(`blackjack    flat felt: ${cards.filter((c) => !c.back).length} face(s), ${cards.filter((c) => c.back).length} back(s)${failures.length === before ? ', all right' : ''}`);
    }
    await flat.close();
  }
  // a page with no cards never loads the drawing code or the stylesheet
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const asked = [];
    page.on('request', (r) => { if (/card-art\.js|cardskin\.css/.test(r.url())) asked.push(r.url()); });
    await page.goto(`http://127.0.0.1:${port}/#/dice`, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    if (asked.length) fail('dice (no cards) loaded ' + asked.join(', '));
    else console.log('dice         no cards: card-art.js and cardskin.css not requested');
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failures.length ? `\nCARD SKIN: ${failures.length} failure(s)` : '\nCARD SKIN: ok');
  process.exit(failures.length ? 1 : 0);
});
