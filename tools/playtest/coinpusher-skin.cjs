// The rendered Coin Pusher coin: a top-down gold coin with a milled rim and a raised star, turned to each coin's angle (js/ball-sprite.js spriteCanvas(), assets/coinpusher/coin.webp,
// made by `tools/assets/cointower-coin.py --elev 90 --square 1 --name coin-top` and tools/assets/pusher-coin-finish.py; art lane, 2026-12-15, queue item 31).
//
//   node tools/playtest/coinpusher-skin.cjs                run it; exit 1 on any failure; about 20 seconds
//   CONTROL=1 node tools/playtest/coinpusher-skin.cjs      blocks the picture, so the game paints its own gradient coins; the check must FAIL
//
// It proves, on the real page, by watching the canvas as the game draws (a hook on drawImage reads back the pixels it just painted):
//   - EVERY COIN IS THE PICTURE: dropped coins are each drawn from the sprite at the game's own size (30 px, COIN_R 15), 1 to 1 with the screen's pixels.
//   - IT LOOKS LIKE A GOLD COIN: inside the coin the pixels are gold (red over green over blue), the face is lighter toward its milled rim than at its middle (the game's own
//     gradient coin is the other way round, bright in the middle and dark at the edge), and the face is not flat.
//   - THE GAME STILL PLAYS: coins are dropped and the page has no error; the picture answers 200 and weighs under 6 KB; Dice loads nothing; no sideways scroll at 320 px.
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







const HOOK = () => {
  window.__coins = [];
  const orig = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    const out = orig.call(this, img, ...a);
    try {
      if (img && img.spriteUrl && /coinpusher\/coin/.test(img.spriteUrl) && a.length === 4 && window.__coins.length < 300) {
        const t = this.getTransform();
        const scale = Math.hypot(t.a, t.b);
        const cx = t.e, cy = t.f; // the coin's centre in device pixels (the game translates to it)
        const R = Math.round(a[2] / 2 * scale);
        const d = this.getImageData(Math.round(cx - R), Math.round(cy - R), R * 2, R * 2).data;
        let gold = 0, n = 0, rim = 0, nrim = 0, field = 0, nfield = 0, sum = 0, sum2 = 0;  // `rim` is the outer ring (0.74 to 0.96 of the radius), `field` the middle (0 to 0.3)
        for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
          const dx = x + 0.5 - R, dy = y + 0.5 - R, rr = Math.hypot(dx, dy) / R, i = (y * R * 2 + x) * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.299 * r + 0.587 * g + 0.114 * b;
          if (rr < 0.8) { n++; if (r > g + 10 && g > b + 25 && r > 120) gold++; sum += L; sum2 += L * L; }
          if (rr > 0.74 && rr < 0.96) { rim += L; nrim++; }
          if (rr < 0.3) { field += L; nfield++; }
        }
        const mean = sum / n;
        window.__coins.push({ size: a[2], px: img.width, goldShare: gold / n, rimGap: rim / nrim - field / nfield, sd: Math.sqrt(Math.max(0, sum2 / n - mean * mean)), alpha: this.globalAlpha });
      }
    } catch (e) { window.__coinErr = String(e); }
    return out;
  };
};

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, dpr) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: dpr || 1 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (CONTROL) await page.route(/assets\/coinpusher\//, (r) => r.abort());
    await page.addInitScript(HOOK);
    await page.goto(`http://localhost:${port}/#/${route}`);
    if (route === 'dice') { await page.waitForTimeout(800); return page; }
    await page.waitForSelector('canvas.gs-canvas');
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => (b.textContent || '').trim() === 'Drop a coin'), null, { timeout: 30000 });
    return page;
  }
  {
    const page = await open('coinpusher', 390, 2);
    for (let i = 0; i < 6; i++) {
      await page.evaluate((k) => {
        const c = document.querySelector('canvas.gs-canvas'), r = c.getBoundingClientRect();
        c.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + r.width * (0.2 + 0.12 * k), clientY: r.top + r.height * 0.3, bubbles: true }));
      }, i);
      const b = page.getByRole('button', { name: 'Drop a coin', exact: true }).first();
      if (await b.isEnabled()) await b.click();
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(900);
    const coins = await page.evaluate(() => window.__coins);
    if (coins.length < 20) fail(`the coin picture was drawn only ${coins.length} times`); else ok(`the coin picture was drawn ${coins.length} times over six drops`);
    if (coins.length) {
      if (coins.every((c) => Math.abs(c.size - 30) < 0.01)) ok('every coin is drawn 30 px across, as the game sizes it'); else fail(`sizes: ${[...new Set(coins.map((c) => c.size))].join(', ')}`);
      if (coins.every((c) => c.px === 60)) ok('the copy is 60 device pixels across at 2x, drawn 1 to 1'); else fail(`copy sizes: ${[...new Set(coins.map((c) => c.px))].join(', ')}`);
      const gold = coins.filter((c) => c.goldShare >= 0.85).length / coins.length;
      if (gold >= 0.9) ok(`${Math.round(gold * 100)}% of the coins are gold inside`); else fail(`only ${Math.round(gold * 100)}% gold inside`);
      const rim = coins.filter((c) => c.rimGap > 6).length / coins.length;
      if (rim >= 0.9) ok(`the face is lighter toward its rim than at its middle on ${Math.round(rim * 100)}% of coins`); else fail(`the rim is lighter than the middle on only ${Math.round(rim * 100)}% of coins`);
      const sd = coins.filter((c) => c.sd > 6).length / coins.length;
      if (sd >= 0.9) ok(`the faces are not flat (the star and the shading) on ${Math.round(sd * 100)}% of coins`); else fail(`faces flat on ${Math.round((1 - sd) * 100)}% of coins`);
    }
    if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
    const key = Object.keys(page.hits).find((k) => k.endsWith('assets/coinpusher/coin.webp'));
    const size = fs.existsSync(path.join(ROOT, 'assets/coinpusher/coin.webp')) ? fs.statSync(path.join(ROOT, 'assets/coinpusher/coin.webp')).size : 99999;
    if (CONTROL) { if (!key || page.hits[key] !== 200) ok('(control) the picture was blocked'); else fail('the picture loaded in the control'); }
    else if (key && page.hits[key] === 200 && size < 6144) ok(`coin.webp answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`coin.webp: ${key && page.hits[key]}, ${size} bytes`);
    await page.context().close();
  }
  {
    const n = await open('coinpusher', 320, 1);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
    const d = await open('dice', 1280, 1);
    const loaded = Object.keys(d.hits).filter((u) => /assets\/coinpusher\//.test(u));
    if (loaded.length) fail(`dice loaded ${loaded.join(', ')}`); else ok('dice does not load the coin picture');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the picture blocked (the control run: expected)' : ''}` : '\ncoinpusher-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
