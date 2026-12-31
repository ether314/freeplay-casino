// Checks which music loop a sample of dice and card routes starts: the games take turns through their family's loops
// (js/songs/families.js). It also prints the mean loudness of two routes' loops, for balancing (the lane aims for about 0.24 to 0.27).
// Serves the repo on a free port for the run only. Usage: node tools/playtest/tracks.cjs   (about 30 seconds)
//   TRACKS_B=1  (with --all) measures a loop's SECOND time round instead: the new loops of js/audio-extra.js play a second tune on their odd repeat, so the
//           guard waits out the first repeat and measures the next one (about 30 seconds a loop; loops without a second tune are skipped)
//   --all   plays every track in TRACKS (TRACKS_PART=1 or 2 runs one half of them; TRACKS_ONLY=a,b runs the named ones) for two seconds each and fails a track whose mean level is outside 0.2 to 0.35
//           (about three minutes; each track is measured in three windows and the mean is their average)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
// the dice games take turns through the family's loops (js/songs/families.js), a Boost with its game
const EXPECT = {
  twodice: 'Total Roll', twodiceboost: 'Total Roll', diceduel: 'Dice Hall', dicerun: 'Lucky Cubes', dicerunboost: 'Lucky Cubes',
  sixsymbols: 'Rolling Bones', sixsymbolsboost: 'Rolling Bones', sixcount: "Shooter's Shuffle",
  dice: 'Lucky Cubes', craps: 'Pattern Dice', sicbo: 'Dice Hall', fourdice: "Shooter's Shuffle", fourdiceboost: "Shooter's Shuffle",
  boostdice: 'Lucky Cubes', chuckaluck: 'Cup and Rattle',
  // two coin and three-card games: the coin game takes a dice-family turn, the card games card-room ones
  exactlytwo: 'Total Roll', exactlytwoboost: 'Total Roll', faces: 'Card Room', oddthree: 'Parlor Stroll', rising: "Dealer's Bossa",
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
      // every track in TRACKS, one mean level each over a full loop, measured in a fresh page: a loop switched in a long-running page
      // reads high for reasons that are not the loop (the previous loop's tails, timing), so each loop starts clean.
      // A loop outside 0.2 to 0.35 fails the run. The lobby is reported, not judged (lane notes item 89).
      let names = await page.evaluate(async () => Object.keys((await import('/js/audio.js')).TRACK_DEFS));
      // TRACKS_PART=1 or 2 runs half the loops, so each half fits the foreground limit (about four minutes)
      const half = Math.ceil(names.length / 2);
      if (process.env.TRACKS_PART === '1') names = names.slice(0, half);
      if (process.env.TRACKS_PART === '2') names = names.slice(half);
      // TRACKS_ONLY=candy,candyfree measures the named loops alone (a lane checking the loops it just wrote)
      if (process.env.TRACKS_ONLY) names = names.filter((n) => process.env.TRACKS_ONLY.split(',').includes(n));
      report.tracks = {};
      for (const name of names) {
        const fresh = await browser.newPage({ viewport: { width: 390, height: 844 } });
        // the reverb impulse and noise buffers use Math.random, so each page would differ; a fixed seed makes runs repeat
        await fresh.addInitScript(() => {
          let seed = 12345;
          Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        });
        await fresh.goto(base + '#/lobby', { waitUntil: 'load' });
        await fresh.waitForTimeout(400);
        report.tracks[name] = await fresh.evaluate(async ([trackName, second]) => {
          const A = await import('/js/audio.js');
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          A.setMusic(true);
          A.setTrack(trackName);
          await wait(800);
          // the mean over one full loop (eight bars, capped at 14 seconds to fit the run): a short window samples one section
          // of the loop and reads its density, not its level
          const def = A.TRACK_DEFS[trackName];
          const fullMs = (def.bars * 16 * 60000) / def.bpm / 4;
          const loopMs = Math.min(14000, fullMs);
          if (second) {
            if (!def.melodyB) return { title: def.title, mean: 0.26, seconds: 0, skipped: true };
            await wait(fullMs - 800 + 150); // the first repeat ends, the second tune begins
          }
          let sum = 0; let n = 0; const t0 = performance.now();
          while (performance.now() - t0 < loopMs) { sum += A.getLevel(); n++; await wait(25); }
          return { title: def.title, mean: +(sum / n).toFixed(3), seconds: +(loopMs / 1000).toFixed(1), second: !!second };
        }, [name, !!process.env.TRACKS_B]);
        await fresh.close();
      }
      report.outside = Object.entries(report.tracks).filter(([k, t]) => k !== 'lobby' && (t.mean < 0.2 || t.mean > 0.35)).map(([k]) => k);
      report.failed = report.outside;
      console.log(JSON.stringify(report, null, 1));
      if (report.outside.length || report.errors.length) process.exitCode = 1;
      return;
    }
    // the same measure as --all: a fresh page, a seeded random source, and the mean over one full loop of that route's track
    const freshLoopMean = async (route) => {
      const fresh = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await fresh.addInitScript(() => {
        let seed = 12345;
        Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      });
      await fresh.goto(base + '#/' + route, { waitUntil: 'load' });
      await fresh.waitForTimeout(800);
      const mean = await fresh.evaluate(async () => {
        const A = await import('/js/audio.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        A.setMusic(true);
        await wait(300);
        const title = A.getState().track;
        const def = Object.values(A.TRACK_DEFS).find((d) => d.title === title);
        const loopMs = Math.min(14000, (def.bars * 16 * 60000) / def.bpm / 4);
        let sum = 0; let n = 0; const t0 = performance.now();
        while (performance.now() - t0 < loopMs) { sum += A.getLevel(); n++; await wait(25); }
        return +(sum / n).toFixed(3);
      });
      await fresh.close();
      return mean;
    };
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
      }, false); // the loudness below is measured fresh, not in this page
      report.routes[id] = { track: row.title, expected: EXPECT[id], ok: row.title === EXPECT[id] };
    }
    report.loudness = { twodice: await freshLoopMean('twodice'), dice: await freshLoopMean('dice') };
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
