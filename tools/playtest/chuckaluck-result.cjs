// Chuck-a-luck's result after a roll (art lane, 2026-11-25). The layout audit's screenshots show the dice at their start face, because the roll
// only shows its faces after a number and a Roll. The faces are the Unicode die glyphs. This check picks the number 3, presses Roll, waits for the result line (it is no longer
// "Rolling…"), and screenshots the three dice and the match result at 390 px (2x). It proves a roll resolves: three die faces (1 to 6) show.
//
// Usage: node tools/playtest/chuckaluck-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/chuckaluck-result-390.png. Exit 0 when the three faces show.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'chuckaluck-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/chuckaluck', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.ck-num', { hasText: /^3$/ }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Roll', exact: true }).first().click();
    // the dice tumble, then settle; the result line names the matches once the roll is done
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && !/Rolling/.test(m.textContent || '') && /(match|No |Not this time)/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    await page.waitForTimeout(400);
<<<<<<< HEAD
    const faces = await page.locator('.ck-die').evaluateAll((els) => els.map((e) => (e.getAttribute('data-face') ? '⚀⚁⚂⚃⚄⚅'[e.getAttribute('data-face') - 1] : e.textContent.trim()))); // drawn as a picture with data-face, or as the glyph
=======
    // the faces are pictures (js/dice-faces.js): each box names its number in data-face and holds a loaded img
    const boxes = await page.locator('.ck-dice .ck-die').evaluateAll((els) => els.map((el) => {
      const img = el.querySelector('img');
      return { face: Number(el.getAttribute('data-face')), drawn: !!img && img.complete && img.naturalWidth > 0 };
    }));
    const faces = boxes.map((b) => b.face);
>>>>>>> origin/main
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`dice faces: ${JSON.stringify(faces)}`);
    console.log(`message: "${msg}"`);
    const real = boxes.filter((b) => b.drawn && b.face >= 1 && b.face <= 6);
    if (real.length !== 3) throw new Error(`${real.length} die faces show, not 3`);
    if (!msg.startsWith(faces.join(' · '))) throw new Error(`the result line does not name the faces shown (${faces.join(' · ')})`);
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
