// Horse Race sky and grandstand picture (art lane, 2026-12-24): on both race routes the track's top band is the sky and grandstand
// picture (assets/horses/race-stage-528.webp, decoded at 528 px wide), it spans the full track width and sits above the lanes, and the
// six lanes keep their 38 px height. Opens horses and horsesboost at 320, 390 and 1280 px (320 is the narrow track padding of app.css)
// and exits 1 on any failure. Usage: node tools/playtest/race-stage-art.cjs (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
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
            const band = track.getBoundingClientRect();
            const b = cs.display !== 'none' && cs.content !== 'none' ? { h: parseFloat(cs.height), bg: cs.backgroundImage } : null;
            // the band is a grid item, so its rect is the box it paints
            const pseudoBox = b ? (() => {
              const first = track.querySelector('.hr-lane');
              const lane = first.getBoundingClientRect();
              return { laneTop: lane.top, laneH: lane.height, trackLeft: band.left, trackW: track.clientWidth, trackTop: band.top };
            })() : null;
            return { lanes: track.querySelectorAll('.hr-lane').length, band: b, box: pseudoBox };
          });
          if (m.missing) { failures.push(`${tag}: no .hr-track`); continue; }
          if (!m.band) { failures.push(`${tag}: the track's top band (::before) is not painted`); continue; }
          if (!m.band.bg.includes('race-stage-')) failures.push(`${tag}: band has no sky and grandstand picture (${m.band.bg.slice(0, 80)})`);
          if (m.band.h !== 72) failures.push(`${tag}: band is ${m.band.h} px tall, want 72`);
          if (m.lanes !== 6) failures.push(`${tag}: ${m.lanes} lanes, want 6`);
          if (m.box && Math.abs(m.box.laneH - 38) > 0.5) failures.push(`${tag}: lane is ${m.box.laneH} px tall, want 38`);
          // the picture is decoded at the lane width (528) by a fresh image load from the same file
          const decoded = await page.evaluate(() => new Promise((resolve) => {
            const im = new Image();
            im.onload = () => resolve(im.naturalWidth);
            im.onerror = () => resolve(0);
            im.src = new URL('assets/horses/race-stage-528.webp', location.href).href;
          }));
          if (decoded !== 528) failures.push(`${tag}: race-stage-528.webp does not decode at 528 px (got ${decoded})`);
          // the band lies above the first lane and spans the track's full inner width
          const geo = await page.evaluate(() => {
            const track = document.querySelector('.hr-track');
            const lane = track.querySelector('.hr-lane').getBoundingClientRect();
            const tcs = getComputedStyle(track);
            const style = getComputedStyle(track, '::before');
            const h = parseFloat(style.height);
            // the band starts at the padding edge (border top + padding top + its negative top margin) and is as wide as the padding box
            const bandTop = track.getBoundingClientRect().top + parseFloat(tcs.borderTopWidth) + parseFloat(tcs.paddingTop) + parseFloat(style.marginTop);
            // a grid item's border box is its content box minus its margins (the margins are negative), so it is the padding box
            const content = track.clientWidth - parseFloat(tcs.paddingLeft) - parseFloat(tcs.paddingRight);
            const w = content - parseFloat(style.marginLeft) - parseFloat(style.marginRight);
            return { bandBottom: bandTop + h, laneTop: lane.top, width: w, inner: track.clientWidth };
          });
          if (geo.bandBottom > geo.laneTop + 0.5) failures.push(`${tag}: band (bottom ${geo.bandBottom.toFixed(1)}) overlaps the first lane (top ${geo.laneTop.toFixed(1)})`);
          if (Math.abs(geo.width - geo.inner) > 1.5) failures.push(`${tag}: band is ${geo.width.toFixed(1)} px wide, track inner is ${geo.inner} px`);
        } catch (e) {
          failures.push(`${tag}: ${e.message.split('\n')[0]}`);
        } finally {
          await page.close();
        }
      }
    }
  } finally { await browser.close(); server.close(); }
  if (failures.length) { console.log('FAIL\n' + failures.join('\n')); process.exit(1); }
  console.log('PASS horses and horsesboost at 320, 390 and 1280: sky and grandstand band above the lanes');
});
