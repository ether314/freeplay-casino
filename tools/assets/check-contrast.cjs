// Measures the contrast of every piece of visible text against what is really behind it, route by route.
//
// Illustrated backdrops make the background under text uneven, so a colour pair that was fine on a flat gradient can fail on a lamp pool or a light ray. For each route this
//   1. lists the visible text elements (own text, not hidden, in the viewport) with their computed colour, size and weight,
//   2. screenshots the page again with all text made transparent, so only the backgrounds remain,
//   3. for each element, samples the pixels inside its box and computes the WCAG contrast ratio between its colour (blended with the pixel if it is translucent) and each pixel.
// An element FAILS if its 10th-percentile ratio (the worst tenth of the pixels behind it) is under 4.5, or under 3.0 for large text (at least 24 px, or 18.66 px and bold). The 10th percentile
// is used rather than the minimum so one stray bright speck does not condemn a line, but a text that is unreadable over a tenth of its width does.
//
// Since 2026-12-14 it waits for the page's layout to hold still first, skips text a scrolling box hides or that moved, and measures a failure
// again on up to three fresh screenshots, then on a screenshot of its own pixels (a tall page is drawn in strips, and a busy machine can screenshot it with strips still blank).
// The ambient floating-dust canvas is hidden while measuring, because a speck passing under a letter at that instant is not a stable property of the page.
// Text inside a rotated element is skipped and counted (its axis-aligned box takes in background it is not on, which gave false failures on the tilted dice of the Chuck-a-luck tile).
// Disabled controls are skipped: WCAG 1.4.3 exempts inactive user-interface components.
//
// The page is rendered in a 2200 px tall viewport so the whole screen is in view; text cut by a viewport edge is skipped rather than sampled from the wrong pixels.
//
// Usage: node tools/assets/check-contrast.cjs [--width=1280] [--height=2200] [--json] [--all] [routeId ...]      (the id - is the lobby; --all is every route linked from the lobby)      (no ids: the games that have an illustrated backdrop)
// Prints a table of failures per route and exits 1 if any text fails. Needs Playwright with Chromium. Text inside a <canvas> cannot be seen by this and is not measured.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BACKDROP_ROUTES = ['baccarat', 'craps', 'dragontiger', 'threecard', 'sicbo', 'dice', 'hilo', 'roulette', 'plinko', 'crash', 'horses', 'penalty', 'coinflip', 'scratch', 'marbles', 'pachinko', 'coinpusher', 'pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust', 'girls', 'slots', 'gemhd', 'vaultrush'];
const args = process.argv.slice(2);
const width = +((args.find((a) => a.startsWith('--width=')) || '--width=1280').slice(8));
const asJson = args.includes('--json');
const height = +((args.find((a) => a.startsWith('--height=')) || '--height=2200').slice(9)); // the lobby is about 9,700 px tall: pass --height=12000 to see all of it
const allRoutes = args.includes('--all'); // every route linked from the lobby, not just the games with a backdrop
const routes = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a)); // pass - for the lobby: an empty argument is awkward in a shell

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// runs in the page: the text elements worth measuring
function collect() {
  const out = [];
  window.__ccEls = [];
  out.clipped = 0; // text cut off or scrolled out of sight by a box it sits in
  out.rotated = 0; // text inside a rotated element: its axis-aligned box includes background the text is not on, so it cannot be measured this way
  const vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'CANVAS', 'SVG', 'IMG', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName.toUpperCase())) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    if (!own || own.length < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.2) continue;
    if (el.closest('button:disabled, [disabled], [aria-disabled="true"]')) continue; // inactive controls are exempt from WCAG contrast (1.4.3)
    let o = el, hidden = false;
    while (o && o !== document.body) { const c = getComputedStyle(o); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < 0.2) { hidden = true; break; } o = o.parentElement; }
    if (hidden) continue;
    // the box of the text itself (its own text nodes), not the element's box: a chip's box includes its ring, a button's includes its padding
    let L = Infinity, T = Infinity, R = -Infinity, B = -Infinity;
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const q of range.getClientRects()) { if (q.width < 1 || q.height < 1) continue; L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); }
    }
    if (!isFinite(L) || R - L < 4 || B - T < 4) continue;
    // a text box cut by the edge of the viewport would be sampled from the wrong pixels; with the tall viewport used below almost nothing is cut
    if (T < 0 || L < 0 || B > vh + 0.5 || R > vw + 0.5) continue;
    // SVG text is painted with `fill`, not `color`; everything else with `color`
    const m = (el instanceof SVGElement ? cs.fill : cs.color).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (!m) continue;
    const alpha = (m[4] === undefined ? 1 : +m[4]) * (el instanceof SVGElement ? parseFloat(cs.fillOpacity) : 1);
    // text that is transparent on purpose (gradient text painted through background-clip) cannot be measured as a colour pair
    const fill = cs.webkitTextFillColor || '';
    const fm = fill.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (alpha < 0.05 || (fm && fm[4] !== undefined && +fm[4] < 0.05) || /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '')) continue;
    let rot = false;
    for (let o = el; o && o !== document.body; o = o.parentElement) {
      const t = getComputedStyle(o).transform;
      if (t && t !== 'none') { const m = t.match(/matrix\(([^)]+)\)/); if (m) { const v = m[1].split(',').map(Number); if (Math.abs(v[1]) > 0.01 || Math.abs(v[2]) > 0.01) { rot = true; break; } } else { rot = true; break; } }
    }
    if (rot) { out.rotated++; continue; }
    // text scrolled or clipped out of sight by a box it sits in (a shelf's cards past its right edge, a banner's waiting slides) is not painted:
    // the pixels in its box are another element's. It is skipped and counted (the lobby's shelves scroll sideways since 2026-12-13).
    let cut = false;
    for (let o = el.parentElement; o && o !== document.body; o = o.parentElement) {
      const c = getComputedStyle(o);
      if (c.overflowX === 'visible' && c.overflowY === 'visible') continue;
      const b = o.getBoundingClientRect();
      if ((c.overflowX !== 'visible' && (L < b.left - 0.5 || R > b.right + 0.5)) || (c.overflowY !== 'visible' && (T < b.top - 0.5 || B > b.bottom + 0.5))) { cut = true; break; }
    }
    if (cut) { out.clipped++; continue; }
    const eb = el.getBoundingClientRect();
    (window.__ccEls = window.__ccEls || []).push(el);
    out.push({ at: [eb.left, eb.top], text: own.slice(0, 40), rgb: [+m[1], +m[2], +m[3]], alpha, size: parseFloat(cs.fontSize), bold: parseInt(cs.fontWeight, 10) >= 700, rect: [Math.max(0, L), Math.max(0, T), Math.min(vw, R), Math.min(vh, B)], cls: (typeof el.className === 'string' ? el.className : '').split(/\s+/)[0] || el.tagName.toLowerCase() });
  }
  return { items: out, rotated: out.rotated, clipped: out.clipped };
}

// runs in the page: contrast of each element against the text-free screenshot (base64 PNG)
function measure({ png, items }) {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const out = items.map((it) => {
        const [x0, y0, x1, y1] = it.rect.map(Math.round);
        const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
        const data = g.getImageData(x0, y0, w, h).data;
        const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 300)));
        const ratios = [];
        for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
          const i = (y * w + x) * 4;
          const br = data[i], bg = data[i + 1], bb = data[i + 2];
          const tr = it.rgb[0] * it.alpha + br * (1 - it.alpha), tg = it.rgb[1] * it.alpha + bg * (1 - it.alpha), tb = it.rgb[2] * it.alpha + bb * (1 - it.alpha);
          const a = lum(tr, tg, tb) + 0.05, b = lum(br, bg, bb) + 0.05;
          ratios.push(a > b ? a / b : b / a);
        }
        ratios.sort((p, q) => p - q);
        const large = it.size >= 24 || (it.size >= 18.66 && it.bold);
        return { text: it.text, cls: it.cls, size: it.size, large, p10: +ratios[Math.floor(ratios.length * 0.1)].toFixed(2), min: +ratios[0].toFixed(2), need: large ? 3 : 4.5 };
      });
      resolve(out);
    };
    img.src = 'data:image/png;base64,' + png;
  });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const all = {};
  let failing = 0;
  let list = routes.length ? routes : BACKDROP_ROUTES;
  if (allRoutes && !routes.length) {
    const lp = await browser.newPage();
    await lp.goto(base, { waitUntil: 'load' });
    await lp.waitForTimeout(1500);
    list = await lp.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]);
    await lp.close();
  }
  for (const id of list) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    // The lobby lays itself out over a few seconds (shelves, the banner, 441 tiles' art), longer on a busy machine: a box read before it settles
    // is somewhere else by the screenshot, and the pixels behind it are another element's (2026-12-14: 102 to 240 lobby texts read about 1.02
    // that way, more the busier the machine). So wait until the page's height and a sample of boxes hold still for two looks in a row.
    let last = '';
    let still = 0;
    for (let i = 0; i < 40 && still < 2; i++) {
      const sig = await page.evaluate(() => { const els = document.querySelectorAll('main a, main h2, main button'); let t = document.documentElement.scrollHeight + ':' + els.length; for (let k = 0; k < els.length; k += 9) { const r = els[k].getBoundingClientRect(); t += '|' + Math.round(r.left) + ',' + Math.round(r.top); } return t; });
      still = sig === last ? still + 1 : 0;
      last = sig;
      await page.waitForTimeout(400);
    }
    const collected = await page.evaluate(collect);
    let items = collected.items;
    // the ambient layer is a canvas of floating gold dust at random positions: a speck behind a letter at the instant of the screenshot is not a property of the page (it moved a Star Pair Boost chip from 7:1 to 3.95:1 on one run), so it is hidden while measuring
    await page.addStyleTag({ content: '.ambient { display: none !important; } * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; } svg text { fill: transparent !important; stroke: none !important; }' });
    await page.waitForTimeout(250);
    const png = (await page.screenshot()).toString('base64');
    // anything that moved between its box being read and the screenshot is not measured, and is counted
    const now = await page.evaluate(() => (window.__ccEls || []).map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }));
    const before = items.length;
    items = items.filter((it, i) => now[i] && Math.abs(now[i][0] - it.at[0]) < 1 && Math.abs(now[i][1] - it.at[1]) < 1);
    collected.moved = before - items.length;
    const res = (await page.evaluate(measure, { png, items })).map((r, i) => ({ ...r, i }));
    let bad = res.filter((r) => r.p10 < r.need);
    // A failure is measured again, up to three times, on a fresh screenshot: a tall page's layers (each lobby tile's frame is one) are
    // drawn a strip at a time, and on a busy machine the screenshot can be taken with some strips still blank, so the pixels behind a
    // badge read as the page's cream (2026-12-14: whole rows of the lobby's tiles, 90 to 240 texts a run). What fails every time is real.
    for (let k = 0; k < 3 && bad.length; k++) {
      await page.waitForTimeout(1500);
      const png2 = (await page.screenshot()).toString('base64');
      const res2 = await page.evaluate(measure, { png: png2, items: bad.map((r) => items[r.i]) });
      bad = res2.map((r, j) => ({ ...r, i: bad[j].i })).filter((r) => r.p10 < r.need);
    }
    // What still fails is measured once more on a screenshot of its own few pixels, which is drawn whole: one blank strip outlived three
    // tall screenshots while a smoke test ran beside this check (an ink "A" on a gold disc, 9:1, read 2.06 on one of its four tiles).
    if (bad.length && bad.length <= 60) {
      const kept = [];
      for (const r of bad) {
        const it = items[r.i];
        const [x0, y0, x1, y1] = it.rect.map(Math.round);
        const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
        if (x0 < 0 || y0 < 0) { kept.push(r); continue; }
        const png3 = (await page.screenshot({ clip: { x: x0, y: y0, width: w, height: h } })).toString('base64');
        const [r3] = await page.evaluate(measure, { png: png3, items: [{ ...it, rect: [0, 0, w, h] }] });
        if (r3.p10 < r3.need) kept.push({ ...r3, i: r.i });
      }
      bad = kept;
    }
    failing += bad.length;
    all[id] = { measured: res.length, rotatedSkipped: collected.rotated, clippedSkipped: collected.clipped, movedSkipped: collected.moved, failures: bad };
    await page.close();
  }
  await browser.close();
  server.close();
  if (asJson) { console.log(JSON.stringify(all, null, 1)); }
  else {
    for (const [id, r] of Object.entries(all)) {
      console.log(`${(id || '(lobby)').padEnd(12)} ${String(r.measured).padStart(3)} text elements, ${r.failures.length} under the threshold${r.rotatedSkipped ? `, ${r.rotatedSkipped} in rotated elements not measured` : ''}${r.clippedSkipped ? `, ${r.clippedSkipped} scrolled or clipped out of sight not measured` : ''}${r.movedSkipped ? `, ${r.movedSkipped} that moved before the screenshot not measured` : ''}`);
      for (const f of r.failures.sort((a, b) => a.p10 - b.p10).slice(0, 8)) console.log(`    ${String(f.p10).padStart(5)} (needs ${f.need}${f.large ? ', large' : ''}, ${f.size}px)  ${f.cls}: "${f.text}"`);
    }
    console.log(failing ? `${failing} text element(s) under the contrast threshold` : 'all measured text meets the contrast threshold');
  }
  process.exit(failing ? 1 : 0);
});
