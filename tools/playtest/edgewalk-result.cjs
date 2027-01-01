// Edge Walk's result after a walk (art lane, 2026-11-25). The layout audit's screenshots show the idle track, because the walk only resolves after
// a pick and a Walk. This check picks "Reach +2 first", presses Walk, waits for the walk to end (the result line is no longer "Walking…"),
// and screenshots the track, the walker and the result at 390 px (2x). It proves a walk resolves: the result line says "as you picked" or
// "Not this time".
//
// Usage: node tools/playtest/edgewalk-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/edgewalk-result-390.png. Exit 0 when the walk resolves.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'edgewalk-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/edgewalk', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const walk = page.getByRole('button', { name: 'Walk', exact: true }).first();
    const result = page.locator('.dice-message').first();
    // a walk is random: repeat until it wins, so the check sees the win burst (the coins only fly on a win)
    let text = '';
    for (let attempt = 0; attempt < 12 && !/as you picked/.test(text); attempt++) {
      await page.locator('button.ew-pick', { hasText: 'Reach +2 first' }).first().click();
      await page.waitForTimeout(150);
      await walk.waitFor({ state: 'visible' });
      await walk.click();
      // the walk takes a few flips; wait until the result line is no longer "Walking…"
      await page.waitForFunction(() => {
        const m = document.querySelector('.dice-message');
        return m && !/Walking/.test(m.textContent || '') && /(as you picked|Not this time)/.test(m.textContent || '');
      }, null, { timeout: 20000 });
      text = ((await result.textContent()) || '').trim();
    }
    console.log(`result line: "${text}"`);
    if (!/as you picked/.test(text)) throw new Error('no win in 12 walks, so the win burst was not checked');
    // the win burst must not paint over the result line or the balance: every visible canvas is checked against both rectangles
    // the check must see the burst itself: a win with no visible fountain canvas would pass the overlap test vacuously
    const { fountains, hits } = await page.evaluate(() => {
      const rect = (el) => el.getBoundingClientRect();
      const msg = rect(document.querySelector('.dice-message'));
      const pill = document.querySelector('.bal-num')?.closest('.pill');
      const keep = [['the result line', msg], ...(pill ? [['the balance', rect(pill)]] : [])];
      const found = [];
      let fountains = 0;
      for (const c of document.querySelectorAll('canvas.fx-canvas')) {
        const r = rect(c);
        if (r.width === 0 || r.height === 0) continue;
        if (c.classList.contains('fx-fountain')) fountains++;
        for (const [name, k] of keep) {
          const w = Math.min(r.right, k.right) - Math.max(r.left, k.left);
          const tall = Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top);
          if (w > 0 && tall > 0) found.push(name);
        }
      }
      return { fountains, hits: [...new Set(found)] };
    });
    if (!fountains) throw new Error('no visible win burst (canvas.fx-fountain) after a win, so the overlap was not checked');
    console.log(`win burst fountains on screen: ${fountains}`);
    console.log(`win burst over: ${hits.length ? hits.join(', ') : 'neither'}`);
    if (hits.length) throw new Error(`the win burst paints over ${hits.join(' and ')} at 390 px`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`screenshot: ${out}`);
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
