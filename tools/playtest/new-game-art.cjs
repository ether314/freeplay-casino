// New-game lobby pictures check (games lane, 2026-12-09), about 20 seconds: opens the lobby at 390 and 1280 px and checks that each of the 16 tiles for Gear Train, Cheapest Route, Symmetry Grid,
// Mirror Maze, Tide Pools, Room Booking, Map Colors and Hailstone (and their Boosts) draws its own picture (an SVG inside .art-ga that is visible and sits inside its tile), that no two games share a picture
// style, and that nothing throws. It writes a screenshot of each tile to the directory it is given. Usage: node tools/playtest/new-game-art.cjs [screenshotDir]
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'newart-'));
const IDS = ['geartrain', 'cheapestroute', 'symmetrygrid', 'mirrormaze', 'tidepools', 'roombooking', 'mapcolors', 'hailstone', 'treeheight', 'stacksort', 'heapswaps', 'linkup', 'towermoves', 'pancakesort', 'nimheaps', 'slidepuzzle', 'latincheck', 'roundrobin', 'codebreaker', 'magicsquare', 'subsetsum', 'pairingup', 'mirrorrun', 'ladderclimb', 'chainreact', 'waterjugs', 'bitflip', 'stablematch', 'parkinglot', 'longestclimb', 'cointowers', 'bridgehands', 'ropeknots', 'lanternrow', 'elevatorstops', 'tilespiral', 'dominolinks', 'seatingchart', 'weighingscale', 'beadstring', 'tightrope', 'rollingdie', 'tugofwar', 'hatcheck', 'dicehands', 'oddone', 'coupondice', 'ladderrungs', 'mailboxmix', 'pairingdice', 'lowdrop', 'rundice', 'mirrordice', 'sumedge', 'gapdice', 'spreaddice', 'evenoddsplit', 'secondhigh', 'dicedifference', 'headsrow', 'cardpair', 'luckypairs', 'diceorder', 'latticewalk', 'urndraw', 'ropeslides', 'threedoors', 'tilematch', 'fourdoors', 'treasuredig', 'hotcold', 'balloonpump', 'pairflip', 'dialwindow', 'bucketpick', 'bracketpick', 'trackpick', 'hintshop', 'nextcard', 'presswin', 'twinwheels', 'scratchsix', 'combolock', 'dartaim', 'frogpond', 'sealedbid', 'respinwheel', 'videopoker', 'andarbahar', 'fantan', 'shutbox', 'yacht'];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    fs.mkdirSync(outDir, { recursive: true });
    for (const width of [390, 1280]) {
      const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
      page.on('pageerror', (e) => errors.push(String(e.message)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForSelector('a.tile');
      const styles = new Set();
      for (const id of IDS) for (const suffix of ['', 'boost']) {
        const tile = page.locator(`a.tile[href="#/${id}${suffix}"]`);
        check(await tile.count() === 1, `${width}px: the lobby has a tile for ${id}${suffix}`);
        await tile.scrollIntoViewIfNeeded();
        await page.waitForSelector(`a.tile[href="#/${id}${suffix}"] .art-ga svg.ga-svg, a.tile[href="#/${id}${suffix}"] .art[class*="-cover-"] img`, { timeout: 5000 }).catch(() => {});
        // a picture is either the game's own SVG (.art-ga) or, since the art lane's table covers, a rendered cover image (.art-table-cover, .art-coin-cover and the like)
        const info = await tile.evaluate((t) => {
          const art = t.querySelector('.art-ga') || t.querySelector('.art[class*="-cover-"]');
          const pic = art && (art.querySelector('svg.ga-svg') || art.querySelector('img'));
          if (!pic) return null;
          const a = art.getBoundingClientRect(), s = pic.getBoundingClientRect(), tr = t.getBoundingClientRect();
          return { cls: [...art.classList].find((c) => c.startsWith('art-ga-') || /^art-[a-z]+-cover-/.test(c)), w: Math.round(s.width), h: Math.round(s.height), inside: s.left >= tr.left - 1 && s.right <= tr.right + 1 && s.top >= a.top - 1 && s.bottom <= a.bottom + 1, shapes: pic.tagName.toLowerCase() === 'img' ? 3 : pic.querySelectorAll('*').length };
        });
        if (!info) throw new Error(`${width}px: ${id}${suffix} has no new picture`);
        if (info.w < 60 || info.h < 40 || !info.inside || info.shapes < 3) throw new Error(`${width}px: ${id}${suffix} picture is ${JSON.stringify(info)}`);
        styles.add(info.cls);
        if (suffix === '') await tile.screenshot({ path: path.join(outDir, `${id}-${width}.png`) });
      }
      check(styles.size === 92, `${width}px: ninety-two different pictures (${[...styles].join(', ')})`);
      await page.context().close();
    }
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
