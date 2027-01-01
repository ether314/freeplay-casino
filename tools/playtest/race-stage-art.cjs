// Horse Race sky and grandstand picture (art lane, 2026-12-24). On horses and horsesboost the track's top band is the sky and
// grandstand picture: assets/horses/race-stage-556.webp at 1x and race-stage-1112.webp at 2x (the desktop band is 556 CSS px wide).
// At 560 px and below the band is a 36 px strip (race-stage-phone-720.webp); the check then requires that strip and the lanes 26 px
// lower (36 px band less the 14 px of track padding and border it covers, plus the 4 px gap). The Race button's fold is checked in horses.cjs. Above 560 px the band is checked on painted pixels, not on
// computed numbers: the track is screenshotted with the band shown and with its ::before hidden by visibility (which keeps the
// layout), and the two renders are compared. The band rows must change across the width, the gap under the band and every lane
// must not change. Every race-stage url the page resolves must decode at the width its file name says. Cases: 320, 390 (phones),
// 1280 at 1x and 1280 at 2x. Exits 1 on any failure. Usage: node tools/playtest/race-stage-art.cjs (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
// the share of band pixels that must differ between the band-shown and band-hidden renders
const BAND_MIN_CHANGED = 0.5;
const PHONE_MAX = 560;     // at this width and below the band is a 36 px race-stage-phone-720.webp strip, not hidden (css/horses.css)
const CASES = [{ width: 320, dpr: 1 }, { width: 390, dpr: 1 }, { width: 1280, dpr: 1 }, { width: 1280, dpr: 2 }];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
// Compares two PNG renders of the track in the browser: returns the changed share of the band rows, the gap rows under the band and
// each lane's rows. Geometry is scaled to device pixels. Columns 24 px in from each side are skipped so the rounded corners are not counted.
async function paintCompare(page) {
  const geo = await page.evaluate(() => {
    const k = window.devicePixelRatio || 1;
    const track = document.querySelector('.hr-track');
    const tr = track.getBoundingClientRect();
    const tcs = getComputedStyle(track), bcs = getComputedStyle(track, '::before');
    const bandTop = parseFloat(tcs.borderTopWidth) + parseFloat(tcs.paddingTop) + parseFloat(bcs.marginTop);
    const lanes = [...track.querySelectorAll('.hr-lane')].map((l) => { const r = l.getBoundingClientRect(); return [(r.top - tr.top) * k, (r.bottom - tr.top) * k]; });
    return { k, bandTop: bandTop * k, bandBottom: (bandTop + parseFloat(bcs.height)) * k, lanes };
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
      gap: geo.lanes.length ? changed(geo.bandBottom + geo.k, geo.lanes[0][0] - geo.k) : 0,
      lanes: geo.lanes.map(([t, bt]) => changed(t + 3, bt - 3)),
    };
  }, { on, off, geo });
}
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const failures = [];
  try {
    // both picture files, loaded directly: each must decode at the width its name says
    const page0 = await browser.newPage({ viewport: { width: 1280, height: 844 } });
    await page0.goto(base + '#/horses', { waitUntil: 'load' });
    const files = await page0.evaluate(async () => Promise.all([[556, 'race-stage-556.webp'], [1112, 'race-stage-1112.webp'], [720, 'race-stage-phone-720.webp']].map(([n, f]) => new Promise((res) => {
      const im = new Image(); im.onload = () => res([n, f, im.naturalWidth]); im.onerror = () => res([n, f, 0]);
      im.src = new URL(`assets/horses/${f}`, location.href).href;
    }))));
    for (const [n, f, w] of files) if (w !== n) failures.push(`${f} decodes at ${w} px, want ${n}`);
    await page0.close();
    for (const id of ['horses', 'horsesboost']) {
      for (const c of CASES) {
        const tag = `${id}@${c.width}${c.dpr > 1 ? 'x' + c.dpr : ''}`;
        const page = await browser.newPage({ viewport: { width: c.width, height: 844 }, deviceScaleFactor: c.dpr });
        try {
          await page.goto(base + '#/' + id, { waitUntil: 'load' });
          await page.waitForTimeout(800);
          const m = await page.evaluate(() => {
            const track = document.querySelector('.hr-track');
            if (!track) return { missing: true };
            const tcs = getComputedStyle(track), cs = getComputedStyle(track, '::before');
            const tr = track.getBoundingClientRect();
            const first = track.querySelector('.hr-lane');
            return {
              lanes: track.querySelectorAll('.hr-lane').length,
              shown: cs.display !== 'none' && cs.content !== 'none',
              h: parseFloat(cs.height), bg: cs.backgroundImage,
              laneH: first ? first.getBoundingClientRect().height : null,
              laneTop: first ? first.getBoundingClientRect().top - tr.top - (parseFloat(tcs.borderTopWidth) + parseFloat(tcs.paddingTop)) : null,
              dpr: window.devicePixelRatio,
            };
          });
          if (m.missing) { failures.push(`${tag}: no .hr-track`); continue; }
          if (m.lanes !== 6) failures.push(`${tag}: ${m.lanes} lanes, want 6`);
          const wantLane = c.width <= PHONE_MAX ? 38 : 56; // every case is 844 px tall; css/horses.css draws the taller lanes on a desktop
          if (m.laneH !== null && Math.abs(m.laneH - wantLane) > 0.5) failures.push(`${tag}: lane is ${m.laneH} px tall, want ${wantLane}`);
          if (c.width <= PHONE_MAX) {
            // phones: a 36 px strip of the same picture (race-stage-phone-720.webp) above the lanes; the lanes move down 26 px
            // (36 px band less the 14 px of padding and border it covers, plus the 4 px track gap), and the Race button still ends above the fold (horses.cjs checks that)
            if (!m.shown) failures.push(`${tag}: the phone band (::before) is not painted`);
            if (m.shown && m.h !== 36) failures.push(`${tag}: phone band is ${m.h} px tall, want 36`);
            if (m.shown && !m.bg.includes('race-stage-phone-720.webp')) failures.push(`${tag}: phone band is not race-stage-phone-720.webp (${m.bg.slice(0, 120)})`);
            if (m.laneTop === null || Math.abs(m.laneTop - 26) > 0.5) failures.push(`${tag}: the first lane sits ${m.laneTop} px below the track's top, want 26 (36 px band less 14 px padding and border, plus 4 px gap)`);
            console.log(`${tag}: phone band ${m.h} px, lanes ${m.laneTop} px below the track top`);
            continue;
          }
          if (!m.shown) { failures.push(`${tag}: the track's top band (::before) is not painted`); continue; }
          const want = m.dpr >= 2 ? 1112 : 556;
          if (!m.bg.includes(`race-stage-${want}.webp`)) failures.push(`${tag}: band picture is not race-stage-${want}.webp (${m.bg.slice(0, 120)})`);
          if (m.h !== 72) failures.push(`${tag}: band is ${m.h} px tall, want 72`);
          // every race-stage url the computed background resolves must decode at the width in its name
          const urls = [...m.bg.matchAll(/url\("?([^")]+)"?\)/g)].map((x) => x[1]).filter((u) => u.includes('race-stage-'));
          if (!urls.length) failures.push(`${tag}: the band has no race-stage picture`);
          const dec = await page.evaluate((list) => Promise.all(list.map((u) => new Promise((res) => {
            const im = new Image(); im.onload = () => res({ u, w: im.naturalWidth }); im.onerror = () => res({ u, w: 0 }); im.src = u;
          }))), urls);
          for (const d of dec) {
            const n = (d.u.match(/race-stage-(\d+)\.webp/) || [])[1];
            if (!n || d.w !== +n) failures.push(`${tag}: ${d.u.split('/').pop()} decodes at ${d.w} px, want its name's width`);
          }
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
  console.log('PASS horses and horsesboost: sky and grandstand band above the lanes at 1280 (1x and 2x); a 36 px phone strip at 320 and 390');
});
