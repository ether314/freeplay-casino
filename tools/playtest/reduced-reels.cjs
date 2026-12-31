// Checks the reel spin under reduced motion (round-twenty-five item UB): one plain ease with two keyframes, and the full
// wind-up, blur and overshoot (four keyframes) with normal motion. No page errors either way. Run from the repo root:
//   node tools/playtest/reduced-reels.cjs
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.cwd();
const types = { '.webp': 'image/webp', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
}).listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const out = {};
  for (const mode of ['reduce', 'no-preference']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: mode });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(base + '#/slots', { waitUntil: 'load' });
    await pg.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    await pg.waitForTimeout(400);
    await pg.evaluate(() => document.querySelector('.btn-spin')?.click());
    await pg.waitForTimeout(150);
    out[mode] = await pg.evaluate(() => { const a = document.querySelector('.reel .strip')?.getAnimations?.()[0]; return a ? { keyframes: a.effect.getKeyframes().length, easing: a.effect.getTiming().easing } : 'no animation'; });
    out[mode + '_errors'] = errs.length;
    await ctx.close();
  }
  console.log(JSON.stringify(out));
  await b.close(); server.close();
});
