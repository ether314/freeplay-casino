// The lobby hero's frames (art lane, 2026-11-25). The hero's gems (the coin, the diamond and the ruby) orbit, so one screenshot can miss the ruby.
// This check loads the lobby at WIDTH px (default 320) and DPR 3, waits for the hero's 3D canvas, and saves FRAMES screenshots of the hero card,
// STEP ms apart, into the output folder, so a contact sheet shows where each gem goes. It fails if the hero card does not render or the page errors.
//
// Usage: [WIDTH=320] [FRAMES=6] [STEP=1200] node tools/playtest/hero-frames.cjs <outDir>   (run from the repo root; needs Playwright; about 15 s)
//        writes <outDir>/frame-1.png ... frame-N.png. Read them together, e.g. as a grid with PIL.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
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
  const outDir = process.argv[2];
  const width = Number(process.env.WIDTH) || 320;
  const frames = Number(process.env.FRAMES) || 6;
  const step = Number(process.env.STEP) || 1200;
  if (!outDir) { console.log('usage: node tools/playtest/hero-frames.cjs <outDir>'); server.close(); process.exit(2); }
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 3 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/', { waitUntil: 'load' });
    // the hero's 3D canvas is mounted after its module loads
    await page.waitForFunction(() => {
      const c = document.querySelector('.hero-card canvas');
      return c && c.width > 0;
    }, null, { timeout: 60000 });
    await page.waitForTimeout(800);
    const card = page.locator('.hero-card').first();
    for (let i = 1; i <= frames; i++) {
      await card.screenshot({ path: path.join(outDir, `frame-${i}.png`) });
      if (i < frames) await page.waitForTimeout(step);
    }
    console.log(`${frames} frames at ${width} px (DPR 3) in ${outDir}`);
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    ok = true;
  } catch (e) {
    console.log(`FAIL: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
