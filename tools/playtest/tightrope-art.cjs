// Tightrope stage art check (casino-tightrope-stage-rendered-backdrop-and-walker-art, games lane, 2026-12-25), about a minute. On Tightrope and
// Tightrope Boost at 390 px by 844 the stage switches to its rendered circus backdrop (.trp-stage.trp-art), the two pictures of the walker
// (walk and fall) load at their shipped sizes, the stage keeps its 128 px height, the walk picture shows while the walker stands and the
// fall picture shows (mirrored to the right) when it falls, and a few real deals raise no page error. It also reads the pictures' pixels (the
// post caps and the pole ends are gold, the eyes are not covered), and at -3 and +3, at 390, 320 and 667 px wide, checks that the fallen
// walker's opaque pixels lie inside the stage, that it tips over with an animation, and that reduced motion turns the animation off.
// Usage: node tools/playtest/tightrope-art.cjs      (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = []; // every check runs, so one failure does not hide the next
const check = (c, m) => { if (!c) { failures.push(m); console.error('FAIL: ' + m); } else console.log('ok: ' + m); };
const BACKDROP = { file: 'assets/tightrope/backdrop-744.webp', w: 744, h: 256 };
const WALK = { file: 'assets/tightrope/walker-144.webp', w: 144, h: 144 };
const FALL = { file: 'assets/tightrope/walker-fall-144.webp', w: 144, h: 144 };
// Points in the pictures, in their own pixels, from the geometry in tools/assets/tightrope-stage.py: a point lx across and lz up from the walker's
// pivot (72, 108), turned by the pose's tilt (60 degrees to the left for the fall).
const turned = (tilt, lx, lz) => { const t = -tilt * Math.PI / 180; return [Math.round(72 + lx * Math.cos(t) + lz * Math.sin(t)), Math.round(108 - (-lx * Math.sin(t) + lz * Math.cos(t)))]; };
const EYES = (tilt) => [turned(tilt, -13, 37), turned(tilt, 13, 37)]; // the lower half of each eye
const ENDS = (tilt) => [turned(tilt, -44, 24), turned(tilt, 44, 24)]; // the gold balls of the balance pole
const CAPS = [[20, 108], [724, 108]]; // the gold balls on the backdrop's posts
const isGold = ([r, g, b, a]) => a > 200 && r > 120 && g > 70 && r > b + 40;
const isDark = ([r, g, b, a]) => a > 200 && r < 90 && g < 80 && b < 80;
const pixels = (page, file, points) => page.evaluate(async ([src, pts]) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = i.naturalWidth; c.height = i.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(i, 0, 0);
  return pts.map(([x, y]) => Array.from(g.getImageData(x, y, 1, 1).data));
}, [file, points]);
/** Puts the walker on an end cell as fallen and returns where the fall picture's opaque pixels are against the stage, in CSS px of spare room. */
async function fallRoom(page, side) {
  await page.evaluate((s) => {
    const w = document.querySelector('.trp-walker');
    w.classList.remove('fell', 'fell-l', 'fell-r');
    w.style.left = ((s === 'l' ? 0.5 : 6.5) / 7) * 100 + '%';
    w.classList.add('fell', 'fell-' + s);
  }, side);
  await page.waitForTimeout(700); // the 240 ms walk and the 260 ms tip
  return page.evaluate(() => {
    const img = document.querySelector('.trp-walker .trp-sprite.fall');
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    const mirrored = new DOMMatrix(getComputedStyle(img).transform).a < 0;
    const [lo, hi] = mirrored ? [c.width - x1, c.width - x0] : [x0, x1];
    const r = img.getBoundingClientRect(), s = document.querySelector('.trp-stage').getBoundingClientRect(), k = r.width / c.width;
    return { left: r.left + lo * k - s.left, right: s.right - (r.left + hi * k), top: r.top + y0 * k - s.top, bottom: s.bottom - (r.top + y1 * k), canvasMargin: Math.min(x0, y0, c.width - x1, c.height - y1), mirrored };
  });
}
/** The fall picture's running animations just after the walker is marked fallen: how many, and the first keyframe's transform. */
const tipOf = (page, side) => page.evaluate((s) => {
  const w = document.querySelector('.trp-walker');
  w.classList.remove('fell', 'fell-l', 'fell-r');
  getComputedStyle(w.querySelector('.trp-sprite.fall')).display;
  w.classList.add('fell', 'fell-' + s);
  const a = w.querySelector('.trp-sprite.fall').getAnimations();
  return { count: a.length, from: a.length ? a[0].effect.getKeyframes()[0].transform : '' };
}, side);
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
      await page.waitForTimeout(700);
      const falling = await page.evaluate(() => {
        const f = document.querySelector('.trp-walker .trp-sprite.fall');
        return { display: getComputedStyle(f).display, transform: getComputedStyle(f).transform, walk: getComputedStyle(document.querySelector('.trp-walker .trp-sprite.walk')).display };
      });
      check(falling.display !== 'none' && falling.walk === 'none', route + ': the fall picture replaces the walk picture when the walker falls');
      check(falling.transform !== 'none' && falling.transform.startsWith('matrix(-1'), route + ': the fall picture is mirrored for a fall to the right');
      await page.evaluate(() => document.querySelector('.trp-walker').classList.remove('fell', 'fell-r'));
      for (const [vw, vh] of [[390, 844], [320, 640], [667, 375]]) {
        await page.setViewportSize({ width: vw, height: vh });
        for (const side of ['l', 'r']) {
          const at = route + ' at ' + vw + ' px, ' + (side === 'l' ? '-3' : '+3');
          const tip = await tipOf(page, side);
          check(tip.count === 1 && tip.from.includes('rotate('), at + ': the fallen picture tips over with an animation');
          const room = await fallRoom(page, side);
          check(room.mirrored === (side === 'r'), at + ': the fall picture faces the side it falls to');
          check(Math.min(room.left, room.right, room.top, room.bottom) >= 0, at + ': the fallen walker lies inside the stage (spare px: left ' + room.left.toFixed(1) + ', right ' + room.right.toFixed(1) + ')');
        }
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const side of ['l', 'r']) check((await tipOf(page, side)).count === 0, route + ': reduced motion turns the tip animation off (' + side + ')');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.evaluate(() => { const w = document.querySelector('.trp-walker'); w.classList.remove('fell', 'fell-l', 'fell-r'); w.style.left = '50%'; });
      // a few real deals: the art must not break a round
      for (let i = 0; i < 3; i++) {
        await page.locator('.btn-primary.big').click();
        await page.waitForFunction(() => document.querySelector('.trp-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 20000 });
      }
      check(true, route + ': three real deals finish with the art on');
    }
    const caps = await pixels(page, BACKDROP.file, CAPS);
    check(caps.every(isGold), 'the backdrop post caps are gold balls, not holes: ' + JSON.stringify(caps));
    for (const [pic, tilt] of [[WALK, 0], [FALL, 60]]) {
      const ends = await pixels(page, pic.file, ENDS(tilt)), eyes = await pixels(page, pic.file, EYES(tilt));
      check(ends.every(isGold), pic.file + ': the pole ends are gold balls: ' + JSON.stringify(ends));
      check(eyes.every(isDark), pic.file + ': the pole does not cover the eyes: ' + JSON.stringify(eyes));
    }
    await page.goto(base + '#/tightrope', { waitUntil: 'load' });
    await page.waitForSelector('.trp-stage.trp-art');
    const edge = await fallRoom(page, 'l');
    check(edge.canvasMargin >= 1, 'the fall pose is whole inside its picture (nearest edge ' + edge.canvasMargin + ' px)');
    check(errors.length === 0, 'no page errors (' + errors.slice(0, 3).join(' | ') + ')');
    if (failures.length) process.exitCode = 1;
    ok = failures.length === 0;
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
