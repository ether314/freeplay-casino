#!/usr/bin/env node
// Browser-render check for a lobby tile copy (art lane, queue 174 item 1).
// Renders a box of CSS width W and height 188 at a device pixel ratio, once with a copy as the background and once with
// the master, both in Chromium, and reports the PSNR between the two screenshots. Both sides are resampled by the same
// engine, so the number is what the page draws against the master as the page draws it; the Python cover fit in
// tools/assets/backdrop-ladders.py uses Lanczos and does not match Chromium's own downscale (queue 173).
//
// Usage: node tools/playtest/tile-render-check.cjs <copy.webp> <master.png> <cssWidth> <dpr> [--height 188] [--pos "center 80%"]
// Prints one line: "<copy> at <W>x<H> css @<dpr>: <PSNR> dB". Exit 0 always (a measurement); use the printed number.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : dflt;
}

function psnr(a, b) {
  let m = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; m += d * d; }
  m /= a.length;
  return m === 0 ? 99 : 10 * Math.log10(255 * 255 / m);
}

(async () => {
  const [copy, master, cssW, dpr] = process.argv.slice(2, 6);
  if (!copy || !master || !cssW || !dpr) {
    console.error('usage: tile-render-check.cjs <copy> <master> <cssWidth> <dpr> [--height 188] [--pos "center 80%"]');
    process.exit(2);
  }
  const H = Number(arg('--height', 188));
  const pos = arg('--pos', 'center 80%');
  const abs = (p) => path.resolve(p);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tile-render-'));
  const html = (src) => `<!doctype html><html><body style="margin:0;background:#000">
<div id="t" style="width:${cssW}px;height:${H}px;background:url('file://${abs(src)}') ${pos} / cover no-repeat"></div>
</body></html>`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-dev-shm-usage', '--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: Number(cssW) + 40, height: H + 40 }, deviceScaleFactor: Number(dpr) });
  const pg = await ctx.newPage();
  const shot = async (src, name) => {
    const f = path.join(dir, name + '.html');
    fs.writeFileSync(f, html(src));
    await pg.goto('file://' + f, { waitUntil: 'load' });
    await pg.waitForTimeout(300);
    const p = path.join(dir, name + '.png');
    await pg.locator('#t').screenshot({ path: p });
  };
  // decode both PNG screenshots through a canvas in the page so the comparison is on raw pixels. The screenshots are read by
  // file URL from a small decode page (queue 198 item 1): a data URL of a 4x screenshot failed in the page (the context was destroyed)
  await shot(copy, 'copy');
  await shot(master, 'master');
  const pngA = path.join(dir, 'copy.png');
  const pngM = path.join(dir, 'master.png');
  const dec = path.join(dir, 'dec.html');
  fs.writeFileSync(dec, `<!doctype html><html><body><img id="a" src="file://${pngA}"><img id="m" src="file://${pngM}"></body></html>`);
  await pg.goto('file://' + dec, { waitUntil: 'load' });
  const px = await pg.evaluate(async () => {
    const get = async (id) => { const i = document.getElementById(id); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return Array.from(g.getImageData(0, 0, c.width, c.height).data); };
    return [await get('a'), await get('m')];
  });
  const [pa, pm] = px.map((x) => Uint8ClampedArray.from(x));
  // compare RGB only (alpha is 255 for both)
  const ra = []; const rm = [];
  for (let i = 0; i < pa.length; i += 4) { ra.push(pa[i], pa[i + 1], pa[i + 2]); rm.push(pm[i], pm[i + 1], pm[i + 2]); }
  console.log(`${path.basename(copy)} at ${cssW}x${H} css @${dpr}: ${psnr(ra, rm).toFixed(2)} dB`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
