// Measures each sound effect's peak level with the music off: each effect in the SFX table is fired once, and the peak of the level
// meter (getLevel) is kept for 800 ms after it. An effect that saturates the meter (peak 0.9 or more) is too loud; one that barely
// registers (under 0.02) is too quiet to hear. LEVELS_ONLY=a,b measures only the named effects. Serves the repo on a free port for the run only. Usage: node tools/playtest/sfxlevels.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const audio = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8');
const start = audio.indexOf('const SFX = {');
const end = audio.indexOf('\n};', start);
const NAMES = [...audio.slice(start, end).matchAll(/^  ([a-zA-Z_]+)\(/gm)].map((m) => m[1]);
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { peaks: {}, tooLoud: [], tooQuiet: [], errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    // a fixed random source (as tracks.cjs does): the noise in some effects (the bust) is random, and its peak moved across the limit
    await page.addInitScript(() => {
      let seed = 12345;
      Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    report.peaks = await page.evaluate(async ([names, only]) => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      A.setMusic(false);
      A.setSoundOn(true);
      await wait(400);
      const out = {};
      // every effect in the engine's table, the second bank (js/audio-extra.js) and the slot worlds' sounds included
      // the meter reads a short window of the output when it is sampled, so a sharp transient (a kick) reads high or low by when it was caught: gfbomb, whose
      // true peak is 0.59 (gumdropfalls-sounds.cjs), read 0.45 to 0.98 on the same code. One reading is not trusted over the limit: an effect over it is
      // played twice more and the lowest of the three stands, so only an effect that is loud every time is flagged
      const measure = async (name) => {
        await wait(600); // silence between effects
        A.stopSfx(); // one effect at a time: the last one's tail must not have a lower priority effect dropped
        // a long effect leaves a tail (its reverb) that the next effect's window would measure as its own: wait for quiet, up to two seconds
        for (let q = 0; q < 40 && A.getLevel() > 0.012; q++) await wait(50);
        A.sfx(name);
        let peak = 0; const t0 = performance.now();
        while (performance.now() - t0 < 800) { peak = Math.max(peak, A.getLevel()); await wait(15); }
        return +peak.toFixed(3);
      };
      // every effect in the engine's table, the second bank (js/audio-extra.js) and the slot worlds' sounds included
      for (const name of names || A.sfxNames()) {
        if (only && !only.includes(name)) continue;
        let peak = await measure(name);
        if (peak >= 0.9) {
          peak = Math.min(peak, await measure(name), await measure(name));
        }
        out[name] = peak;
      }
      return out;
    }, [null, process.env.LEVELS_ONLY ? process.env.LEVELS_ONLY.split(',') : null]);
    for (const [name, peak] of Object.entries(report.peaks)) {
      if (peak >= 0.9) report.tooLoud.push(`${name} ${peak}`);
      if (peak < 0.02) report.tooQuiet.push(`${name} ${peak}`);
    }
    report.ok = report.tooLoud.length === 0 && report.tooQuiet.length === 0 && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
