// Plays Keno and Keno Boost, 80 rounds each with reduced motion, and checks the money: every round the wallet must move by the stake times
// the pay row for the number of picks that came up, as the screen's own pay table states it. At least one paying round must be seen on each.
// Usage: node tools/playtest/keno.cjs   (needs Playwright with Chromium; under a minute; exits 1 on a mismatch or a page error)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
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
  const fails = [];
  try {
    for (const id of ['keno', 'kenoboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await context.addInitScript(() => { if (!localStorage.getItem('freeplay.v1')) localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 1000000 })); });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.kn-cell');
      const table = await page.$$eval('.kn-pay', (els) => Object.fromEntries(els.map((e) => { const m = e.textContent.match(/^(\d+) hits? · ([\d.,]+)×/); return [m[1], Number(m[2].replace(/,/g, ''))]; })));
      const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).balance);
      let wins = 0, round = 0;
      for (; round < 80 && !fails.length; round++) {
        await page.getByRole('button', { name: 'Quick pick' }).click();
        const before = await wallet();
        await page.getByRole('button', { name: 'Play', exact: true }).click();
        await page.waitForFunction(() => / matched/.test(document.querySelector('.dice-message').textContent));
        const r = await page.evaluate(() => ({ hits: document.querySelectorAll('.kn-cell.hit').length, said: document.querySelector('.dice-message').textContent }));
        const paid = (await wallet()) - before + 500; // the stake is the default ₿5.00
        const due = Math.round(500 * (table[r.hits] || 0));
        if (paid !== due) fails.push(`${id} round ${round + 1}: ${r.hits} hits, paid ${paid}, the table says ${due} ("${r.said.slice(0, 80)}")`);
        if (due > 0) wins++;
      }
      if (!wins && !fails.length) fails.push(`${id}: no paying round in ${round}`);
      if (errors.length) fails.push(`${id}: ${errors[0]}`);
      console.log(`${id}: ${round} rounds, ${wins} paying`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(fails.length ? 'FAIL: ' + fails.join('\n') : 'ok: every round paid what the table states');
  process.exit(fails.length ? 1 : 0);
});
