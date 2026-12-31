// Checks a Sound setting holds across open tabs: two pages of the same site share the saved settings. The first tab turns music off
// and the second tab (which holds the song) must stop it and show the switch off, with no reload; then a volume change carries over,
// and music turned back on in the first tab plays there and the second tab says so. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/sound-sync.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const a = await context.newPage();
    const b = await context.newPage();
    for (const p of [a, b]) {
      p.on('pageerror', (e) => report.errors.push(e.message));
      await p.goto(base + '#/lobby', { waitUntil: 'load' });
    }
    // each tab gets a press, so both have the audio context; the later press makes tab b the one that sings
    await a.mouse.click(5, 5);
    await b.mouse.click(5, 5);
    await a.waitForTimeout(800);
    const state = (p) => p.evaluate(async () => {
      const m = await import('/js/audio.js');
      const box = document.querySelector('.snd-panel input[type=checkbox]');
      return { music: m.getState().music, vol: Math.round(m.getState().vol * 100), elsewhere: m.getState().elsewhere, songs: m.trackState().length, shownMusic: box ? box.checked : null };
    });
    report.bBefore = await state(b);
    await a.evaluate(async () => (await import('/js/audio.js')).setMusic(false));
    await b.waitForTimeout(700);
    report.bAfterMusicOff = await state(b);
    await a.evaluate(async () => (await import('/js/audio.js')).setVolume(0.3));
    await b.waitForTimeout(400);
    report.bAfterVolume = await state(b);
    // record every song start in tab b from the moment tab a turns music on: tab b must never start one there
    await b.evaluate(() => { window.__songLog = []; });
    await a.evaluate(async () => (await import('/js/audio.js')).setMusic(true));
    await b.waitForTimeout(900);
    report.bAfterMusicOn = await state(b);
    report.aAfterMusicOn = await state(a);
    report.bStartsAfterMusicOn = await b.evaluate(() => window.__songLog.filter((e) => e.ev === 'start').length);
    const r = report;
    r.ok = r.bBefore.songs === 1 && r.bAfterMusicOff.music === false && r.bAfterMusicOff.songs === 0 && r.bAfterMusicOff.shownMusic === false
      && r.bAfterVolume.vol === 30 && r.bAfterMusicOn.elsewhere === true && r.bAfterMusicOn.songs === 0 && r.aAfterMusicOn.songs === 1
      && r.bStartsAfterMusicOn === 0 && r.errors.length === 0;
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
