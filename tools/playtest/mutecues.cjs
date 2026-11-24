// Checks that the newer cues obey the sound setting. With sound on, a family loop (Dice Rally), the achievement chime and the
// Hold & Win payout rattle must each reach a clear peak level; with sound off, the same three must stay silent. Each cue is
// measured on its own, with the others faded out first. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/mutecues.cjs   (about 25 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const ON_MIN = 0.05; // with sound on, each cue must reach at least this peak (the chime reads about 0.3, the coin rattle about 0.09)
const OFF_MAX = 0.03; // with sound off, the peak must stay under this (a silent analyser reads 0)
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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const measure = async (sound) => page.evaluate(async (on) => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const peak = async (ms) => {
        let p = 0; const t0 = performance.now();
        while (performance.now() - t0 < ms) { p = Math.max(p, A.getLevel()); await wait(20); }
        return +p.toFixed(3);
      };
      A.setSoundOn(on); // the M key: turns music and sound effects on or off together
      window.__sfxLog = []; // the sound log still records each call with the sound off; nothing is heard
      await wait(400);
      A.setTrack('rally');
      await wait(900);
      const loop = await peak(1200);
      A.setMusic(false);
      await wait(1200); // the music fades out over 0.7 s
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = 'Achievement unlocked: mute check (+0 XP)';
      document.body.appendChild(toast);
      const chime = await peak(800);
      toast.remove();
      await wait(900);
      A.sfx('coins', 16);
      let coins = await peak(800);
      // with sound on, one retry: the rattle is short and its peak has read as low as 0.018 on a busy run
      if (on && coins < 0.05) { await wait(900); A.sfx('coins', 16); coins = await peak(800); }
      await wait(900);
      return { loop, chime, coins, logged: window.__sfxLog.map((c) => c.name) };
    }, sound);
    const on = await measure(true);
    const off = await measure(false);
    report.on = on;
    report.off = off;
    // with sound off, the chime and the coin rattle still reach the sound log (they are called, just not heard)
    const logOk = off.logged.includes('chime') && off.logged.includes('coins');
    report.ok = Object.values(on).slice(0, 3).every((v) => typeof v === 'number' && v >= ON_MIN) && Object.values(off).slice(0, 3).every((v) => typeof v === 'number' && v < OFF_MAX) && logOk;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok || report.errors.length) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
