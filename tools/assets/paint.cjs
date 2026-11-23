// How long a visitor on a slow connection waits: first paint, and the time until the route's content is on screen.
//
// Loads a route cold, `--runs` times, in a fresh browser context each time, on a throttled connection (Chromium's network emulation: `fast3g` is 1.6 Mbit/s down with 150 ms of latency, `slow4g` is
// 4 Mbit/s with 100 ms) from a server that gzips html, css, js and svg as `nginx.conf` does and speaks HTTP/1.1 (six connections at a time, so a page of 250 small files pays for every round trip; over
// HTTP/2 the gap between many small files and few is smaller, and this tool does not measure that). Prints the median and range of both times.
//
// "First paint" is `first-contentful-paint`. "On screen" is the first moment the app's `<main id="main">` has a child and is at least 50 px tall, polled every 20 ms from before the page's scripts run.
// "Pictures" is the first moment after that when every `<img>` in `#main` has decoded (a route with none prints a dash): the lobby tiles' art arriving, which is what the visitor is waiting to look at.
//
// Usage: node tools/assets/paint.cjs [--dir=.] [--runs=5] [--profile=fast3g|slow4g] [routeId ...]      (the id - is the lobby; default: dice)
// --dir serves another copy of the repo (`git archive <commit> | tar -x -C /tmp/x`), which is how two versions are compared. Run it from the repo root. Needs Playwright with Chromium.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const dir = path.resolve(flag('dir', '.'));
const runs = +flag('runs', 5);
const profile = flag('profile', 'fast3g');
const routes = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));
if (!routes.length) routes.push('dice');
const P = { fast3g: { latency: 150, down: 1.6e6 / 8, up: 750e3 / 8 }, slow4g: { latency: 100, down: 4e6 / 8, up: 1.5e6 / 8 } }[profile];
if (!P) { console.error('--profile must be fast3g or slow4g'); process.exit(2); }

const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const GZ = new Set(['text/html', 'application/javascript', 'text/css', 'image/svg+xml']);
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    const type = types[path.extname(p)] || 'application/octet-stream';
    const headers = { 'content-type': type };
    let body = data;
    if (GZ.has(type) && data.length >= 256 && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(data, { level: 6 }); headers['content-encoding'] = 'gzip'; }
    res.writeHead(200, headers);
    res.end(body);
  });
});
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ms = (n) => String(Math.round(n)).padStart(5);
  console.log(`${path.relative(process.cwd(), dir) || '.'}  ${profile}, ${runs} cold load(s) per route, gzip as nginx.conf, HTTP/1.1`);
  for (const id of routes) {
    const first = [], ready = [], pics = [];
    let requests = 0;
    for (let i = 0; i < runs; i++) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        window.__ready = null;
        window.__pics = null;
        const t = setInterval(() => {
          const v = document.getElementById('main');
          if (v && v.children.length && v.getBoundingClientRect().height > 50 && window.__ready === null) window.__ready = performance.now();
          const imgs = v ? [...v.querySelectorAll('img')] : [];
          if (window.__ready !== null && window.__pics === null && imgs.length && imgs.every((i) => i.complete && i.naturalWidth)) window.__pics = performance.now();
          if (window.__ready !== null && window.__pics !== null) clearInterval(t);
        }, 20);
      });
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: P.latency, downloadThroughput: P.down, uploadThroughput: P.up });
      let n = 0;
      page.on('request', () => { n++; });
      await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0 && window.__ready !== null, null, { timeout: 180000 });
      first.push(await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0].startTime));
      ready.push(await page.evaluate(() => window.__ready));
      await page.waitForFunction(() => window.__pics !== null, null, { timeout: 8000 }).catch(() => {}); // a route with no pictures never sets it
      pics.push(await page.evaluate(() => window.__pics));
      requests = n;
      await ctx.close();
    }
    console.log(`${(id || '(lobby)').padEnd(14)} first paint ${ms(median(first))} ms (${ms(Math.min(...first)).trim()} to ${ms(Math.max(...first)).trim()})   on screen ${ms(median(ready))} ms (${ms(Math.min(...ready)).trim()} to ${ms(Math.max(...ready)).trim()})   ${pics.every((p) => p === null) ? 'pictures      -' : `pictures ${ms(median(pics.filter((p) => p !== null)))} ms`}   ${requests} requests`);
  }
  await browser.close();
  server.close();
});
