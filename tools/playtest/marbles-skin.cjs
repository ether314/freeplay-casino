// The rendered Marble Race board (assets/bg-marbles-720.webp and -1440.webp, made by tools/assets/marbles-board.py and marbles-board-finish.py; art lane, 2026-12-15).
//
//   node tools/playtest/marbles-skin.cjs            exit 1 on any failure; about 20 seconds
//   CONTROL=1 node tools/playtest/marbles-skin.cjs  blocks the two pictures, so the game paints its own gradient; the check must FAIL
//
// It proves, on the real page:
//   - THE LAYOUT HAS NOT DRIFTED: the board was rendered with the ramps where js/games/marbles.js puts them. W, H, FINISH_Y, RAMP_W, RAMP_H and RAMP_YS are read from the game's file and
//     from the render script and must be equal, and so must the ramps' centers (140 and 220) and tilt (0.3 rad), which the game writes inside buildTrack().
//   - THE PICTURE LOADS: the 1x copy is 720 by 1080 and the 2x copy 1440 by 2160, the right one comes back for each pixel ratio, and the game paints it (the canvas shows maple posts at both
//     sides, a checkered strip at the finish, and violet in the field, where the fallback gradient is blue-black).
//   - EVERY RAMP SITS IN A SHADOW: on the canvas, the point 12 px below the middle of each ramp (perpendicular to it) is darker than the point 12 px above it.
//   - A REAL ROUND: a marble is backed, the race runs, and the standings name a winner; no page error; no sideways scroll at 320 px.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

// ---- the layout agrees between the game and the render script -------------------------------------------------------------------------------------------------
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
function num(src, name) { const m = src.match(new RegExp('^\\s*(?:const\\s+)?' + name + '\\s*=\\s*([0-9.]+)', 'm')); return m ? Number(m[1]) : null; }
function arr(src, name) { const m = src.match(new RegExp('^\\s*(?:const\\s+)?' + name + '\\s*=\\s*\\[([0-9, ]+)\\]', 'm')); return m ? m[1].split(',').map((x) => Number(x.trim())).join(',') : null; }
const gs = read('js/games/marbles.js');
const rs = read('tools/assets/marbles-board.py');
const game = {}, render = {};
for (const n of ['W', 'H', 'FINISH_Y', 'RAMP_W', 'RAMP_H']) { game[n] = num(gs, n); render[n] = num(rs, n); }
game.RAMP_YS = arr(gs, 'RAMP_YS'); render.RAMP_YS = arr(rs, 'RAMP_YS');
// the centers and tilt: "const cx = even ? 140 : 220;" and "const angle = even ? 0.3 : -0.3;" in the game, "cx = 140 if even else 220" and "ang = 0.3 if even else -0.3" in the script
const g1 = gs.match(/const cx = even \? ([0-9.]+) : ([0-9.]+);/), r1 = rs.match(/cx = ([0-9.]+) if even else ([0-9.]+)/);
const g2 = gs.match(/const angle = even \? ([0-9.]+) : -([0-9.]+);/), r2 = rs.match(/ang = ([0-9.]+) if even else -([0-9.]+)/);
game.CX = g1 && `${g1[1]},${g1[2]}`; render.CX = r1 && `${r1[1]},${r1[2]}`;
game.ANGLE = g2 && `${g2[1]},${g2[2]}`; render.ANGLE = r2 && `${r2[1]},${r2[2]}`;
for (const n of Object.keys(game)) {
  if (game[n] === null || render[n] === null) fail(`layout: ${n} not found (game ${game[n]}, render ${render[n]})`);
  else if (String(game[n]) !== String(render[n])) fail(`layout: ${n} is ${game[n]} in the game but ${render[n]} in tools/assets/marbles-board.py: render the board again`);
}
if (!failures.length) ok(`layout: ${Object.keys(game).map((n) => n + ' ' + game[n]).join(', ')} the same in the game and the render script`);

const lum = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
const RAMP_YS = (game.RAMP_YS || '118,212,306,400').split(',').map(Number);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(dpr, w) {
    const ctx = await browser.newContext({ viewport: { width: w || 1000, height: 900 }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (CONTROL) await page.route('**/bg-marbles-{720,1440}.webp', (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/marbles`);
    await page.waitForSelector('canvas.gs-canvas');
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Start race'); return !!b; }, null, { timeout: 30000 });
    await page.waitForTimeout(600);
    return page;
  }
  const pixel = (page, x, y) => page.evaluate(([x, y]) => {
    const c = document.querySelector('canvas.gs-canvas');
    const k = c.width / 360;
    const d = c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
    return [d[0], d[1], d[2]];
  }, [x, y]);
  const mean = async (page, pts) => {
    const all = [];
    for (const [x, y] of pts) all.push(await pixel(page, x, y));
    return [0, 1, 2].map((i) => all.reduce((s, p) => s + p[i], 0) / all.length);
  };

  try {
    for (const [dpr, file, w, h] of [[1, '720', 720, 1080], [2, '1440', 1440, 2160]]) {
      const page = await open(dpr);
      const url = `/assets/bg-marbles-${file}.webp`;
      if (CONTROL) ok(`(control) ${file} blocked`);
      else {
        if (page.hits[url] !== 200) fail(`${dpr}x: ${url} did not load (status ${page.hits[url]})`);
        const other = file === '720' ? '1440' : '720';
        if (page.hits[`/assets/bg-marbles-${other}.webp`]) fail(`${dpr}x: the ${other} copy was fetched as well`);
        const size = await page.evaluate((u) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = u; }), url);
        if (!size || size[0] !== w || size[1] !== h) fail(`${dpr}x: ${url} is ${size && size.join('x')}, expected ${w}x${h}`);
        else ok(`${dpr}x: ${url} loads, ${w}x${h}, the other copy is not fetched`);
      }

      if (dpr === 2 || CONTROL) {
        // maple posts: a warm brown at both sides (red well above blue)
        const post = await mean(page, [[4, 200], [4, 330], [356, 200], [356, 330]]);
        if (!(post[0] > 90 && post[0] > post[2] + 35)) fail(`${dpr}x: the side posts are not maple (mean ${post.map(Math.round)})`);
        else ok(`${dpr}x: the side posts are maple (mean ${post.map(Math.round)})`);
        // the checkered strip: along y = FINISH_Y - 4 the luminance swings between light and dark squares
        const strip = [];
        for (let x = 20; x < 340; x += 5) strip.push(lum(await pixel(page, x, game.FINISH_Y - 4)));
        const lo = Math.min(...strip), hi = Math.max(...strip);
        if (!(hi - lo > 90)) fail(`${dpr}x: no checkered strip at the finish (luminance ${Math.round(lo)} to ${Math.round(hi)})`);
        else ok(`${dpr}x: the finish strip is checkered (luminance ${Math.round(lo)} to ${Math.round(hi)})`);
        // violet field: blue and red both above green, blue the strongest, in the open space left of the first ramp's low end
        const field = await mean(page, [[300, 60], [60, 40], [300, 250]]);
        if (!(field[2] > field[1] + 35 && field[0] > field[1] + 10)) fail(`${dpr}x: the field is not violet (mean ${field.map(Math.round)})`);
        else ok(`${dpr}x: the field is violet (mean ${field.map(Math.round)})`);
        // a shadow under each ramp: 12 px below its middle, perpendicular to it, is darker than 12 px above
        let noShadow = 0;
        for (let k = 0; k < RAMP_YS.length; k++) {
          const even = k % 2 === 0;
          const cx = even ? 140 : 220, a = even ? 0.3 : -0.3, y = RAMP_YS[k];
          const nx = -Math.sin(a), ny = Math.cos(a); // the perpendicular, pointing down the canvas
          const up = await pixel(page, cx - nx * 12, y - ny * 12);
          const dn = await pixel(page, cx + nx * 12, y + ny * 12);
          if (!(lum(dn) < lum(up) - 1)) noShadow++;
        }
        if (noShadow) fail(`${dpr}x: ${noShadow} of ${RAMP_YS.length} ramps have no shadow below them`);
        else ok(`${dpr}x: all ${RAMP_YS.length} ramps sit in a shadow below them`);
      }
      await page.context().close();
    }

    // ---- a real race, and a phone width ----------------------------------------------------------------------------------------------------------------------
    const page = await open(2, 320);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (scroll > 0) fail(`320 px: sideways scroll of ${scroll} px`);
    else ok('320 px: no sideways scroll');
    await page.locator('.mb-pick').first().click();
    await page.getByRole('button', { name: 'Start race', exact: true }).first().click();
    const t0 = Date.now();
    let done = false;
    // the game's message line names the result when the race is over ("Red wins the race!" or "Red came 3rd of five.")
    while (Date.now() - t0 < 70000) {
      const msg = await page.evaluate(() => (document.querySelector('.dice-message') || {}).textContent || '');
      if (/wins the race|came .* of five/.test(msg)) { done = true; break; }
      await page.waitForTimeout(800);
    }
    if (!done) fail('the race never finished');
    else ok(`the race finished in ${Math.round((Date.now() - t0) / 1000)} s`);
    if (page.errs.length) fail('page errors: ' + page.errs.join(' | '));
    else ok('no page errors');
  } catch (e) {
    fail('check crashed: ' + String(e).slice(0, 300));
  }
  await browser.close();
  server.close();
  if (failures.length) { console.log(`\nmarbles-skin: ${failures.length} failure(s)`); process.exit(1); }
  console.log('\nmarbles-skin: ok');
});
