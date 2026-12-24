// Checks that the 3D reel games stop on the symbols the game's own math says they should.
//
// The result of a spin is drawn from the browser's crypto RNG inside the game, and the drums are a WebGL canvas, so a normal test cannot tell what they landed on. This forces a known
// spin: it queues the five reel stops as the next five RNG draws, computes the expected grid and win list with the game's own `gridAt` and `evaluate`, spins, and then
//   1. asserts the win line the game printed names every expected win's count (or says "No win" when none is expected),
//   2. asserts the reels were moving mid-spin and are still at rest afterwards (mean pixel difference between frames), and
//   3. writes the drums at rest next to a grid of the expected symbols, drawn from the same art, to <out-dir>/<route>-<n>-compare.png, for a person or agent to read: 1 and 2 cannot
//      see a wrong symbol in the right place, so look at the comparison image.
//
// The flat machines (Gem Rush, Gem Rush Boost, the girls machine and the seven sins all mount slots.js) have DOM reels, so --flat reads the landed symbols straight from the page and
// compares them with the expected grid, and checks that the balance moved by exactly the win minus the bet. No image reading is involved.
//
// Usage: node tools/assets/check-reels.cjs [out-dir] [--3d | --flat]        (default: both; out-dir defaults to a temp folder and its path is printed)
// Exit code 1 if an assertion fails. Needs Playwright with Chromium and ImageMagick's `montage` for the comparison images (they are skipped if it is missing).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

// Stops are reel positions in 0..STRIP_LENGTH-1 (38 for both math modules). A win and a no-win spin per game, so a miss in either direction shows.
const GAMES = [
  { route: 'gem3d', math: '/js/games/slots-math.js', sprites: null, spins: [[24, 26, 28, 20, 36], [10, 26, 28, 8, 18]] },
  { route: 'gemhd', math: '/js/games/slots-math.js', sprites: 'HD', spins: [[18, 12, 28, 20, 2], [10, 26, 28, 8, 18]] },
  // vault3d.js keeps its sprite map private, so it is copied here: keep it in step with SPRITES in js/games/vault3d.js
  { route: 'vaultrush', math: '/js/games/holdwin-math.js', sprites: { cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', bar: 'bars', seven: 'seven', diamond: 'diamond', crown: 'crown', coin: 'coin' }, spins: [[2, 8, 12, 34, 36], [10, 26, 28, 8, 18]] },
];

// The flat machines. `files` maps a symbol key to a file name; the img src is `${dir}/${file}.svg`, as in slots.js. SINS is filled in from js/games/sins.js in the page.
const SIN_IDS = ['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust'];
const FLAT = [
  // base Gem Rush draws the Blender sprites since the Gem Rush machine work (js/games/slots.js GEM_SPRITES, the 288 px copies from the srcset): keep this map in step with GEM_SPRITES
  { route: 'slots', dir: 'assets/symbols-3d/webp', ext: '-288.webp', files: () => ({ cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', bar: 'bars', seven: 'seven-gem', diamond: 'diamond', star: 'star', crown: 'crown' }), boost: false },
  { route: 'slotsboost', dir: 'assets/symbols-3d/webp', ext: '-288.webp', files: () => ({ cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', bar: 'bars', seven: 'seven-gem', diamond: 'diamond', star: 'star', crown: 'crown' }), boost: true },
  { route: 'girls', dir: 'assets/girls/3d', ext: '-192.webp', files: async () => (await import('/js/games/girls.js')).GIRL_FILES, boost: false },
  // files() is sent to the page as source text, so it cannot use variables from here: the route id is passed to it instead
  ...SIN_IDS.map((id) => ({ route: id, dir: 'assets/sins/3d', ext: '-192.webp', files: async (route) => ({ ...(await import('/js/games/sins.js')).SIN_FILES, star: route + '-seal', crown: route + '-halo' }), boost: false })),
];
const FLAT_SPINS = [[24, 26, 28, 20, 36], [10, 26, 28, 8, 18]]; // a win and a no-win in slots-math.js, 38 stops per reel

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const outArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const run3d = !flags.includes('--flat');
const runFlat = !flags.includes('--3d');
const outDir = outArg || fs.mkdtempSync(path.join(os.tmpdir(), 'reels-'));
fs.mkdirSync(outDir, { recursive: true });

// mean absolute difference between two PNG screenshots, computed in the page
const diffPage = ({ a, b }) => {
  const load = (x) => new Promise((resolve) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); resolve(g.getImageData(0, 0, i.width, i.height).data); }; i.src = 'data:image/png;base64,' + x; });
  return Promise.all([load(a), load(b)]).then(([da, db]) => { let t = 0, n = 0; for (let i = 0; i < da.length; i += 16) { t += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); n += 3; } return +(t / n).toFixed(2); });
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failures = 0;
  const fail = (msg) => { failures++; console.log('  FAIL  ' + msg); };
  for (const game of run3d ? GAMES : []) {
    for (let k = 0; k < game.spins.length; k++) {
      const stops = game.spins[k];
      const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => {
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (arr) => { if (window.__q && window.__q.length && arr instanceof Uint32Array && arr.length === 1) { arr[0] = window.__q.shift(); return arr; } return orig(arr); };
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(base + '#/' + game.route, { waitUntil: 'load' });
      await page.waitForSelector('.scene3d canvas', { timeout: 20000 });
      await page.waitForTimeout(1500);
      const expected = await page.evaluate(async ({ math, stops, hd }) => {
        const m = await import(math);
        const grid = m.gridAt(stops);
        const ev = m.evaluate(grid, 500);
        const sprites = hd ? (await import('/js/games/gem-hd.js')).HD_SPRITES : null;
        return { grid, total: ev.total, counts: ev.wins.filter((w) => w.type === 'line').map((w) => w.count), sprites };
      }, { math: game.math, stops, hd: game.sprites === 'HD' });
      const sprites = game.sprites === 'HD' ? expected.sprites : game.sprites;
      await page.evaluate((s) => { window.__q = s.slice(); }, stops);
      const scene = await page.$('.scene3d');
      const shot = async () => (await scene.screenshot()).toString('base64');
      await page.getByRole('button', { name: 'SPIN', exact: true }).click();
      // the cabinet is marked `fx-spinning` for the whole spin (js/fx.js spinning(), set by the 3D game): a state check that does not depend on how fast the page can take a picture
      let spinSeen = await page.evaluate(() => !!document.querySelector('.fx-spinning'));
      const mid = [];
      for (let i = 0; i < 3; i++) { await page.waitForTimeout(250); spinSeen = spinSeen || await page.evaluate(() => !!document.querySelector('.fx-spinning')); mid.push(await shot()); }
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'SPIN'); return b && !b.disabled; }, null, { timeout: 30000 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('.bw'), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const rest = [];
      for (let i = 0; i < 3; i++) { rest.push(await shot()); await page.waitForTimeout(400); }
      // the reels start from a random grid, so on some spins they travel only a short way: take the largest change between any two mid-spin frames
      const motion = Math.max(await page.evaluate(diffPage, { a: mid[0], b: mid[1] }), await page.evaluate(diffPage, { a: mid[1], b: mid[2] }), await page.evaluate(diffPage, { a: mid[0], b: mid[2] }));
      const settle = await page.evaluate(diffPage, { a: rest[0], b: rest[2] });
      const ui = await page.evaluate(() => [...document.querySelectorAll('.stage *')].filter((e) => e.children.length === 0).map((e) => e.textContent.trim()).filter((t) => /×|No win/.test(t) && t.length < 140));
      const text = ui.join(' | ');
      console.log(`${game.route} spin ${k} stops ${JSON.stringify(stops)}: expected ${expected.total ? 'win ' + JSON.stringify(expected.counts) : 'no win'}; game says "${text}"; motion ${motion}, rest ${settle}`);
      if (expected.total === 0) { if (!/No win/.test(text)) fail('expected "No win"'); }
      else {
        if (/No win/.test(text)) fail('expected a win but the game says "No win"');
        for (const c of expected.counts) if (!text.includes(c + '×')) fail(`the win line does not mention ${c}×`);
      }
      // reels in motion change the picture a lot between frames; at rest only the win-line pulse and ambient shimmer do (2 to 14 here, against 16 to 62 in motion on the first version of this check)
      // Two ways to show the reels moved. The pictures: a big change between mid-spin frames and a small one at rest. Or the state: the cabinet was marked spinning during the spin (the spin ends before the next picture on a slow page, which
      // is what made the picture check fail on this machine: 3 frames a second, each picture 2 to 3 seconds). The landed cells and the balance are checked separately, and do not depend on either.
      const picturesMoved = motion > 8 && settle < 20 && settle < 0.5 * motion;
      if (!picturesMoved && !spinSeen) fail(`reels do not look like they moved then stopped (motion ${motion}, rest ${settle}; the cabinet was never marked spinning)`);
      else if (!picturesMoved) console.log(`  note: the pictures do not show the spin (motion ${motion}, rest ${settle}), but the cabinet was marked spinning and then stopped`);
      if (errors.length) fail('page errors: ' + errors.join('; '));
      // comparison image: drums at rest | expected grid from the same art
      const restPng = path.join(outDir, `${game.route}-${k}-rest.png`);
      fs.writeFileSync(restPng, Buffer.from(rest[0], 'base64'));
      const rp = await ctx.newPage();
      const src = (n) => (sprites ? `assets/symbols-3d/${sprites[n]}.png` : `assets/symbols/${n}.svg`);
      const cells = expected.grid.map((col) => '<div>' + col.map((n) => `<div style="width:92px;height:92px;display:grid;place-items:center;background:#fff8e6;border-radius:10px;margin:4px"><img src="${base}${src(n)}" style="width:80px;height:80px"><span style="position:absolute;font:10px sans-serif;color:#555;margin-top:78px">${n}</span></div>`).join('') + '</div>').join('');
      await rp.setContent(`<body style="margin:0;background:#1a1040;display:flex;gap:2px;padding:10px;width:max-content">${cells}</body>`, { waitUntil: 'load' });
      await rp.waitForTimeout(500);
      const expPng = path.join(outDir, `${game.route}-${k}-expected.png`);
      await rp.screenshot({ path: expPng, clip: { x: 0, y: 0, width: 520, height: 330 } });
      try { execFileSync('montage', [restPng, '-resize', '620x', expPng, '-resize', '440x', '-tile', '2x1', '-geometry', '+6+0', '-background', '#111', '-gravity', 'center', path.join(outDir, `${game.route}-${k}-compare.png`)]); } catch { /* ImageMagick not installed: the two PNGs are still written */ }
      await ctx.close();
    }
  }
  for (const m of runFlat ? FLAT : []) {
    for (let k = 0; k < FLAT_SPINS.length; k++) {
      const stops = FLAT_SPINS[k];
      const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => {
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (arr) => { if (window.__q && window.__q.length && arr instanceof Uint32Array && arr.length === 1) { arr[0] = window.__q.shift(); return arr; } return orig(arr); };
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(base + '#/' + m.route, { waitUntil: 'load' });
      await page.waitForSelector('.reels .reel', { timeout: 20000 });
      await page.waitForTimeout(1200);
      // the expected landed sources and the expected win, from the game's own math and file map
      const exp = await page.evaluate(async ({ stops, dir, ext, boost, filesSrc, route }) => {
        const math = await import('/js/games/slots-math.js');
        const files = await (new Function('return (' + filesSrc + ')'))()(route);
        const grid = math.gridAt(stops);
        // base Gem Rush (route slots) pays GEM_PAYTABLE at 101%, as js/games/slots.js does for its title GEM RUSH; the other flat machines pay PAYTABLE at 99%
        const ev = boost ? math.evaluate(grid, 500, math.BOOST_PAYTABLE, math.BOOST_SCATTER_PAY) : route === 'slots' ? math.evaluate(grid, 500, math.GEM_PAYTABLE, math.GEM_SCATTER_PAY) : math.evaluate(grid, 500);
        return { srcs: grid.map((col) => col.map((n) => `${dir}/${files[n] ?? n}${ext}`)), total: ev.total };
      }, { stops, dir: m.dir, ext: m.ext || '.svg', boost: m.boost, filesSrc: m.files.toString(), route: m.route });
      const readBalance = () => page.evaluate(() => { const t = document.querySelector('.pill.coin')?.textContent || ''; const n = t.replace(/[^0-9.]/g, ''); return Math.round(parseFloat(n) * 100); });
      const readBet = () => page.evaluate(() => { const mm = document.body.innerText.match(/TOTAL BET\s*\n?\s*\u20bf\s*([\d.,]+)/); return mm ? Math.round(parseFloat(mm[1].replace(/,/g, '')) * 100) : 500; });
      const before = await readBalance();
      const bet = await readBet();
      await page.evaluate((s) => { window.__q = s.slice(); }, stops);
      await page.getByRole('button', { name: 'SPIN', exact: true }).click();
      await page.waitForTimeout(300);
      const spinningMid = await page.evaluate(() => document.querySelectorAll('.reel.spinning').length);
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'SPIN'); return b && !b.disabled; }, null, { timeout: 30000 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('.bw'), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(800);
      const landed = await page.evaluate(() => [...document.querySelectorAll('.reels .reel')].map((r) => [...r.querySelector('.strip').children].slice(1, 4).map((i) => i.getAttribute('src'))));
      const spinningRest = await page.evaluate(() => document.querySelectorAll('.reel.spinning').length);
      const after = await readBalance();
      const wrong = [];
      // a winning cell shows its symbol's glow: Seven Sins' `<dir>/<name>-win-192.webp`, Pretty Girls the same, and Gem Rush's `<name>-halo-288.webp`. A glow is the same symbol,
      // so it matches its base file
      const baseOf = (src) => src
        .replace(/(\/(?:sins|girls)\/3d\/[a-z]+)-win-192\.webp$/, '$1-192.webp')
        .replace(/\/seven-halo-288\.webp$/, '/seven-gem-288.webp') // the Lucky 7's glow is the resting picture seven-gem (the Gem Rush map)
        .replace(/-halo-288\.webp$/, '-288.webp');
      landed.forEach((col, r) => col.forEach((src, row) => { if (baseOf(src) !== exp.srcs[r][row]) wrong.push(`reel ${r + 1} row ${row + 1}: showed ${src}, expected ${exp.srcs[r][row]}`); }));
      const delta = after - before;
      const wantDelta = Math.round(exp.total) - bet; // the boosted paytable gives fractional cents; the game pays whole cents
      console.log(`${m.route.padEnd(10)} spin ${k}: ${landed.flat().length - wrong.length}/15 cells match; balance ${(before / 100).toFixed(2)} -> ${(after / 100).toFixed(2)} (expected ${(wantDelta / 100).toFixed(2)} change from a ${(bet / 100).toFixed(2)} bet and a ${(exp.total / 100).toFixed(2)} win, raw ${exp.total}); reels spinning mid-spin ${spinningMid}, at rest ${spinningRest}`);
      for (const w of wrong) fail(`${m.route} spin ${k}: ${w}`);
      if (landed.flat().length !== 15) fail(`${m.route} spin ${k}: read ${landed.flat().length} landed cells, not 15`);
      if (delta !== wantDelta) fail(`${m.route} spin ${k}: balance changed by ${(delta / 100).toFixed(2)}, expected ${(wantDelta / 100).toFixed(2)}`);
      if (spinningMid === 0) fail(`${m.route} spin ${k}: no reel was spinning 300 ms in`);
      if (spinningRest !== 0) fail(`${m.route} spin ${k}: ${spinningRest} reels still marked spinning at rest`);
      if (errors.length) fail(`${m.route} spin ${k}: page errors: ${errors.join('; ')}`);
      // comparison image for the flat machines too (added 2026-11-24): the reels at rest | the expected grid from the same art, as for the 3D machines
      const flatRest = path.join(outDir, `${m.route}-${k}-rest.png`);
      fs.writeFileSync(flatRest, await page.locator('.reels').first().screenshot());
      const fp = await ctx.newPage();
      const flatCells = exp.srcs.map((col) => '<div>' + col.map((s) => `<div style="width:92px;height:92px;display:grid;place-items:center;background:#fff8e6;border-radius:10px;margin:4px"><img src="${base}${s}" style="width:80px;height:80px"></div>`).join('') + '</div>').join('');
      await fp.setContent(`<body style="margin:0;background:#1a1040;display:flex;gap:2px;padding:10px;width:max-content">${flatCells}</body>`, { waitUntil: 'load' });
      await fp.waitForTimeout(500);
      const flatExp = path.join(outDir, `${m.route}-${k}-expected.png`);
      await fp.screenshot({ path: flatExp, clip: { x: 0, y: 0, width: 520, height: 330 } });
      try { execFileSync('montage', [flatRest, '-resize', '620x', flatExp, '-resize', '440x', '-tile', '2x1', '-geometry', '+6+0', '-background', '#111', '-gravity', 'center', path.join(outDir, `${m.route}-${k}-compare.png`)]); } catch { /* ImageMagick not installed: the two PNGs are still written */ }
      await fp.close();
      await ctx.close();
    }
  }
  if (run3d || runFlat) console.log(`comparison images (read them: left is the drums at rest, right is what the math says): ${outDir}`);
  console.log(failures ? `${failures} FAILED` : 'all assertions passed');
  await browser.close();
  server.close();
  process.exit(failures ? 1 : 0);
});
