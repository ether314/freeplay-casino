// Layout fingerprints: a tiny stored picture of every route at phone width, so a change that quietly moves another lane's screen shows up in the next run.
//
// For each route (and the lobby every 3,000 px of its length) the page is loaded cold in a 390 x 844 browser with Math.random seeded, the ambient dust hidden and CSS animations
// finished or cancelled, then the viewport is screenshot, turned to grayscale and averaged down to 8 x 16 cells of one byte each (256 hex characters; no image is stored). The page's
// scroll height is stored too, because a line wrapping or a panel changing size moves it. `--check` loads every route again and reports the ones whose picture or height moved by
// more than that route's tolerance: three times how far the route's own picture drifted between three separate loads at `--update` (animated canvases drift, DOM tables do not), and never under a floor.
// What it can see (measured, see docs/lanes/art.md): a route's backdrop gone (1.2 to 1.7% on the felt tables), a panel or button row moved by 30 px, a page that grew or shrank by
// 6 px or more. What it cannot see: a text colour, a 6 px nudge of one button that leaves the page height alone, anything inside the first screen's 49 x 53 px blocks that averages out.
//
// Usage: node tools/assets/fingerprint.cjs --update [routeId ...]     rewrite tools/assets/fingerprints.json (all routes, or just those named; the id - is the lobby)
//        node tools/assets/fingerprint.cjs --check  [routeId ...] [--json]     compare; exit code 1 and a list of the routes that moved, most changed first
//        --jobs=3  routes loaded at once      --file=<path>  a different fingerprints file
// What it tells you: that something on that route looks different from the last time someone ran --update. It cannot say the change is wrong. Look at the route
// (`node tools/assets/shot.cjs /tmp/s 390 844 <id>`), and if the change is intended, run --update for it and commit fingerprints.json with your change. Run from the repo root.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const update = args.includes('--update');
const check = args.includes('--check');
const asJson = args.includes('--json');
const jobs = +flag('jobs', 3);
const file = path.resolve(flag('file', path.join(__dirname, 'fingerprints.json')));
const given = args.filter((a) => !a.startsWith('--'));
if (update === check) { console.error('Usage: node tools/assets/fingerprint.cjs --update|--check [--jobs=3] [--json] [routeId ...]'); process.exit(2); }

const W = 390, H = 844, COLS = 8, ROWS = 16;
const LOBBY_SCROLLS = Array.from({ length: 16 }, (_, i) => i * 3000); // the lobby is about 46,000 px tall at 390 px and every lane's tiles are in it; a position past its end repeats the bottom
const DRIFT_FACTOR = 3; // a route may differ from its baseline by this many times the drift it showed between its own three baseline loads
const MIN_MEAN = 0.006, MIN_CELL = 0.08, MIN_HEIGHT = 6; // floors for the tolerances: fractions of the 0 to 255 range, and pixels. A page that drifts more than this on its own gets a larger one at --update

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// a fixed random sequence, so a game that deals or scatters at load does it the same way every run
const seed = () => {
  let a = 0x9e3779b9;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};

// 8 x 16 grayscale cells of one byte, as hex: the mean of each 49 x 53 px block of the screenshot
function hash(png) {
  const r = spawnSync('convert', ['png:-', '-colorspace', 'Gray', '-filter', 'Box', '-resize', `${COLS}x${ROWS}!`, '-depth', '8', 'gray:-'], { input: png, maxBuffer: 1 << 20 });
  if (r.status !== 0 || r.stdout.length !== COLS * ROWS) throw new Error('convert failed: ' + (r.stderr || '').toString().slice(0, 200));
  return [...r.stdout].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const dist = (a, b) => {
  const x = Buffer.from(a, 'hex'), y = Buffer.from(b, 'hex');
  let sum = 0, max = 0;
  for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); sum += d; if (d > max) max = d; }
  return { mean: sum / x.length / 255, cell: max / 255 };
};

async function snap(page, id, n) {
  // the lobby: each scroll position is its own picture; every other route: the first screen
  const out = [];
  const positions = id === '' ? LOBBY_SCROLLS : [0];
  for (const y of positions) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(250);
    const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    out.push(hash(png));
  }
  const sh = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0));
  return { hashes: out, sh };
}

async function measure(browser, base, id, takes) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  try {
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.addStyleTag({ content: '.ambient { display: none !important; }' });
    const shots = [];
    for (let i = 0; i < takes; i++) { if (i) await page.waitForTimeout(1000); shots.push(await snap(page, id, i)); }
    return { shots, errors };
  } finally { await ctx.close(); }
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = given.map((a) => (a === '-' ? '' : a));
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const key = (id) => id || '-';
  const loads = update ? 3 : 1; // separate page loads per route: --update measures how far the picture drifts between them
  const results = new Map();
  let next = 0;
  const worker = async () => {
    while (next < routes.length) {
      const id = routes[next++];
      try {
        const runs = [];
        for (let i = 0; i < loads; i++) runs.push(await measure(browser, base, id, 1));
        results.set(id, { runs, shots: runs[0].shots });
      } catch (e) { results.set(id, { failed: String(e).slice(0, 200) }); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, routes.length) }, worker));
  await browser.close();
  server.close();

  const failedLoads = routes.filter((id) => results.get(id).failed);
  for (const id of failedLoads) console.error(`could not measure ${key(id)}: ${results.get(id).failed}`);

  let store = { meta: {}, routes: {} };
  try { store = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (check) { console.error(`no fingerprints at ${file}: run --update first`); process.exit(2); } }

  if (update) {
    const meta = { width: W, height: H, grid: `${COLS}x${ROWS}x8bit`, driftFactor: DRIFT_FACTOR, lobbyScrolls: LOBBY_SCROLLS };
    if (given.length && JSON.stringify(store.meta) !== JSON.stringify(meta) && Object.keys(store.routes).length) { console.error('the stored fingerprints were made with other settings: run --update with no route ids'); process.exit(2); }
    if (!given.length) store.routes = {};
    store.meta = meta;
    for (const id of routes) {
      const r = results.get(id);
      if (r.failed) continue;
      const a = r.runs[0].shots[0];
      // how far this route drifted from itself across separate loads, worst picture and worst load: the check allows three times that (twice for one block), and never less than the floors
      let mean = 0, cell = 0, dsh = 0;
      for (const other of r.runs.slice(1)) {
        const b = other.shots[0];
        a.hashes.forEach((h, i) => { const d = dist(h, b.hashes[i]); mean = Math.max(mean, d.mean); cell = Math.max(cell, d.cell); });
        dsh = Math.max(dsh, Math.abs(a.sh - b.sh));
      }
      // the drift itself is stored, and --check turns it into limits (DRIFT_FACTOR times it, never under the floors), so the factor can change without a new baseline
      store.routes[key(id)] = { h: a.hashes.join(' '), sh: a.sh, dm: +mean.toFixed(4), dc: +cell.toFixed(3), ds: dsh };
    }
    const keys = Object.keys(store.routes).sort((x, y) => (x === '-' ? -1 : y === '-' ? 1 : x.localeCompare(y)));
    const lines = keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(store.routes[k])}`);
    fs.writeFileSync(file, `{\n"meta": ${JSON.stringify(store.meta)},\n"routes": {\n${lines.join(',\n')}\n}\n}\n`);
    console.log(`wrote ${keys.length} fingerprints to ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)${failedLoads.length ? `; ${failedLoads.length} could not be measured` : ''}`);
    process.exit(failedLoads.length ? 1 : 0);
  }

  // --check
  const moved = [];
  const fresh = [];
  const all = []; // every route's distances, moved or not, for tuning the tolerances (--json)
  for (const id of routes) {
    const r = results.get(id);
    if (r.failed) continue;
    const fp = store.routes[key(id)];
    if (!fp) { fresh.push(key(id)); continue; }
    const stored = fp.h.split(' ');
    const now = r.shots[0];
    let mean = 0, cell = 0;
    now.hashes.forEach((h, i) => { const d = dist(h, stored[i]); mean = Math.max(mean, d.mean); cell = Math.max(cell, d.cell); });
    const dh = now.sh - fp.sh;
    fp.tolMean = Math.max(MIN_MEAN, DRIFT_FACTOR * fp.dm);
    fp.tolCell = Math.min(1, Math.max(MIN_CELL, DRIFT_FACTOR * fp.dc));
    fp.tolSh = Math.max(MIN_HEIGHT, DRIFT_FACTOR * fp.ds);
    const why = [];
    if (mean > fp.tolMean) why.push(`picture ${(mean * 100).toFixed(2)}% (limit ${(fp.tolMean * 100).toFixed(2)}%)`);
    if (cell > fp.tolCell) why.push(`one block moved ${(cell * 100).toFixed(0)}% (limit ${(fp.tolCell * 100).toFixed(0)}%)`);
    if (Math.abs(dh) > fp.tolSh) why.push(`page height ${dh > 0 ? '+' : ''}${dh} px (limit ${fp.tolSh})`);
    all.push({ route: key(id), mean: +mean.toFixed(4), cell: +cell.toFixed(3), dh });
    if (why.length) moved.push({ route: key(id), mean, cell, dh, why });
  }
  const gone = given.length ? [] : Object.keys(store.routes).filter((k) => !routes.includes(k === '-' ? '' : k));
  moved.sort((x, y) => y.mean - x.mean);
  if (asJson) console.log(JSON.stringify({ moved, fresh, gone, failedLoads: failedLoads.map(key), all }));
  else {
    for (const m of moved) console.log(`MOVED  ${m.route.padEnd(18)} ${m.why.join('; ')}`);
    // --why (art lane, round fifty item 3): the commits since the fingerprints file last changed that touched the shared shell
    // (css, js, index.html, assets), so a moved route's change can be traced to a commit. A reading aid: it cannot say which commit moved which route.
    if (args.includes('--why') && moved.length) {
      const cp = require('child_process');
      const base = cp.execFileSync('git', ['log', '-1', '--format=%H', '--', 'tools/assets/fingerprints.json'], { encoding: 'utf8' }).trim();
      const log = base ? cp.execFileSync('git', ['log', '--format=%h %s', `${base}..HEAD`, '--', 'css', 'js', 'index.html', 'assets'], { encoding: 'utf8' }).trim() : '';
      console.log(`--why: ${log ? log.split('\n').length : 0} commit(s) touch the shared shell since the fingerprints were last updated (${base ? base.slice(0, 8) : 'no baseline'}):`);
      for (const line of log.split('\n').slice(0, 40)) if (line) console.log(`  ${line.slice(0, 150)}`);
    }
    for (const f of fresh) console.log(`NEW    ${f.padEnd(18)} not in fingerprints.json (run --update)`);
    for (const g of gone) console.log(`GONE   ${g.padEnd(18)} in fingerprints.json but no longer linked from the lobby`);
    console.log(moved.length + fresh.length + gone.length + failedLoads.length === 0
      ? `all ${routes.length} route(s) match their fingerprints`
      : `${moved.length} moved, ${fresh.length} new, ${gone.length} gone, ${failedLoads.length} not measured, of ${routes.length} route(s)`);
  }
  process.exit(moved.length + fresh.length + gone.length + failedLoads.length ? 1 : 0);
});
