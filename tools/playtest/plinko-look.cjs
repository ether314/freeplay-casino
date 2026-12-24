// Plinko's look (art lane, 2026-12-24): on Plinko and Plinko Boost the board is the rendered felt (assets/pieces/plk-felt.webp), the pegs are the
// brass stud (plk-peg-brass.webp), each bucket shows the grey plate (plk-bucket.webp) multiplied by its colour, and the Bet button is the theme's
// gold, not green. It fails on a page that still has the flat board, the white dots or the green button. Usage: node tools/playtest/plinko-look.cjs
const http = require('http'), fs = require('fs'), path = require('path');
// Playwright by name (the sandbox sets NODE_PATH), else the host's install
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node22/lib/node_modules/playwright'); } })();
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
  const failures = [];
  try {
    for (const id of ['plinko', 'plinkoboost']) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => errors.push(e.message));
      const pegStatus = [];
      page.on('response', (r) => { if (/plk-peg-brass\.webp/.test(r.url())) pegStatus.push(r.status()); }); // the peg is a detached Image, so the network is the only place it shows
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const look = await page.evaluate(() => {
        const bg = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).backgroundImage : null; };
        const go = document.querySelector('.plk-go');
        const goBg = go ? getComputedStyle(go).backgroundImage + ' ' + getComputedStyle(go).backgroundColor : '';
        return {
          felt: bg('.plk-pegs'),
          plate: bg('.plk-bucket'),
          goBg,
          goColor: go ? getComputedStyle(go).color : '',
        };
      });
      // one ball on the new board: it must land in a bucket and pay (the path and the payout are the game's own, unchanged)
      await page.locator('.plk-go').click({ timeout: 1500 }).catch((e) => errors.push('bet: ' + e.message.split('\n')[0]));
      const landed = await page.waitForFunction(() => { const m = document.querySelector('.dice-message'); return m && /\d×/.test(m.textContent || ''); }, null, { timeout: 15000 }).then(() => true, () => false);
      if (!landed) failures.push(`${id}: the dropped ball did not land on the board`);
      const pegLoaded = pegStatus.length > 0 && pegStatus.every((st) => st === 200);
      const feltOk = /plk-felt\.webp/.test(look.felt || '');
      const plateOk = /plk-bucket\.webp/.test(look.plate || '');
      // the old Bet button was #00e701 (rgb(0, 231, 1)): a green fill is the failure this check is for
      const greenOk = /linear-gradient/.test(look.goBg) && !/0, 231, 1/.test(look.goBg);
      if (!feltOk) failures.push(`${id}: board has no rendered felt (.plk-pegs background is ${look.felt})`);
      if (!plateOk) failures.push(`${id}: buckets have no rendered plate (.plk-bucket background is ${look.plate})`);
      if (!pegLoaded) failures.push(`${id}: brass peg image did not load`);
      if (!greenOk) failures.push(`${id}: Bet button is not gold (background ${look.goBg})`);
      failures.push(...errors.map((e) => `${id}: page error: ${e}`));
      await page.close();
      console.log(JSON.stringify({ id, feltOk, plateOk, pegLoaded, goldOk: greenOk, landed, errors: errors.length }));
    }
  } catch (e) {
    failures.push('run: ' + e.message.split('\n')[0]);
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; } else console.log('plinko look: ok');
});
