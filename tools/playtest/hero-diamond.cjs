// The lobby hero's diamond and coin, measured as they are seen (art lane, rounds 254 items XC5 and XA5; the measurement behind
// WK5). The hero is rendered at a fixed pose (t = 2.5 s: js/hero3d.js is served with its frame time frozen). The composite
// (the hero element's screenshot, over the card) is taken twice over the run: all three models, the diamond left out, and the coin
// left out. Each stone's footprint is the difference between two composites, and counts only the pixels that are steady across
// both shots of each composite (ZE5: the card's top edge flickers between identical shots). This prints, for the diamond, how many pixels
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
//   RUBYSCALE=0.9               set the ruby's normalised size for this run (a trial; the committed value is 0.95 in js/hero3d.js since YE5; 0.7 before)
//   SWEEP=1                     with MODEL unset: the ruby's pixels on the outermost two rows or columns of the hero, every 2 s from 0 to 20 s
//                               (the ruby must not touch the canvas edge); exits 1 when it does. YD5.
//   MODEL=ruby                  measure the ruby instead (art lane, round 255, item YA5): its diameter in CSS px (from its area, and the
//                               box of its core), and its mean colour distance from the card, over the card alone (the coin and the
//                               diamond left out of the frame that counts it).
//   WIDTHS=390x844x2,1280x800x1  the viewports to measure (width x height x device pixel ratio)
//   SAVE=/path/to/dir            with MODEL=ruby, also save the three composites there as PNG (for a look at the footprint)
//   REPEAT=3                     measure the same pose this many times on the same page (default 1). With more than one, each run is
//                                printed and the line says whether the figures repeat: the diamond's sd within 3 percent of its mean,
//                                and the coin's luma within 1 level. Otherwise the reading is "not reliable". ZD5.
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
// The ruby's orbit: the committed line is ruby.position.set(x, y, z) with x = cos * 1.0, y = sin * 0.4 - 0.4 and z = sin * 0.8 + 0.3 (YE5).
// RUBYX, RUBYY and RUBYZ replace it: RUBYX and RUBYY as "centre,amplitude" (x = cos * amplitude + centre), RUBYZ as the depth offset.
// The old orbit before YE5 is RUBYX=-0.2,1.0 RUBYY=-0.6,0.5 RUBYZ=0.
if (process.env.RUBYX || process.env.RUBYY || process.env.RUBYZ !== undefined) {
  const [rxc, rxa] = (process.env.RUBYX || '0,1.0').split(',').map(Number);
  const [ryc, rya] = (process.env.RUBYY || '-0.4,0.4').split(',').map(Number);
  const rz = process.env.RUBYZ !== undefined ? Number(process.env.RUBYZ) : 0.3;
  served = once(served, 'ruby.position.set(Math.cos(t * 0.7 + 3) * 1.0, Math.sin(t * 0.9 + 2) * 0.4 - 0.4, Math.sin(t * 0.7 + 3) * 0.8 + 0.3);', `ruby.position.set(Math.cos(t * 0.7 + 3) * ${rxa} + (${rxc}), Math.sin(t * 0.9 + 2) * ${rya} + (${ryc}), Math.sin(t * 0.7 + 3) * 0.8 + (${rz}));`);
}
if (process.env.RUBYSCALE) served = once(served, 'const ruby = normalised(THREE, rubyModel, 0.95);', `const ruby = normalised(THREE, rubyModel, ${Number(process.env.RUBYSCALE)});`);
if (process.env.RUBYGLOW) served = once(served, 'o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = 0.6;', `o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = ${Number(process.env.RUBYGLOW)};`);
served = once(served, 'renderer.render(scene, camera);', 'const hd = window.__hide; if (hd === "diamond" || hd === "all" || hd === "others") diamond.visible = false; if (hd === "coin" || hd === "all" || hd === "others") coin.visible = false; if (hd === "ruby" || hd === "all") ruby.visible = false; renderer.render(scene, camera); diamond.visible = true; coin.visible = true; ruby.visible = true; window.__rendered = (window.__rendered || 0) + 1;');

const WIDTHS = (process.env.WIDTHS || '390x844x2,1280x800x1').split(',').map((s) => s.split('x').map(Number));

// Runs in the page: finds the footprints from the three composites and returns the figures.
function measure({ fulls, nods, nocs, nors }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([...fulls, ...nods, ...nocs, ...nors].map(load)).then(([a, a2, b, b2, c, c2, d, d2]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), A2 = read(a2), B = read(b), B2 = read(b2), C = read(c), C2 = read(c2), N = read(d), N2 = read(d2);
      const lum = (D, k) => 0.2126 * D[k] + 0.7152 * D[k + 1] + 0.0722 * D[k + 2];
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      // the diamond: the footprint between the full frame and the frame without it. The card, the coin and the ruby can flicker by a
      // few dozen pixels between identical shots (a scratch check, 2026-12-03: the top four rows of the hero, 62 to 113 px), so a pixel
      // counts only when it is steady across the two full shots and across the two without the diamond, and differs in each pair (ZE5).
      const idx = [];
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (differs(A, B, k) && differs(A, B2, k) && !differs(A, A2, k) && !differs(B, B2, k)) idx.push(i); }
      const n = idx.length;
      // the coin: the footprint between the full frame and the frame without it, counting only pixels steady across both shots of each
      // composite (ZE5: a run at glow 0.3 moved the coin's footprint from 6810 to 7086 px)
      let coinN = 0, coinL = 0;
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (differs(A, C, k) && !differs(A, N, k) && !differs(A, A2, k) && !differs(C, C2, k) && !differs(N, N2, k)) { coinN++; coinL += lum(A, k); } }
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

// Runs in the page for MODEL=ruby: the ruby's footprint with the coin and the diamond left out (its true size, whatever hides it at
// this pose), its diameter in CSS px, its mean colour distance from the card, and the share of that footprint where the ruby is seen
// in front of the other models (full against the frame without the ruby).
function measureRuby({ alone, card, full, nor, dpr }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(alone), load(card), load(full), load(nor)]).then(([a, c, f, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), C = read(c), F = read(f), B = read(b);
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      const idx = [];
      for (let i = 0; i < w * h; i++) if (differs(A, C, i * 4)) idx.push(i);
      const n = idx.length;
      if (!n) return resolve({ n: 0 });
      let seen = 0;
      for (const i of idx) if (differs(F, B, i * 4)) seen++;
      let dist = 0;
      for (const i of idx) { const k = i * 4; dist += Math.sqrt((A[k] - C[k]) ** 2 + (A[k + 1] - C[k + 1]) ** 2 + (A[k + 2] - C[k + 2]) ** 2); }
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      // the diameter of a disc with the same area, and the box of the core (pixels within two such radii of the centre), so that a
      // few stray pixels far from the ruby do not stretch the width
      const r = Math.sqrt(n / Math.PI);
      const core = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (2 * r) ** 2);
      let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (const i of core) { const x = i % w, y = Math.floor(i / w); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      resolve({ n, seenShare: +(seen / n).toFixed(2), strays: n - core.length, diamCss: +((2 * r) / dpr).toFixed(1), coreW: +((x1 - x0 + 1) / dpr).toFixed(1), coreH: +((y1 - y0 + 1) / dpr).toFixed(1), dist: +(dist / n).toFixed(1) });
    }).catch(reject);
  });
}

// Runs in the page for SWEEP=1: counts the pixels that differ between the full hero and the hero without the ruby, on its outermost
// two rows and columns. The card and the copy are the same in both, so a difference there is the ruby reaching the edge.
function edgeHit({ full, nor }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(nor)]).then(([a, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), B = read(b);
      let hits = 0; const side = { top: 0, bottom: 0, left: 0, right: 0 };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (x > 1 && x < w - 2 && y > 1 && y < h - 2) continue;
        const k = (y * w + x) * 4;
        // only bright red counts (the ruby's colour): the lobby's drifting sparkles change the edge rows between two identical shots
        const red = A[k] > 150 && A[k] - A[k + 1] > 120;
        if (red && Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])) > 12) {
          hits++;
          if (y < 2) side.top++; if (y >= h - 2) side.bottom++; if (x < 2) side.left++; if (x >= w - 2) side.right++;
        }
      }
      resolve({ hits, side });
    }).catch(reject);
  });
}

// Runs in the page for SWEEP=1: the share of the ruby's footprint (the ruby alone against the card) in front of the other models, that is
// the pixels where the full hero differs from the hero without the ruby.
function seenShare({ alone, card, full, nor }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(alone), load(card), load(full), load(nor)]).then(([a, c, f, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), C = read(c), F = read(f), B = read(b);
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      let n = 0, seen = 0;
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (!differs(A, C, k)) continue; n++; if (differs(F, B, k)) seen++; }
      resolve({ n, seen: n ? seen / n : 0 });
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
    if (process.env.SWEEP === '1') {
      // the ruby's pixels on the outermost two rows and columns, at each time from 0 to 20 s (the frame time is set, the other models stay)
      const at = [];
      for (let t = 0; t <= 20; t += 2) {
        await page.evaluate((s) => { window.__heroT = s; }, t);
        const f = await shot('');
        // SWEEPCTRL=1 compares the full hero with itself: any edge hit then is layout noise, not the ruby
        const n = process.env.SWEEPCTRL === '1' ? await shot('') : await shot('ruby');
        const e = await page.evaluate(edgeHit, { full: f, nor: n });
        // the share of the ruby's footprint in front of the other models at this time (YE5: the orbit must not hide it more)
        const al = await shot('others');
        const cd = await shot('all');
        const sv = await page.evaluate(seenShare, { alone: al, card: cd, full: f, nor: n });
        at.push({ t, hits: e.hits, side: e.side, seen: sv.seen });
      }
      await page.evaluate(() => { window.__hide = ''; window.__heroT = 2.5; });
      const bad = at.filter((a) => a.hits > 0);
      const lab = `${w}x${h} ${dpr}x`;
      const sides = (s) => Object.entries(s).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
      if (bad.length) { missing++; console.log(`${lab}: the ruby touches the hero's edge at ${bad.map((b) => `${b.t} s (${b.hits} px: ${sides(b.side)})`).join(', ')}`); }
      else console.log(`${lab}: the ruby stays clear of the hero's edge at every 2 s from 0 to 20 s (${at.length} times)`);
      const seenMean = at.reduce((q, a) => q + a.seen, 0) / at.length, seenMin = Math.min(...at.map((a) => a.seen));
      console.log(`  the ruby is in front of the other models for ${(seenMean * 100).toFixed(0)} percent of its footprint on average over the times (lowest ${(seenMin * 100).toFixed(0)} percent)`);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    if (process.env.MODEL === 'ruby') {
      const alone = await shot('others');
      const rc = await shot('all');
      const rf = await shot('');
      const rn = await shot('ruby');
      if (process.env.SAVE) for (const [name, d] of [['alone', alone], ['card', rc], ['full', rf], ['nor', rn]]) fs.writeFileSync(path.join(process.env.SAVE, `${w}x${h}-${name}.png`), Buffer.from(d.split(',')[1], 'base64'));
      await page.evaluate(() => { window.__hide = ''; });
      const q = await page.evaluate(measureRuby, { alone, card: rc, full: rf, nor: rn, dpr });
      const op = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-3d')).opacity);
      const lab = `${w}x${h} ${dpr}x`;
      if (!q.n) { missing++; console.log(`${lab}: the ruby's footprint was not found`); }
      else console.log(`${lab}: ruby px ${q.n} (${q.strays} stray px left out of the core), diameter from its area ${q.diamCss} CSS px, core width ${q.coreW} by height ${q.coreH} CSS px, mean distance from the card ${q.dist} levels, seen in front of the other models for ${(q.seenShare * 100).toFixed(0)} percent of its footprint at this pose, hero opacity ${op}`);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    // REPEAT=n measures the same pose n times on this page, so the figures can be checked for repeatability (ZD5)
    const REPEAT = Math.max(1, Number(process.env.REPEAT) || 1);
    const runs = [];
    for (let rep = 0; rep < REPEAT; rep++) {
      // each composite is taken twice, once in each half of the run, so that a pixel which moves between shots is left out (ZE5)
      const f1 = await shot(''), d1 = await shot('diamond'), c1 = await shot('coin'), r1 = await shot('ruby');
      const f2 = await shot(''), d2 = await shot('diamond'), c2 = await shot('coin'), r2 = await shot('ruby');
      await page.evaluate(() => { window.__hide = ''; });
      runs.push(await page.evaluate(measure, { fulls: [f1, f2], nods: [d1, d2], nocs: [c1, c2], nors: [r1, r2] }));
    }
    const opacity = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-3d')).opacity);
    const label = `${w}x${h} ${dpr}x`;
    const fmt = (r) => (!r.n ? `the diamond's footprint was not found; coin px ${r.coinN}, coin luma ${r.coinLuma}`
      : `coin px ${r.coinN}, coin luma ${r.coinLuma}; diamond px ${r.n}, luma mean ${r.mean}, luma sd ${r.sd}, centre RGB ${r.centre.join(', ')}, centre spread ${r.spread} (${r.spread <= 8 ? 'neutral' : 'not neutral'})`);
    if (runs.some((r) => !r.n)) missing++;
    if (REPEAT === 1) console.log(`${label}: ${fmt(runs[0])}, hero opacity ${opacity}`);
    else {
      runs.forEach((r, i) => console.log(`${label}: run ${i + 1} of ${REPEAT}: ${fmt(r)}`));
      if (runs.every((r) => r.n)) {
        const sds = runs.map((r) => r.sd), luma = runs.map((r) => r.coinLuma);
        const sdMean = sds.reduce((a, b) => a + b, 0) / sds.length;
        const sdPct = (100 * (Math.max(...sds) - Math.min(...sds))) / sdMean;
        const lumaSpan = Math.max(...luma) - Math.min(...luma);
        const reliable = sdPct <= 3 && lumaSpan <= 1;
        console.log(`  repeat: diamond sd ${Math.min(...sds)} to ${Math.max(...sds)} (spread ${sdPct.toFixed(1)} percent of the mean, bar 3), coin luma ${Math.min(...luma)} to ${Math.max(...luma)} (spread ${lumaSpan.toFixed(1)} levels, bar 1): ${reliable ? 'reliable' : 'not reliable'}; hero opacity ${opacity}`);
      } else console.log(`  repeat: a run found no diamond footprint, so the reading is not reliable; hero opacity ${opacity}`);
    }
    if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(missing ? 1 : 0);
});
