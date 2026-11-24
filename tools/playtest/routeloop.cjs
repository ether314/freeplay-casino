// Reports the music loop each route plays. A game route that plays the lobby loop ("Lobby Groove") by mistake has a missing
// TRACK_FOR entry, so the sweep lists those routes. Each route opens in a fresh page; one click starts the audio, as a player's
// first press would, and the route's track is read from the audio module. Serves the repo on a free port for the run only.
// Usage: GAMES=all node tools/playtest/routeloop.cjs     or     GAMES=dice,slots node tools/playtest/routeloop.cjs
//   SMOKE_JOBS=6  routes at once (default 6);  INTENDED=lobby,progress  routes allowed to play the lobby loop
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const LOBBY_LOOP = 'Lobby Groove';
const INTENDED = new Set((process.env.INTENDED || 'lobby').split(',').filter(Boolean));
const JOBS = Math.max(1, Number(process.env.SMOKE_JOBS) || 6);
const GAMES = (process.env.GAMES || '').split(',').filter(Boolean);
if (!GAMES.length) {
  console.error('Set GAMES to a list of route ids, or GAMES=all');
  process.exit(2);
}
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

async function lobbyIds(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  await page.close();
  return ids;
}

async function trackOf(browser, base, id) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    await page.mouse.click(640, 450); // the first press starts the audio, as it would for a player
    await page.waitForTimeout(300);
    await page.evaluate(async () => (await import('/js/audio.js')).setMusic(true));
    await page.waitForTimeout(1500);
    return await page.evaluate(async () => (await import('/js/audio.js')).getState().track);
  } catch (e) {
    return 'error: ' + e.message.split('\n')[0];
  } finally {
    await page.close();
  }
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ids = GAMES.length === 1 && GAMES[0] === 'all' ? await lobbyIds(browser, base) : GAMES;
    const queue = [...ids];
    const tracks = {};
    const worker = async () => {
      while (queue.length) {
        const id = queue.shift();
        tracks[id] = await trackOf(browser, base, id);
      }
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    const lobbyLoop = Object.entries(tracks).filter(([id, t]) => t === LOBBY_LOOP && !INTENDED.has(id)).map(([id]) => id);
    const errors = Object.entries(tracks).filter(([, t]) => String(t).startsWith('error:')).map(([id, t]) => `${id}: ${t}`);
    const byLoop = {};
    for (const [id, t] of Object.entries(tracks)) (byLoop[t] = byLoop[t] || []).push(id);
    console.log(JSON.stringify({ routes: ids.length, lobbyLoopByMistake: lobbyLoop, errors, loops: Object.fromEntries(Object.entries(byLoop).map(([k, v]) => [k, v.length])) }, null, 1));
    if (lobbyLoop.length || errors.length) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
