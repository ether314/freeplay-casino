// The rendered in-game coins (css/coinskin.css, assets/coins/face-gold.webp and face-steel.webp; art lane, 2026-12-15): every coin game that draws a
// .coin3d gets the Blender-rendered gold face (engraved H) and teal-steel face (engraved T) in place of the drawn SVG faces.
//
//   node tools/playtest/coin-skin.cjs
//
// It proves, on the real pages:
//   - EVERY COIN GAME: the eleven games that draw .coin3d and their Boosts (22 routes) are opened; each coin's front face paints face-gold.webp and its back
//     face face-steel.webp (both came back 200), keeps its box (same size as its coin, more than 40 px), shows no text colour or size of its own, and still
//     holds its "H" or "T" in the page for screen readers.
//   - A REAL FLIP: Coin Flip is played (call Heads, a stake, Flip); the coin turns (its transform changes), the result line names the side that landed,
//     and both faces keep their pictures after the turn.
//   - SIZES: Quad Heads' 72 px coins and Triple Heads' 96 px coins keep those sizes under the skin; at 320 px wide the coin row has no sideways scroll.
//   - THE EDGE (js/coin-skin.js): every coin holds an aria-hidden ring of 24 strips and a --cd that equals its width, also in the short landscape view where the
//     games' own rules resize the coin; a coin turned edge-on (rotateX 90deg, no transition) still shows a band as thick as the coin (8% of its width), which two
//     flat discs never do; turned face-on the strips are hidden behind the face.
//   - NEGATIVE: Plinko draws no coin, so it never loads the coin sheet, the edge script or the face pictures.
// Exit 1 on any failure. About a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

const GAMES = ['coinflip', 'coinmatch3', 'doubleheads', 'exactlytwo', 'headshigh', 'headsred', 'majoritycoins', 'mixedcoins', 'quadheads', 'tailseven', 'tripleheads'];
const ROUTES = GAMES.concat(GAMES.filter((g) => g !== 'coinflip').map((g) => g + 'boost'));

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, opts = {}) {
    const page = await browser.newPage({ viewport: { width: opts.w || 1000, height: opts.h || 900 } });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForTimeout(1500);
    return page;
  }
  const faces = (page) => page.evaluate(() => [...document.querySelectorAll('.coin3d')].map((coin) => {
    const cr = coin.getBoundingClientRect();
    const face = (el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { img: cs.backgroundImage, color: cs.color, fs: cs.fontSize, text: (el.textContent || '').trim(), w: Math.round(r.width), h: Math.round(r.height), border: cs.borderTopWidth };
    };
    const f = coin.querySelector('.coin-face:not(.back)');
    const b = coin.querySelector('.coin-face.back');
    const ring = coin.querySelector('.cs-ring');
    return { cw: Math.round(cr.width), front: f && face(f), back: b && face(b), transform: coin.style.transform || getComputedStyle(coin).transform,
      strips: coin.querySelectorAll('.cs-ring i').length, hidden: !!ring && ring.getAttribute('aria-hidden') === 'true', cd: coin.style.getPropertyValue('--cd'), ow: coin.offsetWidth };
  }));

  // ---- every coin game ----
  for (const route of ROUTES) {
    const page = await open(route);
    const coins = await faces(page);
    if (!coins.length) { fail(`${route}: no .coin3d on the page`); await page.close(); continue; }
    const bad = [];
    coins.forEach((c, i) => {
      for (const [side, want, letter] of [['front', 'face-gold.webp', 'H'], ['back', 'face-steel.webp', 'T']]) {
        const f = c[side];
        if (!f) { bad.push(`coin ${i} has no ${side} face`); continue; }
        if (!f.img.includes(want)) bad.push(`coin ${i} ${side} paints ${f.img.slice(0, 60)}, not ${want}`);
        if (f.w < 40 || Math.abs(f.w - c.cw) > 2 || Math.abs(f.h - c.cw) > 2) bad.push(`coin ${i} ${side} face is ${f.w}x${f.h} in a ${c.cw}px coin`);
        if (f.fs !== '0px' || f.color !== 'rgba(0, 0, 0, 0)') bad.push(`coin ${i} ${side} still shows its letter (${f.fs}, ${f.color})`);
        if (f.text !== letter) bad.push(`coin ${i} ${side} lost its "${letter}" for screen readers (${JSON.stringify(f.text)})`);
        if (f.border !== '0px') bad.push(`coin ${i} ${side} keeps a ${f.border} border`);
      }
    });
    coins.forEach((c, i) => {
      if (c.strips !== 24) bad.push(`coin ${i} has ${c.strips} edge strips, not 24`);
      if (!c.hidden) bad.push(`coin ${i}'s edge ring is not aria-hidden`);
      if (Math.abs(parseFloat(c.cd) - c.ow) > 1) bad.push(`coin ${i} --cd is ${c.cd} for a coin ${c.ow}px wide`);
    });
    for (const u of ['/css/coinskin.css', '/js/coin-skin.js', '/assets/coins/face-gold.webp', '/assets/coins/face-steel.webp']) if (page.hits[u] !== 200) bad.push(`${u} came back ${page.hits[u]}`);
    if (page.errs.length) bad.push('page errors: ' + page.errs.join(' | '));
    if (bad.length) fail(`${route}: ${bad.slice(0, 4).join('; ')}`); else ok(`${route}: ${coins.length} coin${coins.length > 1 ? 's' : ''}, gold front and steel back, the letters kept for screen readers`);
    await page.close();
  }

  // ---- sizes ----
  {
    const q = await open('quadheads');
    const sizes = (await faces(q)).map((c) => c.cw);
    if (sizes.length === 4 && sizes.every((w) => w === 72)) ok('quadheads: four coins of 72 px under the skin'); else fail('quadheads: coin sizes ' + sizes.join(','));
    await q.close();
    const t = await open('tripleheads');
    const s3 = (await faces(t)).map((c) => c.cw);
    if (s3.length === 3 && s3.every((w) => w === 96)) ok('tripleheads: three coins of 96 px under the skin'); else fail('tripleheads: coin sizes ' + s3.join(','));
    await t.close();
    const n = await open('quadheads', { w: 320, h: 700 });
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw <= 0) ok('quadheads at 320 px: no sideways scroll'); else fail('quadheads at 320 px scrolls sideways by ' + sw + ' px');
    await n.close();
  }

  // ---- the edge ----
  {
    const page = await open('coinflip');
    const edge = await page.evaluate(async () => {
      const coin = document.querySelector('.coin3d');
      coin.style.transition = 'none';
      const union = () => {
        const rs = [...coin.querySelectorAll('.cs-ring i')].map((e) => e.getBoundingClientRect());
        return { top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)), cw: coin.offsetWidth };
      };
      const faceH = () => Math.max(...[...coin.querySelectorAll('.coin-face')].map((f) => f.getBoundingClientRect().height));
      coin.style.transform = 'rotateX(90deg)';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const on = union(); const onFace = faceH();
      coin.style.transform = 'rotateX(0deg)';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { band: on.bottom - on.top, cw: on.cw, faceEdgeOn: onFace };
    });
    const want = edge.cw * 0.08;
    if (edge.band >= want * 0.8 && edge.faceEdgeOn < edge.cw * 0.05) ok(`coinflip edge-on: a band ${edge.band.toFixed(1)} px thick (8% of ${edge.cw} px is ${want.toFixed(1)}), the faces ${edge.faceEdgeOn.toFixed(1)} px`);
    else fail(`coinflip edge-on: band ${edge.band.toFixed(1)} px, wanted about ${want.toFixed(1)}; faces ${edge.faceEdgeOn.toFixed(1)} px`);
    await page.close();
    const land = await open('coinflip', { w: 844, h: 390 });
    const lc = (await faces(land))[0];
    if (lc && Math.abs(parseFloat(lc.cd) - lc.ow) <= 1) ok(`coinflip in landscape: the coin is ${lc.ow} px and --cd is ${lc.cd}`); else fail(`coinflip in landscape: --cd ${lc && lc.cd} for a coin ${lc && lc.ow} px wide`);
    await land.close();
  }

  // ---- a real flip ----
  {
    const page = await open('coinflip');
    const before = (await faces(page))[0];
    await page.locator('.chip.c500').first().click();
    await page.locator('button:has-text("Heads")').first().click();
    await page.locator('.btn-primary').first().click();
    await page.waitForTimeout(2800);
    const after = (await faces(page))[0];
    const msg = (await page.locator('.dice-message').first().textContent()) || '';
    if (after.transform === before.transform) fail('coinflip: the coin did not turn (transform ' + after.transform + ')');
    else ok('coinflip: the coin turned');
    if (!/\b(heads|tails)\b/i.test(msg)) fail('coinflip: the result line does not name the side (' + JSON.stringify(msg) + ')');
    else ok('coinflip: result line "' + msg.trim() + '"');
    if (after.front.img.includes('face-gold.webp') && after.back.img.includes('face-steel.webp')) ok('coinflip: both faces keep their pictures after the turn'); else fail('coinflip: faces lost their pictures after the turn');
    if (page.errs.length) fail('coinflip: page errors ' + page.errs.join(' | '));
    await page.close();
  }

  // ---- negative ----
  {
    const page = await open('plinko');
    const hit = Object.keys(page.hits).filter((u) => /coinskin|coin-skin|assets\/coins\/face-/.test(u));
    if (hit.length) fail('plinko draws no coin but loaded ' + hit.join(', ')); else ok('plinko: the coin sheet, edge script and faces are never loaded');
    await page.close();
  }

  await browser.close();
  server.close();
  if (failures.length) { console.log(`\ncoin-skin: FAILED (${failures.length})`); process.exit(1); }
  console.log('\ncoin-skin: ok');
});
