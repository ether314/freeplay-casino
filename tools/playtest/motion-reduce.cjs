// The art's animations under the reduced-motion setting (art lane, 2026-11-24). With `prefers-reduced-motion: reduce`, no endless animation may run on the
// lobby or on the art-heavy game screens (the rays, the coin bob, the twinkle, the bulb ring, the idle glow). A finite fade or transition may still run (it ends).
// The check counts the running animations on each page with the setting on, and fails if any is endless. It also reports the same count without the setting, so a
// failure can be read against the default. Run from the repo root: node tools/playtest/motion-reduce.cjs     (needs Playwright with Chromium; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const ROUTES = ['', 'slots', 'gem3d', 'blackjack', 'pride', 'roulette', 'horses', 'girls'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let endless = 0;
  for (const route of ROUTES) {
    const counts = {};
    for (const reduce of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce });
      const page = await ctx.newPage();
      await page.goto(base + (route ? '#/' + route : ''), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      counts[reduce] = await page.evaluate(() => {
        const anims = document.getAnimations().filter((a) => a.playState === 'running');
        const endless = anims.filter((a) => a.effect && a.effect.getComputedTiming().iterations === Infinity);
        return { running: anims.length, endless: endless.length, names: [...new Set(endless.map((a) => a.animationName || 'transition'))].slice(0, 6) };
      });
      await ctx.close();
    }
    const r = counts.reduce;
    endless += r.endless;
    console.log(`${(route || 'lobby').padEnd(10)} default: ${counts['no-preference'].endless} endless of ${counts['no-preference'].running} running; reduced motion: ${r.endless} endless of ${r.running} running${r.endless ? ` (${r.names.join(', ')})` : ''}`);
  }
  await browser.close();
  server.close();
  console.log(endless ? `${endless} endless animation(s) run under reduced motion` : 'no endless animation runs under reduced motion');
  process.exitCode = endless ? 1 : 0;
})();
