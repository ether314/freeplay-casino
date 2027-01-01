// Horse Race sizes: on a desktop the lanes are tall enough for the horses, each horse fills its lane, and its number sits on a
// saddle cloth in the horse's silk colour. On a phone, upright or on its side, the lanes keep their 38 px height (no height to spare there).
// This measures the horses at the start; tools/playtest/horse-stage.cjs checks the finish.
// Checks both Horse Race and Horse Race Boost. Usage: node tools/playtest/horses-size.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const DESKTOP = { laneMin: 52, horseMinW: 64, horseMinH: 46 };
const PHONE = { laneMin: 38, laneMax: 38, horseMinW: 40, horseMinH: 30 };
const VIEWS = [
  { name: 'desktop', w: 1280, h: 800, ...DESKTOP },
  { name: 'desktop-narrow', w: 561, h: 800, ...DESKTOP },
  { name: 'phone', w: 390, h: 844, ...PHONE },
  { name: 'landscape', w: 844, h: 390, ...PHONE },
  { name: 'landscape-narrow', w: 600, h: 430, ...PHONE },
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  const fails = [];
  try {
    for (const id of ['horses', 'horsesboost']) {
      for (const v of VIEWS) {
        const tag = `${id} at ${v.w} by ${v.h} px`;
        const page = await browser.newPage({ viewport: { width: v.w, height: v.h } });
        await page.goto(base + '#/' + id, { waitUntil: 'load' });
        await page.waitForTimeout(800);
        const m = await page.evaluate(() => {
          const track = document.querySelector('.hr-track');
          const lanes = [...track.querySelectorAll('.hr-lane')];
          return lanes.map((lane) => {
            const lr = lane.getBoundingClientRect();
            const horse = lane.querySelector('.hr-horse');
            const hr = horse.getBoundingClientRect();
            const cloth = horse.querySelector('.hr-cloth');
            const cr = cloth ? cloth.getBoundingClientRect() : null;
            return {
              laneH: lr.height,
              horseW: hr.width,
              horseH: hr.height,
              horseInside: hr.top >= lr.top && hr.bottom <= lr.bottom && hr.left >= lr.left && hr.right <= lr.right,
              number: horse.textContent.trim(),
              clothText: cloth ? cloth.textContent.trim() : null,
              clothBg: cloth ? getComputedStyle(cloth).backgroundColor : null,
              clothInside: cr ? cr.top >= hr.top && cr.bottom <= hr.bottom && cr.left >= hr.left && cr.right <= hr.right : false,
              clothH: cr ? cr.height : 0,
            };
          });
        });
        out[`${id}-${v.name}`] = m.slice(0, 2);
        if (m.length !== 6) fails.push(`${tag}: ${m.length} lanes, want 6`);
        m.forEach((l, i) => {
          const at = `${tag}, lane ${i + 1}`;
          if (l.laneH < (v.laneMin || 0) || (v.laneMax && l.laneH > v.laneMax)) fails.push(`${at}: lane ${l.laneH} px tall, want ${v.laneMin}${v.laneMax ? ' to ' + v.laneMax : ' or more'}`);
          if (l.horseW < v.horseMinW || l.horseH < v.horseMinH) fails.push(`${at}: horse ${l.horseW} by ${l.horseH} px, want at least ${v.horseMinW} by ${v.horseMinH}`);
          if (!l.horseInside) fails.push(`${at}: the horse spills out of its lane`);
          if (l.clothText !== String(i + 1)) fails.push(`${at}: the saddle cloth reads "${l.clothText}", want "${i + 1}"`);
          if (l.clothBg !== 'rgb(255, 253, 246)') fails.push(`${at}: the saddle cloth background is ${l.clothBg}, want the cream cloth`);
          if (!l.clothInside) fails.push(`${at}: the saddle cloth is not on the horse`);
        });
        await page.close();
      }
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  if (fails.length) { console.log('FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('OK horse sizes');
});
