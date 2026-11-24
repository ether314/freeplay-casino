// Checks a sin's seal wins with its own chime (items 83 and 173). On each of the seven sin machines the reel stops are forced
// (a test-only init script feeds randInt the stops, through crypto.getRandomValues) to a grid of three or more seals and no
// line win. A spin of that grid must ring one chime, with the sin's own index (its place in SINS), and no other win sound.
// The stops are found in the page with the real strips and paytable (js/games/slots-math.js), so nothing is hard-coded.
// Every achievement is unlocked before each spin, so no achievement chime (sfx('chime', 4)) is mistaken for a seal.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/sealforce.cjs   (about 40 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const sinsSrc = fs.readFileSync(path.join(ROOT, 'js', 'games', 'sins.js'), 'utf8');
const SIN_IDS = [...sinsSrc.matchAll(/\{ id: '([a-z]+)', name:/g)].map((m) => m[1]);
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { sins: [], errors: [] };
  try {
    if (SIN_IDS.length !== 7) throw new Error(`expected seven sins in js/games/sins.js, found ${SIN_IDS.length}`);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    // a test-only queue: while it has stops, randInt (one 32-bit draw per call, used for each reel's stop) takes them in order
    await page.addInitScript(() => {
      window.__stopQueue = [];
      window.__calls = [];
      const real = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => {
        const q = window.__stopQueue;
        if (q.length && buf instanceof Uint32Array && buf.length === 1) { buf[0] = q.shift(); return buf; }
        return real(buf);
      };
    });
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      A.onSfx((name, arg) => window.__calls.push({ name, arg }));
    });
    for (let i = 0; i < SIN_IDS.length; i++) {
      const id = SIN_IDS[i];
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(900);
      // every achievement is unlocked first, so no achievement toast (and its chime, which is the same chime as a seal's) fires in a spin
      await page.evaluate(async () => {
        const S = await import('/js/store.js');
        const { ACHIEVEMENTS } = await import('/js/features/achievements.js');
        for (const a of ACHIEVEMENTS) S.unlockAchievement(a.id, 0);
        await new Promise((r) => setTimeout(r, 2000));
      });
      const found = await page.evaluate(async () => {
        const M = await import('/js/games/slots-math.js');
        // a fixed sequence of trial stops, so the same grid is found on every run
        let seed = 7;
        const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
        for (let t = 0; t < 400000; t++) {
          const stops = [0, 1, 2, 3, 4].map(() => Math.floor(rnd() * M.STRIP_LENGTH));
          const grid = M.gridAt(stops);
          const seals = grid.flat().filter((s) => s === 'star').length;
          if (seals < 3) continue;
          const res = M.evaluate(grid, 100);
          const wins = res.wins ?? res.lines ?? [];
          if (wins.length && wins.every((w) => w.type === 'scatter')) return { stops, seals, wins: wins.length };
        }
        return null;
      });
      if (!found) {
        report.sins.push({ id, index: i, ok: false, reason: 'no seal-only grid found' });
        continue;
      }
      const calls = await page.evaluate(async (stops) => {
        window.__calls = [];
        window.__stopQueue = stops.slice();
        document.querySelector('.btn-spin').click();
        await new Promise((r) => setTimeout(r, 4500));
        window.__stopQueue = [];
        return window.__calls.filter((c) => /^(chime|win|bonus|big|coins|lose|bust)$/.test(c.name));
      }, found.stops);
      const chimes = calls.filter((c) => c.name === 'chime');
      const ok = chimes.length === 1 && chimes[0].arg === i && calls.length === 1;
      report.sins.push({ id, index: i, seals: found.seals, calls, ok });
    }
    report.ok = report.sins.length === SIN_IDS.length && report.sins.every((s) => s.ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
