// The lobby hero's diamond and coin, measured as they are seen (art lane, rounds 254 items XC5 and XA5; the measurement behind
// WK5). The hero is rendered at a fixed pose (t = 2.5 s: js/hero3d.js is served with its frame time frozen). The composite
// (the hero element's screenshot, over the card) is taken three times: all three models, the diamond left out, and the coin
// left out. Each stone's footprint is the difference between two composites. This prints, for the diamond, how many pixels
// it covers, the luminance mean and spread over them (the standard deviation), and the colour at its centre; and for the
// coin, its pixel count and luminance mean. Nothing is saved.
//
// The diamond is a translucent white (about 0.6 alpha at its body), so it is judged over the card, not by its canvas colour.
// On phones the hero is faded (css/scene.css, the 420 px container rule, opacity 0.55); the printed opacity says so. A neutral
// centre is one whose red, green and blue sit within 8 levels of each other.
//
// Usage (from the repo root): node tools/playtest/hero-diamond.cjs
//   GLB=/path/gem-diamond.glb    serve this diamond GLB instead of the committed one (a trial; the repo is not changed)
//   EXPO=1.2                     set the hero's tone-mapping exposure for this run (a trial)
//   LIGHT=2.0 LIGHT_POS=-4,3,-2  add a second directional light of this intensity from this place (a trial)
//   GLOW=0.3                    set the diamond's glow under 600 px for this run (a trial; the committed value is 0.6)
//   RUBYGLOW=0.9                set the ruby's red emissive intensity for this run (a trial; the committed value is 0.6)
//   MODEL=ruby                  measure the ruby instead (art lane, round 255, item YA5): its diameter in CSS px (from its area, and the
//                               box of its core), and its mean colour distance from the card, over the card alone (the coin and the
//                               diamond left out of the frame that counts it).
//   WIDTHS=390x844x2,1280x800x1  the viewports to measure (width x height x device pixel ratio)
//   SAVE=/path/to/dir            with MODEL=ruby, also save the three composites there as PNG (for a look at the footprint)
// Exits 0 when the diamond's and the coin's footprints are found at every width, 1 when they are not.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// The served copy of js/hero3d.js. The frame time is frozen at window.__heroT; EXPO sets the exposure; LIGHT adds a second
// directional light; window.__hide ('diamond' or 'coin') leaves that model out of the frame; window.__rendered counts frames,
// so the measure waits for two new frames after each change instead of a fixed time (a stale frame made the readings vary).
const src = fs.readFileSync(path.join(ROOT, 'js/hero3d.js'), 'utf8');
function once(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`hero3d.js: expected one "${from}"`);
  return text.replace(from, to);
}
let served = once(src, 'const t = (now - t0) / 1000;', 'const t = (window.__heroT ?? ((now - t0) / 1000));');
if (process.env.EXPO) served = once(served, 'renderer.toneMappingExposure = 1.6;', `renderer.toneMappingExposure = ${Number(process.env.EXPO)};`);
if (process.env.LIGHT) {
  const [x, y, z] = (process.env.LIGHT_POS || '-4,3,-2').split(',').map(Number);
  served = once(served, 'scene.add(key);', `scene.add(key); { const l = new THREE.DirectionalLight(0xfff0e0, ${Number(process.env.LIGHT)}); l.position.set(${x}, ${y}, ${z}); scene.add(l); }`);
}
if (process.env.GLOW) served = once(served, 'const glow = w < 600 ? 0.6 : 0.15;', `const glow = ${Number(process.env.GLOW)};`);
if (process.env.RUBYGLOW) served = once(served, 'o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = 0.6;', `o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = ${Number(process.env.RUBYGLOW)};`);
served = once(served, 'renderer.render(scene, camera);', 'const hd = window.__hide; if (hd === "diamond" || hd === "all") diamond.visible = false; if (hd === "coin" || hd === "all") coin.visible = false; if (hd === "ruby" || hd === "all") ruby.visible = false; renderer.render(scene, camera); diamond.visible = true; coin.visible = true; ruby.visible = true; window.__rendered = (window.__rendered || 0) + 1;');

const WIDTHS = (process.env.WIDTHS || '390x844x2,1280x800x1').split(',').map((s) => s.split('x').map(Number));

// Runs in the page: finds the footprints from the three composites and returns the figures.
function measure({ full, nod, noc }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(nod), load(noc)]).then(([a, b, c]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), B = read(b), C = read(c);
      const lum = (D, k) => 0.2126 * D[k] + 0.7152 * D[k + 1] + 0.0722 * D[k + 2];
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      // the diamond: the footprint between the full frame and the frame without it
      const idx = [];
      for (let i = 0; i < w * h; i++) if (differs(A, B, i * 4)) idx.push(i);
      const n = idx.length;
      // the coin: the footprint between the full frame and the frame without it
      let coinN = 0, coinL = 0;
      for (let i = 0; i < w * h; i++) if (differs(A, C, i * 4)) { coinN++; coinL += lum(A, i * 4); }
      const coinLuma = coinN ? +(coinL / coinN).toFixed(1) : 0;
      if (!n) return resolve({ n: 0, coinN, coinLuma });
      let sum = 0; for (const i of idx) sum += lum(A, i * 4);
      const mean = sum / n;
      let sq = 0; for (const i of idx) sq += (lum(A, i * 4) - mean) ** 2;
      const sd = Math.sqrt(sq / n);
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      const r = Math.sqrt(n / Math.PI);
      const disc = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (0.4 * r) ** 2);
      const use = disc.length ? disc : idx;
      const centre = [0, 1, 2].map((ch) => Math.round(use.reduce((s, i) => s + A[i * 4 + ch], 0) / use.length));
      resolve({ n, mean: +mean.toFixed(1), sd: +sd.toFixed(2), centre, spread: Math.max(...centre) - Math.min(...centre), coinN, coinLuma });
    }).catch(reject);
  });
}

// Runs in the page for MODEL=ruby: the ruby's footprint over the card alone (the pixels the ruby changes and the other models do not),
// its width and height in CSS px, and its mean colour distance from the card.
function measureRuby({ full, nor, card, dpr }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(nor), load(card)]).then(([a, b, c]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), B = read(b), C = read(c);
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      const idx = [];
      for (let i = 0; i < w * h; i++) if (differs(A, B, i * 4) && !differs(B, C, i * 4)) idx.push(i);
      const n = idx.length;
      if (!n) return resolve({ n: 0 });
      let dist = 0;
      for (const i of idx) { const k = i * 4; dist += Math.sqrt((A[k] - C[k]) ** 2 + (A[k + 1] - C[k + 1]) ** 2 + (A[k + 2] - C[k + 2]) ** 2); }
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      // the diameter of a disc with the same area, and the box of the core (pixels within two such radii of the centre), so that a
      // few stray pixels far from the ruby do not stretch the width
      const r = Math.sqrt(n / Math.PI);
      const core = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (2 * r) ** 2);
      let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (const i of core) { const x = i % w, y = Math.floor(i / w); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      resolve({ n, strays: n - core.length, diamCss: +((2 * r) / dpr).toFixed(1), coreW: +((x1 - x0 + 1) / dpr).toFixed(1), coreH: +((y1 - y0 + 1) / dpr).toFixed(1), dist: +(dist / n).toFixed(1) });
    }).catch(reject);
  });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let missing = 0;
  for (const [w, h, dpr] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.route('**/js/hero3d.js*', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: served }));
    if (process.env.GLB) await page.route('**/assets/3d/gem-diamond.glb*', (route) => route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: fs.readFileSync(process.env.GLB) }));
    await page.addInitScript(() => { window.__heroT = 2.5; });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    // the card's dotted trim and the copy behind the hero run CSS animations that never end; a composite taken a moment later shows
    // them at another phase, which reads as a footprint. Pause them where they are, so every composite shows the same frame.
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    const hero = page.locator('.hero-3d');
    // Sets what is left out, then waits for two frames rendered after the change, and returns the composite.
    const shot = async (hide) => {
      const before = await page.evaluate(() => window.__rendered || 0);
      await page.evaluate((h2) => { window.__hide = h2; }, hide);
      await page.waitForFunction((b) => (window.__rendered || 0) >= b + 2, before, { timeout: 30000 });
      return 'data:image/png;base64,' + (await hero.screenshot()).toString('base64');
    };
    if (process.env.MODEL === 'ruby') {
      const rf = await shot('');
      const rn = await shot('ruby');
      const rc = await shot('all');
      if (process.env.SAVE) for (const [name, d] of [['full', rf], ['nor', rn], ['card', rc]]) fs.writeFileSync(path.join(process.env.SAVE, `${w}x${h}-${name}.png`), Buffer.from(d.split(',')[1], 'base64'));
      await page.evaluate(() => { window.__hide = ''; });
      const q = await page.evaluate(measureRuby, { full: rf, nor: rn, card: rc, dpr });
      const op = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-3d')).opacity);
      const lab = `${w}x${h} ${dpr}x`;
      if (!q.n) { missing++; console.log(`${lab}: the ruby's footprint over the card was not found`); }
      else console.log(`${lab}: ruby px ${q.n} over the card (${q.strays} stray px left out of the core), diameter from its area ${q.diamCss} CSS px, core width ${q.coreW} by height ${q.coreH} CSS px, mean distance from the card ${q.dist} levels, hero opacity ${op}`);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    const full = await shot('');
    const nod = await shot('diamond');
    const noc = await shot('coin');
    await page.evaluate(() => { window.__hide = ''; });
    const r = await page.evaluate(measure, { full, nod, noc });
    const opacity = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-3d')).opacity);
    const label = `${w}x${h} ${dpr}x`;
    if (!r.n) { missing++; console.log(`${label}: the diamond's footprint was not found; coin px ${r.coinN}, coin luma ${r.coinLuma}`); }
    else console.log(`${label}: coin px ${r.coinN}, coin luma ${r.coinLuma}; diamond px ${r.n}, luma mean ${r.mean}, luma sd ${r.sd}, centre RGB ${r.centre.join(', ')}, centre spread ${r.spread} (${r.spread <= 8 ? 'neutral' : 'not neutral'}), hero opacity ${opacity}`);
    if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(missing ? 1 : 0);
});
