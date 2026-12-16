// The rendered Pachinko board (assets/bg-pegs-board-360.webp and -720.webp, made by tools/assets/pachinko-board.py and pachinko-board-finish.py; art lane, 2026-12-15).
//
//   node tools/playtest/pachinko-skin.cjs            exit 1 on any failure; about 20 seconds
//   CONTROL=1 node tools/playtest/pachinko-skin.cjs  blocks the two pictures, so the game paints its own gradient; the check must FAIL
//
// It proves, on the real page:
//   - THE LAYOUT HAS NOT DRIFTED: the board was rendered with the pins where js/games/pachinko.js puts them. ROWS, ROW_GAP, TOP_PIN_Y, BINS, W, H, BIN_TOP and PIN_R are
//     read from the game's file and from the render script, and must be equal, or a pin would stand beside its shadow.
//   - THE PICTURE LOADS: the 1x copy is 360 by 540 and the 2x copy 720 by 1080, the right one comes back for each pixel ratio, and the game paints it (the canvas shows brass
//     in the left rail and the bin dividers, and lacquer blue in the field, where the game's fallback gradient is purple-black).
//   - A PIN SITS ON ITS COLLAR AND SHADOW: at the middle of every pin (the game's gold pin) the canvas is gold, and the point 6 px toward the lower right of it (where
//     the shadow falls) is darker than the point 6 px toward the upper left, for at least nine pins in ten.
//   - A REAL ROUND: a ball is dropped and lands (the count rises), no page error, and at 320 px wide there is no sideways scroll.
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
function constants(file, names) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const out = {};
  for (const n of names) {
    const m = src.match(new RegExp('^\\s*' + n + '\\s*[=,]\\s*([0-9.]+)', 'm')) || src.match(new RegExp('^\\s*(?:const\\s+)?' + n + '\\s*=\\s*([0-9.]+)', 'm'));
    out[n] = m ? Number(m[1]) : null;
  }
  return out;
}
const NAMES = ['W', 'H', 'BINS', 'PIN_R', 'ROWS', 'ROW_GAP', 'TOP_PIN_Y'];
const game = constants('js/games/pachinko.js', NAMES);
const render = constants('tools/assets/pachinko-board.py', NAMES);
// the game writes BIN_TOP as H - 74, the script the same
const binTop = (f) => { const m = fs.readFileSync(path.join(ROOT, f), 'utf8').match(/BIN_TOP\s*=\s*H\s*-\s*(\d+)/); return m ? Number(m[1]) : null; };
game.BIN_TOP = binTop('js/games/pachinko.js');
render.BIN_TOP = binTop('tools/assets/pachinko-board.py');
for (const n of NAMES.concat('BIN_TOP')) {
  if (game[n] === null || render[n] === null) fail(`layout: ${n} not found (game ${game[n]}, render ${render[n]})`);
  else if (game[n] !== render[n]) fail(`layout: ${n} is ${game[n]} in the game but ${render[n]} in tools/assets/pachinko-board.py: render the board again`);
}
if (!failures.length) ok(`layout: ${NAMES.concat('BIN_TOP').map((n) => n + ' ' + game[n]).join(', ')} the same in the game and the render script`);

const lum = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];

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
    if (CONTROL) await page.route('**/bg-pegs-board-*.webp', (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/pachinko`);
    await page.waitForSelector('canvas.gs-canvas');
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop a ball'); return b && !b.disabled; }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    return page;
  }
  // the pixel of the canvas at a logical point, as [r, g, b]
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
    // ---- the picture for each pixel ratio -------------------------------------------------------------------------------------------------------------------
    for (const [dpr, file, w, h] of [[1, '360', 360, 540], [2, '720', 720, 1080]]) {
      const page = await open(dpr);
      const url = `/assets/bg-pegs-board-${file}.webp`;
      if (CONTROL) { ok(`(control) ${file} blocked`); }
      else {
        if (page.hits[url] !== 200) fail(`${dpr}x: ${url} did not load (status ${page.hits[url]})`);
        const other = file === '360' ? '720' : '360';
        if (page.hits[`/assets/bg-pegs-board-${other}.webp`]) fail(`${dpr}x: the ${other} copy was fetched as well`);
        const size = await page.evaluate((u) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = u; }), url);
        if (!size || size[0] !== w || size[1] !== h) fail(`${dpr}x: ${url} is ${size && size.join('x')}, expected ${w}x${h}`);
        else ok(`${dpr}x: ${url} loads, ${w}x${h}, the other copy is not fetched`);
      }

      if (dpr === 2 || CONTROL) {
        // brass rail: left rail at (5, 270) and the right at (355, 270); the bin dividers at BIN_W
        const rail = await mean(page, [[4, 250], [4, 290], [356, 250], [356, 290]]);
        if (!(rail[0] > 120 && rail[0] > rail[1] + 25 && rail[1] > rail[2] + 40)) fail(`${dpr}x: the side rails are not brass (mean ${rail.map(Math.round)})`);
        else ok(`${dpr}x: the side rails are brass (mean ${rail.map(Math.round)})`);
        const bw = 360 / 7;
        const div = await mean(page, [[bw, 520], [bw * 3, 520], [bw * 5, 520]]);
        if (!(div[0] > 110 && div[0] > div[2] + 30)) fail(`${dpr}x: the bin dividers are not brass (mean ${div.map(Math.round)})`);
        else ok(`${dpr}x: the bin dividers are brass (mean ${div.map(Math.round)})`);
        // lacquer: a spot between pins, away from the glow, is blue (blue well above red)
        const field = await mean(page, [[90, 60], [270, 60], [180, 480 - 70]]);
        if (!(field[2] > field[0] + 25)) fail(`${dpr}x: the field is not lacquer blue (mean ${field.map(Math.round)})`);
        else ok(`${dpr}x: the field is lacquer blue (mean ${field.map(Math.round)})`);
        // every pin: gold at the middle, and the lower-right point is darker than the upper-left one (the shadow)
        const bwp = 360 / 7;
        const pins = [];
        for (let r = 0; r < game.ROWS; r++) {
          const y = game.TOP_PIN_Y + r * game.ROW_GAP;
          const xs = r % 2 ? Array.from({ length: game.BINS }, (_, c) => (c + 0.5) * bwp) : Array.from({ length: game.BINS - 1 }, (_, c) => (c + 1) * bwp);
          for (const x of xs) pins.push([x, y]);
        }
        let notGold = 0, noShadow = 0;
        for (const [x, y] of pins) {
          const mid = await pixel(page, x + 1, y + 1);
          if (!(mid[0] > 170 && mid[0] > mid[2] + 60)) notGold++;
          const ul = await pixel(page, x - 6, y - 6);
          const lr = await pixel(page, x + 6, y + 6);
          if (!(lum(lr) < lum(ul) - 1)) noShadow++;
        }
        if (notGold) fail(`${dpr}x: ${notGold} of ${pins.length} pins are not gold at the middle`);
        else ok(`${dpr}x: all ${pins.length} pins are gold`);
        if (noShadow > pins.length * 0.1) fail(`${dpr}x: ${noShadow} of ${pins.length} pins have no shadow toward the lower right`);
        else ok(`${dpr}x: ${pins.length - noShadow} of ${pins.length} pins sit in a shadow toward the lower right`);
      }
      await page.context().close();
    }

    // ---- a real round, and a phone width ---------------------------------------------------------------------------------------------------------------------
    const page = await open(2, 320);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (scroll > 0) fail(`320 px: sideways scroll of ${scroll} px`);
    else ok('320 px: no sideways scroll');
    await page.getByRole('button', { name: 'Drop a ball', exact: true }).first().click();
    const t0 = Date.now();
    let total = 0;
    while (Date.now() - t0 < 25000) {
      total = Number(await page.evaluate(() => document.querySelector('.gs-score').textContent));
      if (total >= 1) break;
      await page.waitForTimeout(400);
    }
    if (total < 1) fail('a dropped ball never landed');
    else ok(`a dropped ball landed (count ${total})`);
    if (page.errs.length) fail('page errors: ' + page.errs.join(' | '));
    else ok('no page errors');
  } catch (e) {
    fail('check crashed: ' + String(e).slice(0, 300));
  }
  await browser.close();
  server.close();
  if (failures.length) { console.log(`\npachinko-skin: ${failures.length} failure(s)`); process.exit(1); }
  console.log('\npachinko-skin: ok');
});
