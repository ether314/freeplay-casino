// The Gem Rush machine's readouts after a win: the WIN amount (`.hud-cell.win .win-amount`) and the line-win text (`.win-lines`). The check forces three sevens on the
// middle line (the random source is queued, as tools/playtest/gem-rush-machine.cjs does), waits for the celebration to end, and measures the text of both readouts
// against the pixels behind them (the text is made transparent and the middle of the box is averaged, and a faded element is blended with the panel behind it).
// A readout under its threshold fails: 4.5:1 for text, and the WIN amount is large text (3:1) at its 30 px size.
//
// Usage: node tools/playtest/machine-readouts.cjs [--out=DIR] [--width=390] [--route=slots] [--root=.machine-gem-rush] [--math=/js/games/slots-math.js] [--big=1]     (the screens go to --out, default the system temp folder)
// Run it from the repo root. Needs Playwright with Chromium. About half a minute.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const out = path.resolve(flag('out', path.join(os.tmpdir(), 'freeplay-machine-readouts')));
const width = +flag('width', 390);
const route = flag('route', 'slots');
// the machine's root element: the Gem Rush cabinet by default; a 3D machine has its own (gem3d and vaultrush are `.game.slots`)
const ROOT = flag('root', '.machine-gem-rush');
// the maths module whose strips the forced stops come from: Gem Rush and Gem Rush 3D use slots-math.js, Vault Rush uses holdwin-math.js
const MATH = flag('math', '/js/games/slots-math.js');
// --big forces five sevens on the middle line (a win of ten times the bet or more, which makes the cabinet's big-win state, for 2.2 s)
const big = flag('big', '0') === '1';
// --tier=s or m (with --big=1) measures the WIN amount over the small or medium heap: after the forced big win's card has cleared, the cabinet's heap class is swapped, so the picture is the only difference (art lane, round one hundred and sixty-two item XD); the default l is the big win's own heap
const tier = flag('tier', 'l');
fs.mkdirSync(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parseCss = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  let failures = 0;
  const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'readouts-'));

  // the average colour of the middle of the box, from its screenshot: `hidden` fades the box out (the panel behind it), `text-hidden` makes its text transparent
  async function middle(el, mode) {
    await el.evaluate((e, mode) => { for (const x of [e, ...e.querySelectorAll('*')]) { x.dataset.prevColor = x.style.color; x.dataset.prevOpacity = x.style.opacity; if (mode === 'text-hidden') x.style.color = 'transparent'; } if (mode === 'hidden') e.style.opacity = '0'; }, mode);
    const file = path.join(tmp, `m-${Math.random().toString(36).slice(2)}.png`);
    await el.screenshot({ path: file });
    await el.evaluate((e) => { for (const x of [e, ...e.querySelectorAll('*')]) { x.style.color = x.dataset.prevColor; x.style.opacity = x.dataset.prevOpacity; } });
    const txt = execFileSync('convert', [file, '-gravity', 'center', '-crop', '50%x50%+0+0', '+repage', '-resize', '1x1', 'txt:-'], { encoding: 'utf8' });
    fs.unlinkSync(file);
    const m = txt.match(/\(([\d.]+),([\d.]+),([\d.]+)/);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }

  // gradient-filled text (background-clip: text, as the WIN amount is): its colour is the gradient, so it is measured per pixel. The glyph's own
  // pixels are the ones that differ between a screenshot with the fill and one without it (the glow filter is off for both); each glyph pixel is compared with
  // the glow behind it, and the 5th percentile of those contrasts is the figure (the worst 5 in 100 glyph pixels).
  function pixels(file) {
    const txt = execFileSync('convert', [file, '-depth', '8', 'txt:-'], { encoding: 'utf8' });
    const out = [];
    for (const line of txt.split('\n')) { const m = line.match(/^\d+,\d+: \((\d+),(\d+),(\d+)/); if (m) out.push([+m[1], +m[2], +m[3]]); }
    return out;
  }
  async function gradientMeasure(sel, need) {
    const el = page.locator(sel).first();
    if (!(await el.count())) { check(false, `${sel}: not on the screen`); return; }
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await el.evaluate((e) => { e.dataset.prevStyle = e.getAttribute('style') || ''; e.style.filter = 'none'; });
    const withFill = path.join(tmp, `g-fill-${Math.random().toString(36).slice(2)}.png`);
    await el.screenshot({ path: withFill });
    await el.evaluate((e) => { e.style.webkitTextFillColor = 'transparent'; e.style.webkitTextStrokeColor = 'transparent'; e.style.backgroundImage = 'none'; });
    const glow = path.join(tmp, `g-glow-${Math.random().toString(36).slice(2)}.png`);
    await el.screenshot({ path: glow });
    const shown = await el.evaluate((e) => { e.setAttribute('style', e.dataset.prevStyle); return (e.textContent || '').trim(); });
    const a = pixels(withFill), b = pixels(glow);
    if (a.length !== b.length || !a.length) { check(false, `${sel}: the two screenshots do not match (${a.length} and ${b.length} pixels)`); return; }
    // the glyph body: a pixel counts when it and its eight neighbours all differ between the two screenshots (the anti-aliased edge, where gold and glow mix, is left out)
    const dims = execFileSync('identify', ['-format', '%w %h', withFill], { encoding: 'utf8' }).trim().split(' ').map(Number);
    const [W, H] = dims;
    const glyph = new Uint8Array(W * H);
    for (let i = 0; i < a.length; i++) {
      const d = Math.abs(a[i][0] - b[i][0]) + Math.abs(a[i][1] - b[i][1]) + Math.abs(a[i][2] - b[i][2]);
      if (d > 120) glyph[i] = 1;
    }
    const contrasts = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!glyph[i]) continue;
      let interior = true;
      for (let dy = -1; dy <= 1 && interior; dy++) for (let dx = -1; dx <= 1; dx++) if (!glyph[i + dy * W + dx]) { interior = false; break; }
      if (interior) contrasts.push(ratio(a[i], b[i]));
    }
    if (!contrasts.length) { check(false, `${sel}: no glyph pixels found`); return; }
    contrasts.sort((x, y) => x - y);
    const p5 = contrasts[Math.floor(contrasts.length * 0.05)];
    const med = contrasts[Math.floor(contrasts.length / 2)];
    check(p5 >= need, `${sel} reads "${shown.slice(0, 40)}" (gradient text, per pixel over ${contrasts.length} glyph-body pixels): 5th percentile ${p5.toFixed(2)}:1, median ${med.toFixed(2)}:1 (needs ${need}:1)`);
  }

  async function measure(sel, need) {
    const el = page.locator(sel).first();
    if (!(await el.count())) { check(false, `${sel}: not on the screen`); return; }
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const info = await el.evaluate((e) => { const s = getComputedStyle(e); return { text: s.color, size: parseFloat(s.fontSize), weight: +s.fontWeight, shown: (e.textContent || '').trim() }; });
    const fg0 = parseCss(info.text);
    const bg = await middle(el, 'text-hidden');
    const alpha = await el.evaluate((e) => { let a = 1; for (let x = e; x && x !== document.body; x = x.parentElement) a *= parseFloat(getComputedStyle(x).opacity); return a; });
    let fg = fg0.rgb;
    if (alpha < 0.999) { const under = await middle(el, 'hidden'); if (under) fg = fg0.rgb.map((c, i) => alpha * c + (1 - alpha) * under[i]); }
    const r = ratio(fg, bg);
    check(r >= need, `${sel} reads "${info.shown.slice(0, 50)}": ${r.toFixed(2)}:1 (needs ${need}:1; ${fg0.rgb} on ${bg.map(Math.round)}, ${info.size}px${alpha < 0.999 ? `, faded to ${alpha.toFixed(2)}` : ''})`);
  }

  await page.addInitScript(([b, m]) => { window.__big = b; window.__math = m; }, [big, MATH]);
  await page.goto(base + '#/' + route, { waitUntil: 'load' });
  await page.waitForSelector(`${ROOT} .btn-spin`, { timeout: 15000 });
  // three sevens across the middle line: the random source is queued (js/rng.js), as in gem-rush-machine.cjs
  const stops = await page.evaluate(async () => {
    const m = await import(window.__math);
    const reels = window.__big ? [0, 1, 2, 3, 4] : [0, 1, 2];
    const s = reels.map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'seven') return k; return -1; });
    const queue = [...s, 0, 0];
    const orig = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
    return s;
  });
  check(stops.every((k) => k >= 0), `three sevens can be lined up on the middle line (stops ${stops.join(', ')})`);
  await page.click(`${ROOT} .btn-spin`);
  await page.waitForFunction((root) => { const t = document.querySelector(root + ' .win-lines')?.textContent || ''; return t && !/Spinning/.test(t); }, ROOT, { timeout: 20000 }).catch(() => {});
  // the celebration (the coins fly to the WIN counter and the cell flares) takes a few seconds: measure the settled screen
  if (big) {
    // the big-win banner (the feel lane's overlay, `.bw`, with its rays) covers the WIN cell while it plays, so the readout is measured after it has cleared
    await page.waitForSelector(`${ROOT} .cabinet.big-win`, { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector('.bw'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(500);
    if (tier !== 'l') { await page.evaluate((t) => { const c = document.querySelector('.machine-gem-rush .cabinet'); c.classList.remove('pile-l', 'pile-s', 'pile-m'); c.classList.add('pile-' + t); }, tier); await page.waitForTimeout(300); }
  } else {
    await page.waitForTimeout(6000);
  }
  // the WIN amount counts up after a win: wait until it stops changing, or the two screenshots of it would show different digits
  let last = '', still = 0;
  for (let t = 0; t < 40 && still < 3; t++) {
    const now = await page.evaluate((root) => document.querySelector(root + ' .hud-cell.win .win-amount')?.textContent || '', ROOT);
    still = now === last ? still + 1 : 0;
    last = now;
    await page.waitForTimeout(250);
  }
  const amount = last;
  check(/[1-9]/.test(amount), `the WIN amount is a win after the forced spin (${amount})`);
  if (big) check(await page.evaluate(() => !document.querySelector('.bw')), 'the big-win banner has cleared before the WIN amount is measured');
  await gradientMeasure(`${ROOT} .hud-cell.win .win-amount`, 3);
  await measure(`${ROOT} .win-lines`, 4.5);
  await page.locator(ROOT).screenshot({ path: path.join(out, `machine-${route}-${width}-win.png`) });

  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failures ? `${failures} check(s) failed; screens in ${out}` : `all checks passed; screens in ${out}`);
  process.exitCode = failures ? 1 : 0;
});
