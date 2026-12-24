// Horse Race sky and grandstand picture (art lane, 2026-12-24): on both race routes the track's top band is the sky and grandstand
// picture (assets/horses/race-stage-528.webp, decoded at 528 px wide). The band is checked on painted pixels, not on computed
// numbers: the track is screenshotted with the band shown and with its ::before hidden by visibility (which keeps the layout), and
// the two renders are compared. The band rows must change across the width, the gap under the band and every lane must not change,
// so the band is painted exactly where it claims and never over a lane. Opens horses and horsesboost at 320, 390 and 1280 px
// (320 is the narrow track padding of app.css) and exits 1 on any failure. Usage: node tools/playtest/race-stage-art.cjs
// (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
// the share of band pixels that must differ between the band-shown and band-hidden renders
const BAND_MIN_CHANGED = 0.5;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
// Compares two PNG renders of the track in the browser: returns the changed share of the band rows, the gap rows under the band and
// each lane's rows. Columns 24 px in from each side are skipped so the rounded track corners are not counted.
async function paintCompare(page) {
  const geo = await page.evaluate(() => {
    const track = document.querySelector('.hr-track');
    const tr = track.getBoundingClientRect();
    const tcs = getComputedStyle(track), bcs = getComputedStyle(track, '::before');
    const bandTop = parseFloat(tcs.borderTopWidth) + parseFloat(tcs.paddingTop) + parseFloat(bcs.marginTop);
    const lanes = [...track.querySelectorAll('.hr-lane')].map((l) => { const r = l.getBoundingClientRect(); return [r.top - tr.top, r.bottom - tr.top]; });
    return { bandTop, bandBottom: bandTop + parseFloat(bcs.height), lanes };
  });
  await page.evaluate(() => { const s = document.createElement('style'); s.id = 'band-probe'; s.textContent = '.hr-track::before{visibility:hidden !important}'; document.head.appendChild(s); });
  const off = (await page.locator('.hr-track').screenshot({ animations: 'disabled' })).toString('base64');
  await page.evaluate(() => document.getElementById('band-probe').remove());
  const on = (await page.locator('.hr-track').screenshot({ animations: 'disabled' })).toString('base64');
  return page.evaluate(async ({ on, off, geo }) => {
    const load = (b64) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + b64; });
    const [a, b] = await Promise.all([load(on), load(off)]);
    const w = a.naturalWidth, h = a.naturalHeight;
    const grab = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const pa = grab(a), pb = grab(b);
    const changed = (y0, y1) => {
      let n = 0, d = 0;
      for (let y = Math.max(0, Math.ceil(y0)); y < Math.min(h, Math.floor(y1)); y++) {
        for (let x = 24; x < w - 24; x++) {
          const i = (y * w + x) * 4; n++;
          if (pa[i] !== pb[i] || pa[i + 1] !== pb[i + 1] || pa[i + 2] !== pb[i + 2] || pa[i + 3] !== pb[i + 3]) d++;
        }
      }
      return n ? d / n : 0;
    };
    return {
      w, h,
      band: changed(geo.bandTop + 4, geo.bandBottom - 4),
      gap: geo.lanes.length ? changed(geo.bandBottom + 1, geo.lanes[0][0] - 1) : 0,
      lanes: geo.lanes.map(([t, bt]) => changed(t + 3, bt - 3)),
      laneTop: geo.lanes.length ? geo.lanes[0][0] : null,
      bandBottom: geo.bandBottom,
    };
  }, { on, off, geo });
}
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const failures = [];
  try {
    for (const id of ['horses', 'horsesboost']) {
      for (const width of [320, 390, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        const tag = `${id}@${width}`;
        try {
          await page.goto(base + '#/' + id, { waitUntil: 'load' });
          await page.waitForTimeout(800);
          const m = await page.evaluate(() => {
            const track = document.querySelector('.hr-track');
            if (!track) return { missing: true };
            const cs = getComputedStyle(track, '::before');
            const b = cs.display !== 'none' && cs.content !== 'none' ? { h: parseFloat(cs.height), bg: cs.backgroundImage } : null;
            const first = track.querySelector('.hr-lane');
            return { lanes: track.querySelectorAll('.hr-lane').length, band: b, laneH: first ? first.getBoundingClientRect().height : null };
          });
          if (m.missing) { failures.push(`${tag}: no .hr-track`); continue; }
          if (!m.band) { failures.push(`${tag}: the track's top band (::before) is not painted`); continue; }
          if (!m.band.bg.includes('race-stage-')) failures.push(`${tag}: band has no sky and grandstand picture (${m.band.bg.slice(0, 80)})`);
          if (m.band.h !== 72) failures.push(`${tag}: band is ${m.band.h} px tall, want 72`);
          if (m.lanes !== 6) failures.push(`${tag}: ${m.lanes} lanes, want 6`);
          if (m.laneH !== null && Math.abs(m.laneH - 38) > 0.5) failures.push(`${tag}: lane is ${m.laneH} px tall, want 38`);
          // the picture is the 528 px file, decoded by a fresh image load from the same path
          const decoded = await page.evaluate(() => new Promise((resolve) => {
            const im = new Image();
            im.onload = () => resolve(im.naturalWidth);
            im.onerror = () => resolve(0);
            im.src = new URL('assets/horses/race-stage-528.webp', location.href).href;
          }));
          if (decoded !== 528) failures.push(`${tag}: race-stage-528.webp does not decode at 528 px (got ${decoded})`);
          // measured paint: band rows change across the width, the gap and the lanes do not
          const p = await paintCompare(page);
          console.log(`${tag}: band changed ${p.band.toFixed(3)}, gap ${p.gap.toFixed(3)}, lanes ${p.lanes.map((x) => x.toFixed(3)).join(' ')}`);
          if (p.band < BAND_MIN_CHANGED) failures.push(`${tag}: only ${(p.band * 100).toFixed(0)}% of the band rows are painted by the picture (want at least ${BAND_MIN_CHANGED * 100}%)`);
          if (p.gap > 0) failures.push(`${tag}: the gap under the band changed (${(p.gap * 100).toFixed(1)}%), so the band is not 72 px tall or is misplaced`);
          p.lanes.forEach((x, i) => { if (x > 0) failures.push(`${tag}: lane ${i + 1} changed (${(x * 100).toFixed(1)}%), so the band paints over a lane`); });
        } catch (e) {
          failures.push(`${tag}: ${e.message.split('\n')[0]}`);
        } finally {
          await page.close();
        }
      }
    }
  } finally { await browser.close(); server.close(); }
  if (failures.length) { console.log('FAIL\n' + failures.join('\n')); process.exit(1); }
  console.log('PASS horses and horsesboost at 320, 390 and 1280: sky and grandstand band painted above the lanes');
});
