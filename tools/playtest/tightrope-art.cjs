// Tightrope stage art check (casino-tightrope-stage-rendered-backdrop-and-walker-art, games lane, 2026-12-25), about a minute. On Tightrope and
// Tightrope Boost at 390 px by 844 the stage switches to its rendered circus backdrop (.trp-stage.trp-art), the two pictures of the walker
// (walk and fall) load at their shipped sizes, the stage keeps its 128 px height, the walk picture shows while the walker stands and the
// fall picture shows (mirrored to the right) when it falls, and a few real deals raise no page error.
// Usage: node tools/playtest/tightrope-art.cjs      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const check = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok: ' + m); };
const BACKDROP = { file: 'assets/tightrope/backdrop-744.webp', w: 744, h: 256 };
const WALK = { file: 'assets/tightrope/walker-144.webp', w: 144, h: 144 };
const FALL = { file: 'assets/tightrope/walker-fall-144.webp', w: 144, h: 144 };
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  let ok = false;
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    for (const route of ['tightrope', 'tightropeboost']) {
      // reset the wallet from a bare same-origin page, as tightrope.cjs does
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('.trp-board');
      const stageArt = await page.waitForFunction(() => document.querySelector('.trp-stage.trp-art'), null, { timeout: 5000 }).then(() => true, () => false);
      check(stageArt, route + ': the stage carries the rendered backdrop (.trp-stage.trp-art) once its picture has loaded');
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.trp-stage')).backgroundImage);
      check(bg.includes('backdrop-744.webp'), route + ': the stage background is the 744 by 256 backdrop picture');
      const sizes = await page.evaluate(async ([b, wk, fl]) => {
        const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = src; });
        return { backdrop: await load(b), walk: await load(wk), fall: await load(fl) };
      }, [BACKDROP.file, WALK.file, FALL.file]);
      check(sizes.backdrop && sizes.backdrop[0] === BACKDROP.w && sizes.backdrop[1] === BACKDROP.h, route + ': ' + BACKDROP.file + ' is ' + BACKDROP.w + ' by ' + BACKDROP.h);
      check(sizes.walk && sizes.walk[0] === WALK.w && sizes.walk[1] === WALK.h, route + ': ' + WALK.file + ' is ' + WALK.w + ' by ' + WALK.h);
      check(sizes.fall && sizes.fall[0] === FALL.w && sizes.fall[1] === FALL.h, route + ': ' + FALL.file + ' is ' + FALL.w + ' by ' + FALL.h);
      const h = await page.evaluate(() => document.querySelector('.trp-stage').getBoundingClientRect().height);
      check(h === 128, route + ': the stage keeps its 128 px height with the art');
      const standing = await page.evaluate(() => {
        const d = (sel) => getComputedStyle(document.querySelector(sel)).display;
        return { walk: d('.trp-walker .trp-sprite.walk'), fall: d('.trp-walker .trp-sprite.fall') };
      });
      check(standing.walk !== 'none' && standing.fall === 'none', route + ': the walk picture shows while the walker stands');
      await page.evaluate(() => document.querySelector('.trp-walker').classList.add('fell', 'fell-r'));
      const falling = await page.evaluate(() => {
        const f = document.querySelector('.trp-walker .trp-sprite.fall');
        return { display: getComputedStyle(f).display, transform: getComputedStyle(f).transform, walk: getComputedStyle(document.querySelector('.trp-walker .trp-sprite.walk')).display };
      });
      check(falling.display !== 'none' && falling.walk === 'none', route + ': the fall picture replaces the walk picture when the walker falls');
      check(falling.transform !== 'none' && falling.transform.startsWith('matrix(-1'), route + ': the fall picture is mirrored for a fall to the right');
      await page.evaluate(() => document.querySelector('.trp-walker').classList.remove('fell', 'fell-r'));
      // a few real deals: the art must not break a round
      for (let i = 0; i < 3; i++) {
        await page.locator('.btn-primary.big').click();
        await page.waitForFunction(() => document.querySelector('.trp-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 20000 });
      }
      check(true, route + ': three real deals finish with the art on');
    }
    check(errors.length === 0, 'no page errors (' + errors.slice(0, 3).join(' | ') + ')');
    ok = true;
  } catch (e) {
    console.error(e.message);
    if (errors.length) console.error('page errors: ' + errors.slice(0, 3).join(' | '));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
    if (ok) console.log('tightrope art: all checks passed');
  }
});
