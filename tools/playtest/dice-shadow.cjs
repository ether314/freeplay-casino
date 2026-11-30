// The drop shadow on the play faces (css/dice.css: `filter: drop-shadow` on each .die-face). A Chuck-a-luck roll tumbles: eight
// steps, each one changing every die's glyph, which swaps its picture (js/dice-faces.js). This times the frames of that tumble
// on a phone (390 px, 3x) under a 4x CPU throttle, with the shadow and with it turned off, five times each, alternating.
// Prints the median frame time per tumble step for each case and their difference.
//
// Usage: node tools/playtest/dice-shadow.cjs
// The bar (art lane, round one hundred and forty-five, RE): no change unless the shadow adds more than 4 ms to a frame.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(`${base}#/chuckaluck`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.ck-die img.die-face').length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  // one tumble: eight steps, each sets every die to a random glyph and waits for the frame that paints it
  const tumble = () => page.evaluate(async () => {
    const boxes = [...document.querySelectorAll('.ck-die')];
    const glyphs = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    for (let i = 0; i < 8; i++) {
      boxes.forEach((d) => (d.textContent = glyphs[Math.floor(Math.random() * 6)]));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
  });
  // the paint and layout time the timeline records while the tumble runs (a frame at 60 Hz is 16.7 ms, too coarse for a 4 ms bar)
  const traced = async (fn) => {
    const events = [];
    const onData = (e) => events.push(...e.value);
    cdp.on('Tracing.dataCollected', onData);
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
    await fn();
    await cdp.send('Tracing.end');
    await done;
    cdp.off('Tracing.dataCollected', onData);
    let paint = 0;
    for (const ev of events) if (ev.ph === 'X' && ev.name === 'Paint' && typeof ev.dur === 'number') paint += ev.dur;
    return paint / 1000;
  };
  const shadowOff = () => page.evaluate(() => { const s = document.createElement('style'); s.id = 'no-shadow'; s.textContent = '.ck-die .die-face { filter: none !important; }'; document.head.appendChild(s); });
  const shadowOn = () => page.evaluate(() => document.getElementById('no-shadow')?.remove());

  const withShadow = [];
  const withoutShadow = [];
  for (let trial = 0; trial < 5; trial++) {
    await shadowOn();
    withShadow.push((await traced(tumble)) / 8);
    await shadowOff();
    withoutShadow.push((await traced(tumble)) / 8);
  }
  await shadowOn();
  const onMed = median(withShadow);
  const offMed = median(withoutShadow);
  console.log(`paint per tumble step, shadow on:  median ${onMed.toFixed(2)} ms (5 tumbles of 8 steps)`);
  console.log(`paint per tumble step, shadow off: median ${offMed.toFixed(2)} ms`);
  console.log(`difference: ${(onMed - offMed).toFixed(2)} ms per step; bar 4 ms: ${onMed - offMed > 4 ? 'over (the shadow costs frames)' : 'under (no change)'}`);
  await browser.close();
  server.close();
});
