// Checks which music loop each dice route starts. The two-dice, three-dice and six-symbol rolls play Dice Rally; the other dice
// games keep Dice Hall. It also prints the mean loudness of the two loops, for balancing (the lane aims for about 0.24 to 0.27).
// Serves the repo on a free port for the run only. Usage: node tools/playtest/tracks.cjs   (about 30 seconds)
//   --all   plays every track in TRACKS for two seconds each and fails a track whose mean level is outside 0.2 to 0.35
//           (about three minutes; each track is measured in three windows and the mean is their average)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const EXPECT = {
  twodice: 'Dice Rally', twodiceboost: 'Dice Rally', diceduel: 'Dice Rally', dicerun: 'Dice Rally', dicerunboost: 'Dice Rally',
  sixsymbols: 'Dice Rally', sixsymbolsboost: 'Dice Rally', sixcount: 'Dice Rally',
  dice: 'Dice Hall', craps: 'Dice Hall', sicbo: 'Dice Hall', fourdice: 'Dice Hall', fourdiceboost: 'Dice Hall',
  boostdice: 'Dice Hall', chuckaluck: 'Dice Hall',
  // the three-coin and three-card games carry dice-like names, so they play the coin and card loops
  exactlytwo: 'Heads or Tails', exactlytwoboost: 'Heads or Tails', faces: 'Card Room', oddthree: 'Card Room', rising: 'Card Room',
};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  // the autoplay flag lets the music start without a click, so the check can read the track the route starts
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, loudness: {}, errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      A.setMusic(true);
    });
    if (process.argv.includes('--all')) {
      // every track in TRACKS, one mean level each; a track outside 0.2 to 0.35 fails the run
      report.tracks = await page.evaluate(async () => {
        const A = await import('/js/audio.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const out = {};
        A.setMusic(true);
        for (const [name, def] of Object.entries(A.TRACK_DEFS)) {
          A.setTrack(name);
          await wait(800);
          // three 2-second windows, because one window reads noisily (the mean is their average)
          const windows = [];
          for (let w = 0; w < 3; w++) {
            let sum = 0; let n = 0; const t0 = performance.now();
            while (performance.now() - t0 < 2000) { sum += A.getLevel(); n++; await wait(25); }
            windows.push(sum / n);
          }
          const mean = windows.reduce((a, b) => a + b, 0) / windows.length;
          out[name] = { title: def.title, mean: +mean.toFixed(3), windows: windows.map((m) => +m.toFixed(3)) };
        }
        A.setMusic(false);
        return out;
      });
      // the lobby is the reference track (lane notes item 6 decided against changing its gain), so it is reported but not judged
      report.outside = Object.entries(report.tracks).filter(([k, t]) => k !== 'lobby' && (t.mean < 0.2 || t.mean > 0.35)).map(([k]) => k);
      report.failed = report.outside;
      console.log(JSON.stringify(report, null, 1));
      if (report.outside.length || report.errors.length) process.exitCode = 1;
      return;
    }
    for (const id of Object.keys(EXPECT)) {
      await page.evaluate((hash) => { location.hash = hash; }, '#/' + id);
      await page.waitForTimeout(1500);
      const row = await page.evaluate(async (wantsLoudness) => {
        const A = await import('/js/audio.js');
        const title = A.getState().track;
        let mean = null;
        if (wantsLoudness) {
          let sum = 0; let n = 0; const t0 = performance.now();
          while (performance.now() - t0 < 3000) { sum += A.getLevel(); n++; await new Promise((r) => setTimeout(r, 25)); }
          mean = +(sum / n).toFixed(3);
        }
        return { title, mean };
      }, id === 'twodice' || id === 'dice');
      report.routes[id] = { track: row.title, expected: EXPECT[id], ok: row.title === EXPECT[id] };
      if (id === 'twodice') report.loudness['Dice Rally'] = row.mean;
      if (id === 'dice') report.loudness['Dice Hall'] = row.mean;
    }
    report.failed = Object.entries(report.routes).filter(([, r]) => !r.ok).map(([id]) => id);
    console.log(JSON.stringify(report, null, 1));
    if (report.failed.length || report.errors.length) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
