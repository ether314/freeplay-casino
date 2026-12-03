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
//   GLOW=0.3                    set the diamond's glow at every width for this run (a trial; the committed value is 0.6 under 230 px and 0.05 from 230 px up) (ZR5)
//   DTILT=-0.7                  set the diamond's x tilt for this run (a trial; the committed value is -0.45) (ZN5)
//   HOPACITY=1                  set the lobby hero's opacity for this run (a trial; the phone's stylesheet sets 0.55 under scene.css line 142) (ZAM5)
//   DZROT=0.3                   set the diamond's z tilt for this run (a trial; the committed value is 0.1) (ZAC5)
//   DROTY=0.5                   add an offset to the diamond's spin for this run (a trial; the committed offset is 0) (ZAH5)
//   COINX=0.85                  set the coin's base x tilt for this run (a trial; the committed value is 1.0) (ZO5)
//   ENVI=2.4                    set the scene's environment intensity (scene.environmentIntensity) for this run (a trial; the committed value is the default, 1; material.envMapIntensity has no effect here) (ZS5, ZW5)
//   RUBYGLOW=0.9               set the ruby's red emissive intensity for this run (a trial; the committed value is 0.9, it was 0.6 before ZU5 and ZAB5)
//   RUBYSCALE=0.9               set the ruby's normalised size for this run (a trial; the committed value is 0.95 in js/hero3d.js since YE5; 0.7 before)
//   SWEEP=1                     with MODEL unset: the ruby's pixels on the outermost two rows or columns of the hero, every 2 s from 0 to 20 s
//                               (the ruby must not touch the canvas edge); exits 1 when it does. YD5.
//                               At a phone the card clips the canvas's top 4 CSS px (app.css), so the composite's top two rows are the page above the card, not the
//                               canvas: the top edge there is read with TOPROWS=8 instead (ZBG5). From ZAY5 the diamond and the coin are checked the same way
//                               (their own pixels, steady across the repeated shots), and exit 1 when either touches the edge too.
//   HEROBG=1                    paint the hero element black behind the canvas for this run (a trial: separates the card's pixels from the canvas's) (ZBE5)
//   DDROP=0.2                   set the diamond's lift near the top of its swing at a phone or tablet width (under 230 px) for this run (a trial; the committed amount is 0.45, lifting from a height of 0.7 to 1.1) (ZBG5, ZBL5)
//   DNOTRANS=1                  set the diamond's transmission to 0 for this run (a trial: the diamond is transmissive, KHR_materials_transmission 0.9, IOR 2.42) (ZBD5)
//   SWEEPSAVE=dir               with SWEEP=1: save the four composites (full, full again, without the diamond, without the coin) at each time that
//                               a model reaches the rim, to look at them (ZBC5)
//   DSTEP=1                     with DSWEEP=1, sample every 1 s from 8 to 12 s instead of every 2 s over the turn (ZT5)
//   DSWEEP=1                    the diamond's sd and the coin's luma at each time, every 2 s from 0 to 20 s, with their mean, minimum
//                               and maximum over the turn (ZI5). Each time is measured as the default run is, at that pose.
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
if (process.env.GLOW) served = once(served, 'const glow = w < 230 ? 0.6 : 0.05;', `const glow = ${Number(process.env.GLOW)};`);
// DTILT (ZN5) replaces the diamond's x tilt (committed -0.45); COINX (ZO5) replaces the coin's base x tilt (committed 1.0).
if (process.env.DTILT) served = once(served, 'diamond.rotation.set(-0.45, t * 0.9 * k, 0.1);', `diamond.rotation.set(${Number(process.env.DTILT)}, t * 0.9 * k, 0.1);`);
// DROTY (ZAH5) adds an offset to the diamond's spin (committed 0); DZROT (ZAC5) replaces the diamond's z tilt (committed 0.1)
if (process.env.DROTY) served = once(served, 'diamond.rotation.set(-0.45, t * 0.9 * k, 0.1);', `diamond.rotation.set(-0.45, t * 0.9 * k + ${Number(process.env.DROTY)}, 0.1);`);
if (process.env.DZROT) served = once(served, 'diamond.rotation.set(-0.45, t * 0.9 * k, 0.1);', `diamond.rotation.set(-0.45, t * 0.9 * k, ${Number(process.env.DZROT)});`);

if (process.env.COINX) served = once(served, 'coin.rotation.x = 1.0 + Math.sin(t * 0.7) * 0.08 * k;', `coin.rotation.x = ${Number(process.env.COINX)} + Math.sin(t * 0.7) * 0.08 * k;`);
// ENVI (ZS5) sets the scene's environment intensity (committed 1, the default). The models have no envMap, so the renderer reads scene.environmentIntensity, not material.envMapIntensity (the old 3.2 loop in js/hero3d.js did nothing: ENVI=0 gave an identical render)
if (process.env.ENVI) served = once(served, 'scene.environment = heroEnvironment(THREE, renderer);', `scene.environment = heroEnvironment(THREE, renderer); scene.environmentIntensity = ${Number(process.env.ENVI)};`);
// The ruby's orbit: the committed line is ruby.position.set(x, y, z) with x = cos * 1.0, y = sin * 0.4 - 0.4 and z = sin * 0.8 + z0, where z0 is
// the depth offset (0.3 at YE5; 0.6 from ZG5). The line is found by its shape, so a trial works whatever z0 is committed.
// RUBYX, RUBYY and RUBYZ replace it: RUBYX and RUBYY as "centre,amplitude" (x = cos * amplitude + centre), RUBYZ as the depth offset
// (without RUBYZ the committed z0 is kept). The old orbit before YE5 is RUBYX=-0.2,1.0 RUBYY=-0.6,0.5 RUBYZ=0.
const orbitLine = /ruby\.position\.set\(Math\.cos\(t \* 0\.7 \+ 3\) \* (1\.0|rubyAmp), Math\.sin\(t \* 0\.9 \+ 2\) \* 0\.4 - 0\.4, Math\.sin\(t \* 0\.7 \+ 3\) \* 0\.8 \+ ([0-9.]+)\);/;
const orbitFound = served.match(orbitLine);
if (!orbitFound) throw new Error('hero3d.js: the ruby position line is not as expected');
if (process.env.RUBYX || process.env.RUBYY || process.env.RUBYZ !== undefined) {
  // without RUBYX the file's own x swing is kept (orbitFound[1]: 1.0, or rubyAmp, which is 0.9 from 230 px up). Before ZAW5 the default was 1.0,
  // so a RUBYZ-only trial at a desktop width silently ran the full swing, not the committed one.
  const xExpr = process.env.RUBYX ? (() => { const [rxc, rxa] = process.env.RUBYX.split(',').map(Number); return `Math.cos(t * 0.7 + 3) * ${rxa} + (${rxc})`; })() : `Math.cos(t * 0.7 + 3) * ${orbitFound[1]}`;
  const [ryc, rya] = (process.env.RUBYY || '-0.4,0.4').split(',').map(Number);
  const rz = process.env.RUBYZ !== undefined ? Number(process.env.RUBYZ) : Number(orbitFound[2]);
  served = served.replace(orbitLine, `ruby.position.set(${xExpr}, Math.sin(t * 0.9 + 2) * ${rya} + (${ryc}), Math.sin(t * 0.7 + 3) * 0.8 + (${rz}));`);
}
if (process.env.DDROP) served = once(served, 'diamondDrop = w < 230 ? 0.45 : 0;', `diamondDrop = w < 230 ? ${Number(process.env.DDROP)} : 0;`);
if (process.env.DNOTRANS) served = once(served, 'scene.add(diamond, ruby);', 'diamond.traverse((o) => { if (o.material && "transmission" in o.material) o.material.transmission = 0; }); scene.add(diamond, ruby);');
if (process.env.RUBYSCALE) served = once(served, 'const ruby = normalised(THREE, rubyModel, 0.95);', `const ruby = normalised(THREE, rubyModel, ${Number(process.env.RUBYSCALE)});`);
if (process.env.RUBYGLOW) served = once(served, 'o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = 0.9;', `o.material.emissive = new THREE.Color(0xb0102a); o.material.emissiveIntensity = ${Number(process.env.RUBYGLOW)};`);
// TOPROWS=n (ZBF5): read the canvas's top n device rows after each render (TOPROWS=1 reads 2, the default for the mode); n = 8 at 2x covers the 4 CSS px
// above the card at phone widths (app.css: .hero-card.has3d .hero-3d top -4px under a 420 px container), where the card clips the canvas
const TOPN = Math.max(2, Number(process.env.TOPROWS) || 2);
served = once(served, 'renderer.render(scene, camera);', 'const hd = window.__hide; if (hd === "diamond" || hd === "all" || hd === "others" || hd === "coinonly") diamond.visible = false; if (hd === "coin" || hd === "all" || hd === "others") coin.visible = false; if (hd === "ruby" || hd === "all" || hd === "coinonly") ruby.visible = false; renderer.render(scene, camera); diamond.visible = true; coin.visible = true; ruby.visible = true; window.__rendered = (window.__rendered || 0) + 1;' + (process.env.TOPROWS ? ' const gl = renderer.getContext(); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; const TR = ' + TOPN + '; const buf = new Uint8Array(W * TR * 4); gl.readPixels(0, H - TR, W, TR, gl.RGBA, gl.UNSIGNED_BYTE, buf); window.__top = Array.from(buf);' : ''));

const WIDTHS = (process.env.WIDTHS || '390x844x2,1280x800x1').split(',').map((s) => s.split('x').map(Number));
// The committed figures that BASELINE=1 compares with (ZH5; recorded in docs/lanes/art.md): the diamond's sd and the coin's luma at the measured pose.
// 1024 and 1920 were added on 2026-12-03 (ZBA5), so every desktop width the hero is drawn at has a guard.
// The phone and tablet figures were re-recorded on 2026-12-03 (ZBG5, then ZBL5), each measured in its own tree at the fixed pose t = 2.5 s.
// ZBG5's uniform drop of 0.35 under 230 px gave 320 sd 16.55 luma 145.3, 390 sd 16.62 luma 147.6 and 768 sd 14.78 luma 148.2; these reproduce from git archive HEAD.
// ZBL5 replaced the drop with a lift that acts only near the top of the swing (a drop of about 0.007 units at t 2.5), so the pose there is almost the no-drop pose:
// the coin's luma matches the no-drop run (146.1, 148.4, 149 with DDROP=0), and the diamond's sd is 15.28, 14.52 and 13.31, against 15.91, 14.49 and 13.62 with no drop.
// The change from ZBG5 is the intended move of the diamond at t 2.5. The cause of the remaining 4 percent at 320 (2 at 768, 0.2 at 390) is not established.
const BASELINES = { '320x568x2': { sd: 15.28, luma: 146.1 }, '390x844x2': { sd: 14.52, luma: 148.4 }, '768x1024x2': { sd: 13.31, luma: 149 }, '1280x800x1': { sd: 25.54, luma: 236.6 }, '1024x768x1': { sd: 25.89, luma: 236.5 }, '1920x1080x2': { sd: 22.27, luma: 234.4 } };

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
      let coinN = 0, coinL = 0, coinC = 0;
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (differs(A, C, k) && !differs(A, N, k) && !differs(A, A2, k) && !differs(C, C2, k) && !differs(N, N2, k)) { coinN++; coinL += lum(A, k); coinC += Math.max(A[k], A[k + 1], A[k + 2]) - Math.min(A[k], A[k + 1], A[k + 2]); } }
      const coinLuma = coinN ? +(coinL / coinN).toFixed(1) : 0;
      // the coin's chroma (ZW5): the mean of max minus min over its RGB, so a washed gold reads lower
      const coinChroma = coinN ? +(coinC / coinN).toFixed(1) : 0;
      if (!n) return resolve({ n: 0, coinN, coinLuma, coinChroma });
      let sum = 0; for (const i of idx) sum += lum(A, i * 4);
      const mean = sum / n;
      let sq = 0; for (const i of idx) sq += (lum(A, i * 4) - mean) ** 2;
      const sd = Math.sqrt(sq / n);
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      const r = Math.sqrt(n / Math.PI);
      const disc = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (0.4 * r) ** 2);
      const use = disc.length ? disc : idx;
      const centre = [0, 1, 2].map((ch) => Math.round(use.reduce((s, i) => s + A[i * 4 + ch], 0) / use.length));
      resolve({ n, mean: +mean.toFixed(1), sd: +sd.toFixed(2), centre, spread: Math.max(...centre) - Math.min(...centre), coinN, coinLuma, coinChroma });
    }).catch(reject);
  });
}

// Runs in the page for MODEL=ruby: the ruby's footprint with the coin and the diamond left out (its true size, whatever hides it at
// this pose), its diameter in CSS px, its mean colour distance from the card, and the share of that footprint where the ruby is seen
// in front of the other models (full against the frame without the ruby).
// Each composite comes twice (two sets of shots across the run), and only pixels steady across both shots count (ZF5, as ZE5 did for the diamond).
function measureRuby({ alone, alone2, card, card2, full, full2, nor, nor2, dpr }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([alone, alone2, card, card2, full, full2, nor, nor2].map(load)).then(([a, a2, c, c2, f, f2, b, b2]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), A2 = read(a2), C = read(c), C2 = read(c2), F = read(f), F2 = read(f2), B = read(b), B2 = read(b2);
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      const idx = [];
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (differs(A, C, k) && !differs(A, A2, k) && !differs(C, C2, k)) idx.push(i); }
      const n = idx.length;
      if (!n) return resolve({ n: 0 });
      // the share in front of the other models: of the steady footprint, the pixels steady in the full frame and the frame without the ruby
      // that differ between those two
      const cand = idx.filter((i) => { const k = i * 4; return !differs(F, F2, k) && !differs(B, B2, k); });
      let seen = 0;
      for (const i of cand) if (differs(F, B, i * 4)) seen++;
      let dist = 0;
      for (const i of idx) { const k = i * 4; dist += Math.sqrt((A[k] - C[k]) ** 2 + (A[k + 1] - C[k + 1]) ** 2 + (A[k + 2] - C[k + 2]) ** 2); }
      let cx = 0, cy = 0; for (const i of idx) { cx += i % w; cy += Math.floor(i / w); } cx /= n; cy /= n;
      // the diameter of a disc with the same area, and the box of the core (pixels within two such radii of the centre), so that a
      // few stray pixels far from the ruby do not stretch the width
      const r = Math.sqrt(n / Math.PI);
      const core = idx.filter((i) => (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2 <= (2 * r) ** 2);
      let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (const i of core) { const x = i % w, y = Math.floor(i / w); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      resolve({ n, seenShare: +(seen / Math.max(1, cand.length)).toFixed(2), strays: n - core.length, diamCss: +((2 * r) / dpr).toFixed(1), coreW: +((x1 - x0 + 1) / dpr).toFixed(1), coreH: +((y1 - y0 + 1) / dpr).toFixed(1), dist: +(dist / n).toFixed(1) });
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

// Runs in the page for SWEEP=1 (ZAY5): the diamond's or the coin's pixels on the outermost two rows and columns. A model's pixels are those that
// differ between the full hero and the hero without that model, and that are LIGHTER with the model in: the diamond and the coin are lighter than the
// card they cover. A pixel counts only if it is lighter with the model in by more than twice the flicker measured at that pixel (and by more than 12
// levels): the card's edge and the lobby's sparkles change between identical shots by up to 25 levels (ZE5). At 320 px at 6 s a dark band of 343 rim
// pixels (luma 57 or less) was darker with the diamond in, so it is not a model, and the light test drops it. Later (ZBC5) the flags at 320 px were a
// top-row brightening of one or two CSS px that appears only with both the diamond and the coin in view (hiding either removes it, and the two single-model
// frames agree exactly on the rim); it reaches up to 34 levels, but the pixels stay dark (luma 20 to 34), so the rule also asks for luma 90 or more.
function edgeSteady({ full, full2, nor, nor2 }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(full2), load(nor), load(nor2)]).then(([a, a2, b, b2]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), A2 = read(a2), B = read(b), B2 = read(b2);
      const diff = (P, Q, k) => Math.max(Math.abs(P[k] - Q[k]), Math.abs(P[k + 1] - Q[k + 1]), Math.abs(P[k + 2] - Q[k + 2]));
      let hits = 0; const side = { top: 0, bottom: 0, left: 0, right: 0 };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (x > 1 && x < w - 2 && y > 1 && y < h - 2) continue;
        const k = (y * w + x) * 4;
        const lum = (P, q) => (P[q] + P[q + 1] + P[q + 2]) / 3;
        // the card's top edge flickers between identical shots by 10 to 25 levels (ZE5; at 390 px, 4 s: 65 rim pixels differed between two full shots),
        // so a pixel must be lighter with the model in by more than twice the flicker measured at it, and by more than 12 levels
        const flick = Math.max(Math.abs(lum(A, k) - lum(A2, k)), Math.abs(lum(B, k) - lum(B2, k)));
        // a model's pixel is light (the coin is gold and the diamond white: at least luma 90 in the full hero), so a dark change on the rim is not counted
        if (diff(A, B, k) > 12 && lum(A, k) - lum(B, k) > Math.max(12, 2 * flick) && lum(A, k) >= 90) {
          hits++;
          if (y < 2) side.top++; if (y >= h - 2) side.bottom++; if (x < 2) side.left++; if (x >= w - 2) side.right++;
        }
      }
      resolve({ hits, side });
    }).catch(reject);
  });
}

// Runs in the page for SWEEP=1 (ZBD5): the rim pixels that are lighter in the full hero than in both single-model shots, by 12 levels or more, in both
// full shots (so a flicker in one full shot does not count). The top-edge brightening of ZBC5 is counted here, dark or not; a model's clip is counted by edgeSteady.
function rimBrighten({ full, full2, nd, nc }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(full), load(full2), load(nd), load(nc)]).then(([a, a2, b, c]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), A2 = read(a2), B = read(b), C = read(c);
      const lum = (P, q) => (P[q] + P[q + 1] + P[q + 2]) / 3;
      let n = 0;
      for (let y = 0; y < 2; y++) for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4;
        if (lum(A, k) - lum(B, k) >= 12 && lum(A, k) - lum(C, k) >= 12 && lum(A2, k) - lum(B, k) >= 12 && lum(A2, k) - lum(C, k) >= 12) n++;
      }
      resolve({ n });
    }).catch(reject);
  });
}

// Runs in the page for SWEEP=1 (ZJ5): the share of the coin's footprint (the coin alone against the card) that the ruby covers at this time,
// that is the pixels where the full hero differs from the hero without the ruby.
function coinCovered({ coinOnly, card, full, nor }) {
  return new Promise((resolve, reject) => {
    const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
    Promise.all([load(coinOnly), load(card), load(full), load(nor)]).then(([a, c, f, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const read = (img) => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const A = read(a), C = read(c), F = read(f), B = read(b);
      const differs = (X, Y, k) => Math.max(Math.abs(X[k] - Y[k]), Math.abs(X[k + 1] - Y[k + 1]), Math.abs(X[k + 2] - Y[k + 2])) > 12;
      let n = 0, covered = 0;
      for (let i = 0; i < w * h; i++) { const k = i * 4; if (!differs(A, C, k)) continue; n++; if (differs(F, B, k)) covered++; }
      resolve({ n, share: n ? +(covered / n).toFixed(2) : 0 });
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
    // HOPACITY (ZAM5) sets the lobby hero's opacity for this run (the phone's stylesheet sets 0.55, scene.css line 142)
    if (process.env.HOPACITY) await page.addStyleTag({ content: `.hero-3d { opacity: ${Number(process.env.HOPACITY)} !important; }` });
    // HEROBG=1 (ZBE5) paints the hero element black behind the canvas, so the card's pixels cannot be in the composite: a rim effect that stays is the canvas's
    if (process.env.HEROBG) await page.addStyleTag({ content: '.hero-3d { background: #000 !important; }' });
    await page.waitForTimeout(2500);
    // the card's dotted trim and the copy behind the hero run CSS animations that never end; a composite taken a moment later shows
    // them at another phase, which reads as a footprint. Pause them where they are, so every composite shows the same frame.
    // Finite animations are finished (their end state), and endless ones are paused at a fixed time. Pausing each where it happened to be
    // gave a different frame on each page load, which moved the phone's sd between loads by about 2 percent (ZH5).
    await page.evaluate(() => document.getAnimations().forEach((a) => {
      const timing = a.effect?.getComputedTiming?.();
      if (timing && Number.isFinite(timing.endTime)) a.finish();
      else { a.pause(); a.currentTime = 1000; }
    }));
    const hero = page.locator('.hero-3d');
    // Sets what is left out, then waits for two frames rendered after the change, and returns the composite.
    const shot = async (hide) => {
      const before = await page.evaluate(() => window.__rendered || 0);
      await page.evaluate((h2) => { window.__hide = h2; }, hide);
      await page.waitForFunction((b) => (window.__rendered || 0) >= b + 2, before, { timeout: 30000 });
      return 'data:image/png;base64,' + (await hero.screenshot()).toString('base64');
    };
    if (process.env.TOPROWS) {
      // ZBF5: the hero canvas's own top two device rows, read from WebGL right after each render (TOPROWS=1 patches the render line). No card and no
      // compositing are in these numbers, so a difference here is in the canvas. For each time: the full hero, then the hero with the diamond, the coin,
      // the ruby, or all three left out, and the full hero again.
      const settle = async (hide) => {
        const before = await page.evaluate(() => window.__rendered || 0);
        await page.evaluate((h2) => { window.__hide = h2; }, hide);
        await page.waitForFunction((b) => (window.__rendered || 0) >= b + 2, before, { timeout: 30000 });
        return page.evaluate(() => window.__top);
      };
      const L = (P, i) => (P[i] + P[i + 1] + P[i + 2]) / 3;
      // pixels where the full hero is lighter than the state by 12 levels or more, in both full shots
      const brighter = (F, F2, X) => { let n = 0; for (let i = 0; i < F.length; i += 4) if (L(F, i) - L(X, i) >= 12 && L(F2, i) - L(X, i) >= 12) n++; return n; };
      const flick = (F, F2) => { let n = 0; for (let i = 0; i < F.length; i += 4) if (Math.abs(L(F, i) - L(F2, i)) >= 12) n++; return n; };
      const tot = { d: 0, c: 0, r: 0, all: 0, flick: 0 };
      const hitTimes = [];
      for (let t = 0; t <= 20; t += 2) {
        await page.evaluate((s2) => { window.__heroT = s2; }, t);
        const F = await settle(''); const D = await settle('diamond'); const C = await settle('coin');
        const R = await settle('ruby'); const A = await settle('all'); const F2 = await settle('');
        const row = { d: brighter(F, F2, D), c: brighter(F, F2, C), r: brighter(F, F2, R), all: brighter(F, F2, A), flick: flick(F, F2) };
        tot.d += row.d; tot.c += row.c; tot.r += row.r; tot.all += row.all; tot.flick += row.flick;
        if (row.d + row.c + row.r + row.all > 0) hitTimes.push(`${t} s (diamond ${row.d}, coin ${row.c}, ruby ${row.r}, all ${row.all}, full shots differ ${row.flick})`);
        // TOPSAMPLE=1 prints the first hit pixels of the diamond's check: column, row, luma in the full hero and with the diamond left out, and the coin's luma there
        if (process.env.TOPSAMPLE === '1' && row.d > 0) {
          const Wd = F.length / 8; const out = [];
          for (let i = 0; i < F.length && out.length < 12; i += 4) if (L(F, i) - L(D, i) >= 12 && L(F2, i) - L(D, i) >= 12) { const px = i / 4; out.push(`(${px % Wd},${Math.floor(px / Wd)}) full ${L(F, i).toFixed(0)}, no diamond ${L(D, i).toFixed(0)}, no coin ${L(C, i).toFixed(0)}`); }
          const lums = []; for (let i = 0; i < F.length; i += 4) if (L(F, i) - L(D, i) >= 12 && L(F2, i) - L(D, i) >= 12) lums.push(L(F, i));
          console.log(`  ${t} s: the diamond's top-row pixels, luma in the full hero from ${Math.min(...lums).toFixed(0)} to ${Math.max(...lums).toFixed(0)}; first ones: ${out.join('; ')}`);
        }
      }
      await page.evaluate(() => { window.__hide = ''; window.__heroT = 2.5; });
      console.log(`${w}x${h} ${dpr}x: canvas top rows, full hero lighter than the state by 12 levels or more in both full shots, over 11 times: than the diamond left out ${tot.d} px, than the coin left out ${tot.c} px, than the ruby left out ${tot.r} px, than all three left out ${tot.all} px; the two full shots differ at ${tot.flick} px`);
      console.log(`  times with a difference: ${hitTimes.length ? hitTimes.join('; ') : 'none'}`);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    if (process.env.SWEEP === '1') {
      // the ruby's pixels on the outermost two rows and columns, at each time from 0 to 20 s (the frame time is set, the other models stay)
      const at = [];
      let rimTotal = 0;
      for (let t = 0; t <= 20; t += 2) {
        await page.evaluate((s) => { window.__heroT = s; }, t);
        const f = await shot('');
        // SWEEPCTRL=1 compares the full hero with itself: any edge hit then is layout noise, not the ruby
        const n = process.env.SWEEPCTRL === '1' ? await shot('') : await shot('ruby');
        const e = await page.evaluate(edgeHit, { full: f, nor: n });
        // the share of the ruby's footprint in front of the other models at this time (YE5: the orbit must not hide it more)
        const al = await shot('others');
        const cd = await shot('all');
        // the coin alone (the diamond and the ruby left out): the coin's footprint, for the share the ruby covers (ZJ5)
        const co = await shot('coinonly');
        // a second set of the same four shots, later in the time, so that the share counts only steady pixels (ZF5)
        const f2 = await shot('');
        const n2 = process.env.SWEEPCTRL === '1' ? await shot('') : await shot('ruby');
        const al2 = await shot('others');
        const cd2 = await shot('all');
        const sv = await page.evaluate(measureRuby, { alone: al, alone2: al2, card: cd, card2: cd2, full: f, full2: f2, nor: n, nor2: n2, dpr: 1 });
        const cc = await page.evaluate(coinCovered, { coinOnly: co, card: cd, full: f, nor: n });
        // the diamond and the coin at their own edges (ZAY5): each without its own model, twice, against the two full shots
        const dH = await shot('diamond'), dH2 = await shot('diamond');
        const cH = await shot('coin'), cH2 = await shot('coin');
        const de = await page.evaluate(edgeSteady, { full: f, full2: f2, nor: dH, nor2: dH2 });
        const ce = await page.evaluate(edgeSteady, { full: f, full2: f2, nor: cH, nor2: cH2 });
        const rb = await page.evaluate(rimBrighten, { full: f, full2: f2, nd: dH, nc: cH });
        rimTotal += rb.n;
        at.push({ t, hits: e.hits, side: e.side, seen: sv.seenShare ?? 0, cov: cc.share, dHits: de.hits, dSide: de.side, cHits: ce.hits, cSide: ce.side });
        // SWEEPSAVE=dir (ZAY5): at a time where the diamond or the coin reaches the rim, save the full composites and the ones without each model
        if (process.env.SWEEPSAVE && (process.env.SWEEPSAVEALL === '1' || de.hits || ce.hits)) {
          const fs = require('fs'); fs.mkdirSync(process.env.SWEEPSAVE, { recursive: true });
          for (const [nm, d] of [['full', f], ['full2', f2], ['nodiamond', dH], ['nocoin', cH]]) fs.writeFileSync(`${process.env.SWEEPSAVE}/${w}x${h}-t${t}-${nm}.png`, Buffer.from(d.split(',')[1], 'base64'));
        }
      }
      await page.evaluate(() => { window.__hide = ''; window.__heroT = 2.5; });
      const bad = at.filter((a) => a.hits > 0);
      const lab = `${w}x${h} ${dpr}x`;
      const sides = (s) => Object.entries(s).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
      if (bad.length) { missing++; console.log(`${lab}: the ruby touches the hero's edge at ${bad.map((b) => `${b.t} s (${b.hits} px: ${sides(b.side)})`).join(', ')}`); }
      else console.log(`${lab}: the ruby stays clear of the hero's edge at every 2 s from 0 to 20 s (${at.length} times)`);
      console.log(`  rim brightening with both models in view: ${rimTotal} rim px over the ${at.length} times (ZBD5; the top-edge effect, not a model)`);
      for (const [name, key, sideKey] of [['the diamond', 'dHits', 'dSide'], ['the coin', 'cHits', 'cSide']]) {
        const hitTimes = at.filter((a) => a[key] > 0);
        if (hitTimes.length) { missing++; console.log(`${lab}: ${name} touches the hero's edge at ${hitTimes.map((b) => `${b.t} s (${b[key]} px: ${sides(b[sideKey])})`).join(', ')}`); }
        else console.log(`${lab}: ${name} stays clear of the hero's edge at every 2 s from 0 to 20 s (${at.length} times)`);
      }
      const covMean = at.reduce((q, a) => q + a.cov, 0) / at.length, covMax = Math.max(...at.map((a) => a.cov));
      console.log(`  the ruby covers ${(covMean * 100).toFixed(0)} percent of the coin's footprint on average over the times (most ${(covMax * 100).toFixed(0)} percent at one time)`);
      const seenMean = at.reduce((q, a) => q + a.seen, 0) / at.length, seenMin = Math.min(...at.map((a) => a.seen));
      console.log(`  the ruby is in front of the other models for ${(seenMean * 100).toFixed(0)} percent of its footprint on average over the times (lowest ${(seenMin * 100).toFixed(0)} percent)`);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    if (process.env.DSWEEP === '1') {
      // the diamond's sd and the coin's luma at each time from 0 to 20 s, each time measured as the default run is at that pose (ZI5)
      const rows = [];
      // DSTEP=1 (ZT5) samples every 1 s from 8 to 12 s instead, to time a spike that a 2 s step may miss
      const T0 = process.env.DSTEP === '1' ? 8 : 0, T1 = process.env.DSTEP === '1' ? 12 : 20, DT = process.env.DSTEP === '1' ? 1 : 2;
      for (let t = T0; t <= T1; t += DT) {
        await page.evaluate((s) => { window.__heroT = s; }, t);
        const f1 = await shot(''), d1 = await shot('diamond'), c1 = await shot('coin'), r1 = await shot('ruby');
        const f2 = await shot(''), d2 = await shot('diamond'), c2 = await shot('coin'), r2 = await shot('ruby');
        await page.evaluate(() => { window.__hide = ''; });
        rows.push({ t, r: await page.evaluate(measure, { fulls: [f1, f2], nods: [d1, d2], nocs: [c1, c2], nors: [r1, r2] }) });
      }
      await page.evaluate(() => { window.__heroT = 2.5; });
      const lab = `${w}x${h} ${dpr}x`;
      const ok = rows.filter((x) => x.r.n);
      if (ok.length < rows.length) missing++;
      for (const x of rows) console.log(`${lab}: t ${x.t} s: ${x.r.n ? `diamond sd ${x.r.sd}, centre RGB ${x.r.centre.join(', ')}` : "the diamond's footprint was not found"}, coin luma ${x.r.coinLuma}, coin chroma ${x.r.coinChroma}`);
      if (ok.length) {
        const sds = ok.map((x) => x.r.sd), lumas = rows.map((x) => x.r.coinLuma), chromas = rows.map((x) => x.r.coinChroma);
        const chromaMean = chromas.reduce((a, b) => a + b, 0) / chromas.length;
        const mean = sds.reduce((a, b) => a + b, 0) / sds.length;
        const lo = ok[sds.indexOf(Math.min(...sds))], hi = ok[sds.indexOf(Math.max(...sds))];
        const lumaMean = lumas.reduce((a, b) => a + b, 0) / lumas.length;
        console.log(`  diamond sd mean ${mean.toFixed(2)}, minimum ${lo.r.sd} (at ${lo.t} s), maximum ${hi.r.sd} (at ${hi.t} s); coin luma mean ${lumaMean.toFixed(1)}, ${Math.min(...lumas)} to ${Math.max(...lumas)}; coin chroma mean ${chromaMean.toFixed(1)}`);
      }
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
      await ctx.close();
      continue;
    }
    if (process.env.MODEL === 'ruby') {
      const alone = await shot('others');
      const rc = await shot('all');
      const rf = await shot('');
      const rn = await shot('ruby');
      const alone2 = await shot('others');
      const rc2 = await shot('all');
      const rf2 = await shot('');
      const rn2 = await shot('ruby');
      if (process.env.SAVE) for (const [name, d] of [['alone', alone], ['card', rc], ['full', rf], ['nor', rn]]) fs.writeFileSync(path.join(process.env.SAVE, `${w}x${h}-${name}.png`), Buffer.from(d.split(',')[1], 'base64'));
      await page.evaluate(() => { window.__hide = ''; });
      const q = await page.evaluate(measureRuby, { alone, alone2, card: rc, card2: rc2, full: rf, full2: rf2, nor: rn, nor2: rn2, dpr });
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
    // BASELINE=1 compares the first run with the committed figures: the diamond's sd within 0.5 percent, the coin's luma within 1 level (ZH5)
    if (process.env.BASELINE === '1') {
      const want = BASELINES[`${w}x${h}x${dpr}`];
      if (!want) { missing++; console.log(`  baseline: no figures recorded for ${label}`); }
      else {
        const r0 = runs[0];
        const sdOk = !!r0.n && Math.abs(r0.sd - want.sd) <= want.sd * 0.005;
        const lumaOk = Math.abs(r0.coinLuma - want.luma) <= 1;
        if (!(sdOk && lumaOk)) missing++;
        console.log(`  baseline: diamond sd ${r0.sd} against ${want.sd} (bar 0.5 percent), coin luma ${r0.coinLuma} against ${want.luma} (bar 1 level): ${sdOk && lumaOk ? 'PASS' : 'FAIL'}`);
      }
    }
    if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(missing ? 1 : 0);
});
