// Checks that each sin's seal chime rings its own note. A sin's seal calls sfx('chime', index) with the sin's index (0 to 6,
// js/games/sins.js), and the chime takes its note from the PENTA table in js/audio.js. Each call's first oscillator is the
// bell's fundamental; the seven fundamentals must match the first seven notes of PENTA and all differ. The table is read from
// js/audio.js, so the check follows any change to it. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/sealpitch.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const SEALS = 7; // the seven sins, indices 0 to 6
const TOLERANCE_HZ = 0.5;
const audioSrc = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8');
const penta = audioSrc.match(/const PENTA = \[([^\]]+)\]/);
const PENTA = penta ? penta[1].split(',').map((s) => Number(s.trim())) : [];
const expectedHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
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
    if (PENTA.length < SEALS) throw new Error(`PENTA in js/audio.js has ${PENTA.length} notes; need ${SEALS}`);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    // record the frequency each oscillator is given at its first setValueAtTime (the bell's fundamental is created first)
    await page.addInitScript(() => {
      window.__oscs = [];
      const AC = window.AudioContext || window.webkitAudioContext;
      const proto = AC.prototype;
      const make = proto.createOscillator;
      proto.createOscillator = function () {
        const o = make.call(this);
        const p = o.frequency;
        const set = p.setValueAtTime.bind(p);
        o.__f = null;
        p.setValueAtTime = (v, t) => { if (o.__f === null) o.__f = v; return set(v, t); };
        window.__oscs.push(o);
        return o;
      };
    });
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    const calls = await page.evaluate(async (n) => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      A.setSoundOn(true);
      await wait(400);
      A.sfx('click'); // starts the audio context if it is still asleep
      await wait(100);
      const out = [];
      for (let i = 0; i < n; i++) {
        window.__oscs = [];
        A.sfx('chime', i);
        const first = window.__oscs[0];
        out.push({ index: i, oscillators: window.__oscs.length, hz: first ? first.__f : null });
      }
      return out;
    }, SEALS);
    const rows = calls.map((c) => {
      const midi = PENTA[c.index];
      const want = expectedHz(midi);
      return { ...c, midi, want: +want.toFixed(2), ok: c.hz !== null && Math.abs(c.hz - want) < TOLERANCE_HZ && c.oscillators === 3 };
    });
    const distinct = new Set(rows.map((r) => r.midi)).size === SEALS;
    report.rows = rows;
    report.distinct = distinct;
    report.ok = distinct && rows.every((r) => r.ok) && report.errors.length === 0;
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
