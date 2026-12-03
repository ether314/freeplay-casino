// The lobby hero's diamond, measured as it is seen (art lane, round 254, item XC5; the measurement behind WK5). The hero is
// rendered at a fixed pose (t = 2.5 s: js/hero3d.js is served with its frame time frozen), once with the diamond and once
// without. The two composites (the hero element's screenshot, over the card) differ only where the stone is, so the
// difference is the stone's footprint. This prints how many pixels it covers, the luminance mean and spread over them
// (the standard deviation), and the colour at the stone's centre. Nothing is saved.
//
// The stone is drawn as a translucent white (alpha about 0.6 at its body), so its look is the composite over the card, not
// its canvas colour: read the canvas and you get white. On phones the hero is also faded (css/scene.css, the 420 px
// container rule, opacity 0.55), and the printed opacity says so. A neutral centre is one whose red, green and blue sit
// within 8 levels of each other.
//
// Usage (from the repo root): node tools/playtest/hero-diamond.cjs
//   GLB=/path/gem-diamond.glb    serve this diamond GLB instead of the committed one (a trial; the repo is not changed)
//   EXPO=1.2                     set the hero's tone-mapping exposure for this run (a trial)
//   WIDTHS=390x844x2,1280x800x1  the viewports to measure (width x height x device pixel ratio)
// Exits 0 when the stone's footprint is found at every width, 1 when it is not.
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

// The served copy of js/hero3d.js: the frame time is frozen at window.__heroT, the exposure is EXPO if set, and while
// window.__hideDiamond is true the diamond is left out of the frame.
const src = fs.readFileSync(path.join(ROOT, 'js/hero3d.js'), 'utf8');
function once(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`hero3d.js: expected one "${from}"`);
  return text.replace(from, to);
}
let served = once(src, 'const t = (now - t0) / 1000;', 'const t = (window.__heroT ?? ((now - t0) / 1000));');
if (process.env.EXPO) served = once(served, 'renderer.toneMappingExposure = 1.6;', `renderer.toneMappingExposure = ${Number(process.env.EXPO)};`);
served = once(served, 'renderer.render(scene, camera);', 'if (window.__hideDiamond) diamond.visible = false; renderer.render(scene, camera); diamond.visible = true;');

const WIDTHS = (process.env.WIDTHS || '390x844x2,1280x800x1').split(',').map((s) => s.split('x').map(Number));

// Runs in the page: finds the stone's footprint from the two composites and returns its figures.
function measure({ full, nod }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(nod)]).then(([a, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(a, 0, 0); const A = g.getImageData(0, 0, w, h).data;
      g.clearRect(0, 0, w, h); g.drawImage(b, 0, 0); const B = g.getImageData(0, 0, w, h).data;
      const idx = [];
      for (let i = 0; i < w * h; i++) {
        const k = i * 4;
        if (Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])) > 12) idx.push(i);
      }
      const n = idx.length;
      if (!n) return resolve({ n: 0 });
      const lum = (k) => 0.2126 * A[k] + 0.7152 * A[k + 1] + 0.0722 * A[k + 2];
      let sum = 0; for (const i of idx) sum += lum(i * 4);
      const mean = sum / n;
      let sq = 0; for (const i of idx) sq += (lum(i * 4) - mean) ** 2;
      const sd = Math.sqrt(sq / n);
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      const r = Math.sqrt(n / Math.PI);
      const disc = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (0.4 * r) ** 2);
      const use = disc.length ? disc : idx;
      const centre = [0, 1, 2].map((ch) => Math.round(use.reduce((s, i) => s + A[i * 4 + ch], 0) / use.length));
      resolve({ n, mean: +mean.toFixed(1), sd: +sd.toFixed(2), centre, spread: Math.max(...centre) - Math.min(...centre) });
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
    const hero = page.locator('.hero-3d');
    const full = 'data:image/png;base64,' + (await hero.screenshot()).toString('base64');
    await page.evaluate(() => { window.__hideDiamond = true; });
    await page.waitForTimeout(600);
    const nod = 'data:image/png;base64,' + (await hero.screenshot()).toString('base64');
    await page.evaluate(() => { window.__hideDiamond = false; });
    const r = await page.evaluate(measure, { full, nod });
    const opacity = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-3d')).opacity);
    const label = `${w}x${h} ${dpr}x`;
    if (!r.n) { missing++; console.log(`${label}: the diamond's footprint was not found`); }
    else console.log(`${label}: diamond px ${r.n}, luma mean ${r.mean}, luma sd ${r.sd}, centre RGB ${r.centre.join(', ')}, centre spread ${r.spread} (${r.spread <= 8 ? 'neutral' : 'not neutral'}), hero opacity ${opacity}`);
    if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(missing ? 1 : 0);
});
