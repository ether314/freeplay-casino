// Sweeps the lobby and reports the music loop each route starts (item 177). Each lobby route opens on a fresh page and its track's
// title is read after it starts. Routes on the shared lounge loop ("Velvet Table") are listed, so each can be given a family or a
// recorded reason to stay on it. Reads only: no round is played. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/routetracks.cjs   (about 1 to 2 minutes; ROUTE_JOBS sets how many pages run at once, default 8)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const JOBS = Number(process.env.ROUTE_JOBS || 8);
const LOUNGE = 'Velvet Table';
// the routes that may stay on the lounge loop, each with its reason (item 177). None now (items 177 to 180 gave every route a loop):
// a route that starts Velvet Table fails the sweep, so a new route must get a family or be added here with its reason.
const DECIDED_LOUNGE = {};
// a Boost plays its base game's loop (item casino-route-songs). A pair that differs is listed with its reason here, never silently:
// Slots draws a random Gem Rush tune each time it opens, so its Boost keeps the Gem Rush loop by design; Rolling Die Boost
// is set by the world-track list in js/audio-extra.js (Quiet Tiles), a recorded open question.
const BOOST_DECIDED = {
  slotsboost: 'base Slots picks a random Gem Rush tune (trackFor), so this Boost keeps Gem Rush',
  rollingdieboost: 'world-track list in js/audio-extra.js sets Quiet Tiles; open question, see the build log',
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
  const report = { routes: {}, errors: [] };
  try {
    const lobby = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await lobby.goto(base + '#/', { waitUntil: 'load' });
    await lobby.waitForSelector('a.tile', { timeout: 15000 });
    const ids = await lobby.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
    await lobby.close();
    const queue = [...ids];
    // one page per worker: each route is opened by changing the hash (the app's own router), not by loading the page again
    const worker = async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(500);
      while (queue.length) {
        const id = queue.shift();
        try {
          report.routes[id] = await page.evaluate(async (route) => {
            const A = await import('/js/audio.js');
            const wait = (ms) => new Promise((r) => setTimeout(r, ms));
            location.hash = '#/' + route;
            // a fresh page has music off and no loop running: turn it on, as tracks.cjs does, then read the loop the route started
            A.setMusic(true);
            await wait(700);
            return A.getState().track;
          }, id);
        } catch (e) {
          report.errors.push(id + ': ' + e.message.split('\n')[0]);
          report.routes[id] = null;
        }
      }
      await page.close();
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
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
    report.total = ids.length;
    report.ok = report.errors.length === 0 && report.noTrack.length === 0 && report.undecided.length === 0 && report.boostMismatch.length === 0;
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
