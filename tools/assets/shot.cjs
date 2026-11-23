// Takes a screenshot of each route as it loads (no play), for checking a backdrop or layout without writing a one-off script.
//
// Usage: node tools/assets/shot.cjs <out-dir> <width> <height> [--prefix=stage-] [routeId ...]
//   routeId   the id after #/ in the app's address (baccarat, plinko, pride ...). With none, every route linked from the lobby is captured.
//   --prefix  a string put in front of each file name (--prefix=stage- writes stage-baccarat.png)
// Serves the working directory itself, so run it from the repo root. Needs Playwright with Chromium (npm i -g playwright).
// It prints any page error it sees. Run with the width of a phone (390, or 320 for the narrowest) as well as a desktop width.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const prefix = (args.find((a) => a.startsWith('--prefix=')) || '').slice(9);
const [outDir, width, height, ...rest] = args.filter((a) => !a.startsWith('--prefix='));
if (!outDir || !width || !height) {
  console.error('Usage: node tools/assets/shot.cjs <out-dir> <width> <height> [--prefix=stage-] [routeId ...]');
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = rest;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]);
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const id of routes) {
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, `${prefix}${id}.png`) });
  }
  console.log(`${routes.length} screenshot(s) in ${outDir}; page errors: ${errors.length ? JSON.stringify(errors) : 'none'}`);
  await browser.close();
  server.close();
});
