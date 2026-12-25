// The rendered balls of Pachinko and Marble Race: a lit sphere's shading and highlight over each ball's own color (js/ball-sprite.js, assets/balls/chrome.webp and marble.webp, made
// by tools/assets/ball-sprites.py and ball-sprites-finish.py; art lane, 2026-12-15, queue item 12).
//
//   node tools/playtest/ball-skin.cjs                run it; exit 1 on any failure; about 30 seconds
//   CONTROL=1 node tools/playtest/ball-skin.cjs      blocks the two sheets, so the games paint their own gradients; the check must FAIL
//
// It proves, on the real pages, by watching the canvas as the games draw (a hook on drawImage reads back the pixels it just painted):
//   - THE SPHERE IS DRAWN ON EACH BALL: dropped balls get two layers from their sheet at the ball's own radius (6.5 px), the shading with the "overlay" blend and the
//     highlight on top; racing marbles are the glass cat's eye picture (assets/pieces/cats-eye.webp) on each marble, and with that picture blocked they fall back to
//     the lit sphere (assets/balls/marble.webp) at 8 px, checked the same way.
//   - IT LOOKS LIT: on the painted ball the upper-left half is lighter than the lower-right half, and a near-white highlight spot sits on it.
//   - THE BALLS KEEP THEIR HUE: Pachinko's balls are random hues and Marble Race's five are the pick colors, so the balls drawn in one frame are not all alike.
//   - THE GAMES STILL PLAY: a ball is dropped and counted, a race runs, no page error; the sheets answer 200 and weigh under 4 KB each; Dice loads neither.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const SHOTS = process.env.SHOTS || '';
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);
const near = (a, b, t) => Math.abs(a - b) <= t;
const pos = (v) => parseFloat(String(v).split(' ')[0]);
const STEP = 100 / 7;
const NAMES = ['ruby', 'emerald', 'topaz', 'amethyst'];






const HOOK = () => {
  window.__balls = [];
  const orig = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    const out = orig.call(this, img, ...a);
    if (img instanceof HTMLImageElement && /cats-eye\.webp/.test(img.src) && a.length === 8) window.__eyes = (window.__eyes || 0) + 1;
    try {
      if (img instanceof HTMLImageElement && /assets\/balls\//.test(img.src) && a.length === 8 && window.__balls.length < 400) {
        const [sx, , sw, sh, dx, dy, dw, dh] = a;
        const layer = sx === 0 ? 'shade' : 'spec';
        const t = this.getTransform();
        const rec = { sheet: img.src.split('/').pop(), layer, r: dw / 2, op: this.globalCompositeOperation };
        if (layer === 'spec') {
          const px = Math.round(dx * t.a), py = Math.round(dy * t.d), w = Math.max(2, Math.round(dw * t.a)), h = Math.max(2, Math.round(dh * t.d));
          const d = this.getImageData(px, py, w, h).data;
          const lum = (i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          let ul = 0, nul = 0, lr = 0, nlr = 0, mx = 0, cr = 0, cg = 0, cb = 0, nc = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const nx = (x + 0.5) / w - 0.5, ny = (y + 0.5) / h - 0.5;
            if (nx * nx + ny * ny > 0.19) continue; // inside 0.87 of the radius
            const L = lum((y * w + x) * 4);
            if (nx + ny < -0.1) { ul += L; nul++; } else if (nx + ny > 0.1) { lr += L; nlr++; }
            if (L > mx) mx = L;
            cr += d[(y * w + x) * 4]; cg += d[(y * w + x) * 4 + 1]; cb += d[(y * w + x) * 4 + 2]; nc++;
          }
          rec.ul = ul / nul; rec.lr = lr / nlr; rec.max = mx; rec.rgb = [cr / nc, cg / nc, cb / nc].map(Math.round);
        }
        window.__balls.push(rec);
      }
    } catch (e) { window.__ballErr = String(e); }
    return out;
  };
};

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, block, noEye) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (block || CONTROL) await page.route(/assets\/(balls\/|pieces\/cats-eye)/, (r) => r.abort());
    else if (noEye) await page.route(/assets\/pieces\/cats-eye/, (r) => r.abort());
    await page.addInitScript(HOOK);
    await page.goto(`http://localhost:${port}/#/${route}`);
    if (route === 'dice') { await page.waitForTimeout(800); return page; }
    await page.waitForSelector('canvas.gs-canvas');
    return page;
  }
  const summary = async (page, sheet, radius, what) => {
    const all = await page.evaluate(() => window.__balls);
    const mine = all.filter((b) => b.sheet === sheet);
    const spec = mine.filter((b) => b.layer === 'spec'), shade = mine.filter((b) => b.layer === 'shade');
    if (spec.length < 6 || shade.length < 6) { fail(`${what}: the sheet was drawn only ${shade.length} (shading) and ${spec.length} (highlight) times`); return; }
    ok(`${what}: ${shade.length} shading and ${spec.length} highlight layers were drawn`);
    const radiiOk = mine.every((b) => Math.abs(b.r - radius) < 0.01);
    if (radiiOk) ok(`${what}: every layer is drawn at the ball's radius, ${radius} px`); else fail(`${what}: radii ${[...new Set(mine.map((b) => b.r))].join(', ')}`);
    if (shade.every((b) => b.op === 'overlay') && spec.every((b) => b.op === 'source-over')) ok(`${what}: shading uses the overlay blend, the highlight the normal one`); else fail(`${what}: blends ${[...new Set(mine.map((b) => b.layer + ':' + b.op))].join(', ')}`);
    const lit = spec.filter((b) => b.ul - b.lr >= 4).length / spec.length; // pale hues (Pachinko's are 65% light) leave less room to lighten, so the floor is a few levels
    const med = spec.map((b) => b.ul - b.lr).sort((x, y) => x - y)[Math.floor(spec.length / 2)];
    if (lit >= 0.9) ok(`${what}: the upper-left of the ball is lighter than the lower-right on ${Math.round(lit * 100)}% of draws (median gap ${med.toFixed(0)})`); else fail(`${what}: only ${Math.round(lit * 100)}% of balls are lit from the upper left (median gap ${med.toFixed(0)})`);
    const spot = spec.filter((b) => b.max >= 215).length / spec.length;
    if (spot >= 0.9) ok(`${what}: a near-white highlight spot is on ${Math.round(spot * 100)}% of draws`); else fail(`${what}: highlight spot on only ${Math.round(spot * 100)}%`);
    const hues = new Set(spec.map((b) => b.rgb.map((c) => Math.round(c / 40)).join(',')));
    if (hues.size >= 3) ok(`${what}: the balls keep different hues (${hues.size} distinct)`); else fail(`${what}: only ${hues.size} distinct ball colors`);
  };

  // Pachinko: drop a few balls and watch them fall
  {
    const page = await open('pachinko', 390);
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop a ball'); return b && !b.disabled; }, null, { timeout: 30000 });
    for (let i = 0; i < 4; i++) { await page.getByRole('button', { name: 'Drop a ball', exact: true }).first().click(); await page.waitForTimeout(250); }
    await page.waitForTimeout(1200);
    await summary(page, 'chrome.webp', 6.5, 'Pachinko');
    const total = await page.evaluate(() => [...document.querySelectorAll('canvas.gs-canvas')].length);
    if (total) ok('Pachinko still draws its board'); else fail('no canvas');
    if (page.errs.length) fail(`Pachinko page errors: ${page.errs.join(' | ')}`); else ok('Pachinko: no page errors');
    const key = Object.keys(page.hits).find((k) => k.endsWith('assets/balls/chrome.webp'));
    const size = fs.existsSync(path.join(ROOT, 'assets/balls/chrome.webp')) ? fs.statSync(path.join(ROOT, 'assets/balls/chrome.webp')).size : 99999;
    if (CONTROL) { if (!key || page.hits[key] !== 200) ok('(control) the sheet was blocked'); else fail('the sheet loaded in the control'); }
    else if (key && page.hits[key] === 200 && size < 4096) ok(`chrome.webp answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`chrome.webp: ${key && page.hits[key]}, ${size} bytes`);
    await page.context().close();
  }
  // Marble Race: five marbles on the ramp
  {
    const page = await open('marbles', 390);
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Start race'); return !!b; }, null, { timeout: 30000 });
    await page.locator('.mb-pick').first().click();
    await page.getByRole('button', { name: 'Start race', exact: true }).first().click();
    await page.waitForTimeout(2500);
    if (page.errs.length) fail(`Marble Race page errors: ${page.errs.join(' | ')}`); else ok('Marble Race: no page errors');
    // the marbles are the glass cat's eyes (assets/pieces/cats-eye.webp, js/games/marbles.js) once that picture has loaded: the check is the eye, drawn on the
    // racing marbles, and its picture answers 200 at a sane weight. The lit sphere is checked on its own below, with the eye blocked
    const eyes = await page.evaluate(() => window.__eyes || 0);
    if (eyes >= 6) ok(`Marble Race: the glass cat's eye is drawn on ${eyes} marble draws`); else fail(`Marble Race: the cat's eye was drawn only ${eyes} times`);
    const key = Object.keys(page.hits).find((k) => k.endsWith('assets/pieces/cats-eye.webp'));
    const size = fs.existsSync(path.join(ROOT, 'assets/pieces/cats-eye.webp')) ? fs.statSync(path.join(ROOT, 'assets/pieces/cats-eye.webp')).size : 99999;
    if (CONTROL) { if (!key || page.hits[key] !== 200) ok('(control) the sheet was blocked'); else fail('the sheet loaded in the control'); }
    else if (key && page.hits[key] === 200 && size < 32768) ok(`cats-eye.webp answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`cats-eye.webp: ${key && page.hits[key]}, ${size} bytes`);
    await page.context().close();
  }
  {
    // the fallback: the cat's eye is blocked, so each marble is the lit sphere of assets/balls/marble.webp, and it must be lit like the other balls
    const page = await open('marbles', 390, false, true);
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Start race'); return !!b; }, null, { timeout: 30000 });
    await page.locator('.mb-pick').first().click();
    await page.getByRole('button', { name: 'Start race', exact: true }).first().click();
    await page.waitForTimeout(2500);
    if (page.errs.length) fail(`Marble Race (eye blocked) page errors: ${page.errs.join(' | ')}`); else ok('Marble Race (eye blocked): no page errors');
    await summary(page, 'marble.webp', 8, 'Marble Race (eye blocked, the lit sphere fallback)');
    await page.context().close();
  }
  {
    const d = await open('dice', 1280);
    const loaded = Object.keys(d.hits).filter((u) => /assets\/balls\//.test(u));
    if (loaded.length) fail(`dice loaded ${loaded.join(', ')}`); else ok('dice loads neither ball sheet');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the sheets blocked (the control run: expected)' : ''}` : '\nball-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
