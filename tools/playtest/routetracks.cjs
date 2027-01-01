// Sweeps the lobby and reports the music loop each route starts (item 177). Each lobby route opens on a fresh page and its track's
// title is read after it starts. Routes on the shared lounge loop ("Velvet Table") are listed, so each can be given a family or a
// recorded reason to stay on it. The Arcade hub and Play money pages are read too, and fail the sweep if they play one of the lobby's
// songs. Reads only: no round is played. Serves the repo on a free port for the run only.
// The signature tunes (Gem Rush, Vault Rush, Gumdrop Falls) belong to their own machines: a route that plays one is listed in
// SIGNATURE_DECIDED with its reason, and any other route or page that plays one fails the sweep (casino-signature-songs-stay-with-their-games).
// A route whose track reads null is re-opened once after a longer wait (RETRY_SETTLE_MS), because a slow route can start its loop late.
// A route still null after that is listed in noTrack and fails the sweep; the routes that needed the retry are listed in retried.
// The Arcade hub, Play money and the lobby's own pages get the same one retry (listed in retried too).
// Usage: node tools/playtest/routetracks.cjs   (about 1 to 2 minutes; ROUTE_JOBS sets how many pages run at once, default 8)
// ROUTE_FORCE_FIRST_NULL=blackjack,arcade forces the first read of those to null, to prove the retry path (see the check in the commit).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const JOBS = Number(process.env.ROUTE_JOBS || 8);
// how long a route whose track read null is given before it is read again (the first read waits 700 ms)
const RETRY_SETTLE_MS = 2100;
// a check of the retry path: ROUTE_FORCE_FIRST_NULL=<ids,...> makes the first read of each listed route or page count as null, so it takes the retry
const FORCED = new Set((process.env.ROUTE_FORCE_FIRST_NULL || '').split(',').filter(Boolean));
const LOUNGE = 'Velvet Table';
// the routes that may stay on the lounge loop, each with its reason (item 177). None now (items 177 to 180 gave every route a loop):
// a route that starts Velvet Table fails the sweep, so a new route must get a family or be added here with its reason.
const DECIDED_LOUNGE = {};
// a Boost plays its base game's loop (item casino-route-songs). A pair that differs is listed with its reason here, never silently:
// Slots draws a random Gem Rush tune each time it opens, so its Boost keeps the Gem Rush loop by design; Rolling Die Boost
// (Rolling Die and its Boost both sit in PUZZLE_ROUTES in js/audio-extra.js, so they share one quiet loop.)
const BOOST_DECIDED = {
  slotsboost: 'base Slots picks a random Gem Rush tune (trackFor), so this Boost keeps Gem Rush',
};
// the titles of the signature tunes (js/audio.js): Gem Rush and its tunes, Vault Rush and its bonus, Gumdrop Falls and its free spins
const SIGNATURE = new Set(['Gem Rush Anthem', 'Gem Rush HD Anthem', 'Crown Rush', 'Jackpot Swing', 'Star Scatter Stomp', 'Velvet Crown', 'Vault Heist', 'Hold and Win', 'Gumdrop Falls', 'Sugar Rush']);
// the routes that may play a signature tune, each with its reason. Gem Rush draws one of its own tunes each time it opens (trackFor).
const SIGNATURE_DECIDED = {
  slots: 'Gem Rush draws one of its own tunes each time it opens',
  slotsboost: "Gem Rush Boost always plays the Gem Rush loop (TRACK_FOR slotsboost: 'gem'); base Slots draws one of five tunes each time it opens",
  gem3d: 'Gem Rush 3D is its own machine',
  girls: 'Pretty Girls is a Gem Rush skin on the same machine',
  gemhd: 'Gem Rush 3D HD is its own machine',
  vaultrush: 'Vault Rush is its own machine',
  vaultboost: "Vault Rush Boost: shares its base game's loop",
  gumdropfalls: 'Gumdrop Falls is its own machine',
  gumdropfallsboost: "Gumdrop Falls Boost: shares its base game's loop",
};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, errors: [], retried: [] };
  try {
    const lobby = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await lobby.goto(base + '#/', { waitUntil: 'load' });
    await lobby.waitForSelector('a.tile', { timeout: 15000 });
    const ids = await lobby.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
    await lobby.close();
    const queue = [...ids];
    // opens a route and reads the loop it started: the first read comes `settle` ms after the hash changes, then up to three more
    // 700 ms apart, and the read stops as soon as a loop is playing
    const readLoop = (page, route, settle) => page.evaluate(async ({ route, settle }) => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      location.hash = '#/' + route;
      // a fresh page has music off and no loop running: turn it on, as tracks.cjs does, then read the loop the route started
      A.setMusic(true);
      let t = null;
      for (let i = 0; i < 4 && !t; i++) { await wait(i === 0 ? settle : 700); t = A.getState().track; }
      return t;
    }, { route, settle });
    // one page per worker: each route is opened by changing the hash (the app's own router), not by loading the page again
    const worker = async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(500);
      while (queue.length) {
        const id = queue.shift();
        try {
          report.routes[id] = FORCED.has(id) ? null : await readLoop(page, id, 700);
          if (report.routes[id] === null) {
            // a slow route can start its loop after the first read: re-open it once, after a longer wait, before it counts as noTrack.
            // Still null after the retry, it stays null and fails the sweep.
            report.retried.push(id);
            await page.evaluate(() => { location.hash = '#/lobby'; });
            await page.waitForTimeout(500);
            report.routes[id] = await readLoop(page, id, RETRY_SETTLE_MS);
          }
        } catch (e) {
          report.errors.push(id + ': ' + e.message.split('\n')[0]);
          report.routes[id] = null;
        }
      }
      await page.close();
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    // the pages that are not games: the lobby's songs (it takes them in turn, so it is opened several times), then each page's
    const menu = await browser.newPage({ viewport: { width: 390, height: 844 } });
    menu.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    await menu.goto(base + '#/', { waitUntil: 'load' });
    await menu.waitForTimeout(500);
    const openAt = (route, settle) => menu.evaluate(async ({ id, settle }) => {
      const A = await import('/js/audio.js');
      location.hash = '#/' + id;
      A.setMusic(true);
      let t = null;
      for (let i = 0; i < 4 && !t; i++) { await new Promise((r) => setTimeout(r, i === 0 ? settle : 700)); t = A.getState().track; }
      return t;
    }, { id: route, settle });
    // a page whose track reads null is opened once more after a longer wait, as a route is (RETRY_SETTLE_MS)
    const open = async (route) => {
      let t = FORCED.has(route) ? null : await openAt(route, 700);
      if (t === null) {
        report.retried.push(route);
        await menu.evaluate(() => { location.hash = '#/lobby'; });
        await menu.waitForTimeout(500);
        t = await openAt(route, RETRY_SETTLE_MS);
      }
      return t;
    };
    const lobbySongs = new Set();
    report.pages = {};
    for (let i = 0; i < 6; i++) {
      lobbySongs.add(await open('lobby'));
      await open('progress');
    }
    for (const id of ['arcade', 'play-money']) report.pages[id] = await open(id);
    await menu.close();
    report.lobbySongs = [...lobbySongs];
    report.pagesOnLobby = Object.keys(report.pages).filter((id) => !report.pages[id] || lobbySongs.has(report.pages[id]));
    const byTrack = {};
    for (const [id, t] of Object.entries(report.routes)) (byTrack[t ?? 'none'] ||= []).push(id);
    report.counts = Object.fromEntries(Object.entries(byTrack).map(([t, list]) => [t, list.length]));
    report.onLounge = (byTrack[LOUNGE] || []).sort();
    report.noTrack = (byTrack.none || []).sort();
    report.undecided = report.onLounge.filter((id) => !(id in DECIDED_LOUNGE));
    report.decidedLounge = Object.keys(DECIDED_LOUNGE).filter((id) => report.onLounge.includes(id));
    // every Boost whose base game is in the lobby must play the base game's loop (unless recorded in BOOST_DECIDED)
    report.boostMismatch = Object.keys(report.routes)
      .filter((id) => id.endsWith('boost') && report.routes[id.slice(0, -5)] !== undefined && !(id in BOOST_DECIDED))
      .filter((id) => report.routes[id] !== report.routes[id.slice(0, -5)])
      .map((id) => `${id} (${report.routes[id]}) != ${id.slice(0, -5)} (${report.routes[id.slice(0, -5)]})`);
    // a signature tune belongs to its own machine: any other route, or the Arcade hub or Play money page, that plays one is a stray
    report.signature = Object.keys(report.routes).filter((id) => SIGNATURE.has(report.routes[id])).sort();
    report.signatureStrays = report.signature.filter((id) => !(id in SIGNATURE_DECIDED));
    report.pagesOnSignature = Object.keys(report.pages).filter((id) => SIGNATURE.has(report.pages[id]));
    // the signature check on its own, so a reader can see it apart from the timing reads above
    report.signatureOk = report.signatureStrays.length === 0 && report.pagesOnSignature.length === 0;
    report.total = ids.length;
    report.forcedFirstNull = [...FORCED].sort();
    report.ok = report.errors.length === 0 && report.noTrack.length === 0 && report.undecided.length === 0 && report.boostMismatch.length === 0 && report.pagesOnLobby.length === 0 && report.signatureOk;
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
