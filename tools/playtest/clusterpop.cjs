// Cluster Pop playtest (games lane, 2026-12-08), about 20 seconds: deals 12 grids at 390 px and checks, for each, that the wallet changed by
// exactly what the game's own math pays for the colours on screen (stake and pay computed from the grid read off the page), and that the
// Paytable states the 96% return. Usage: node tools/playtest/clusterpop.cjs [screenshotDir]   (run from the repo root; needs Playwright)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'clusterpop-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/clusterpop-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    for (const v of [{ route: 'clusterpop', pays: 'PAYS', pct: 96 }, { route: 'clusterpopboost', pays: 'BOOST_PAYS', pct: 102 }]) {
    await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.cp-board');
      await page.waitForTimeout(400);
      fs.mkdirSync(outDir, { recursive: true });
      let wallet = await balance(page);
      for (let i = 0; i < 9; i++) {
        const colours = [3, 4, 5][Math.floor(i / 3)];
        if (i % 3 === 0) await page.locator(`.cp-colour[data-colours="${colours}"]`).click();
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => /\.|!/.test(document.querySelector('.dice-message').textContent) && !document.querySelector('.dice-message').textContent.startsWith('Dealing') && document.querySelectorAll('.cp-cell.empty').length === 0, null, { timeout: 8000 });
        await page.waitForFunction(() => !document.querySelector('.btn-primary.big').disabled, null, { timeout: 5000 });
        const grid = await page.$$eval('.cp-cell', (els) => els.map((e) => Number(e.dataset.c)));
        if (grid.some((c) => c >= colours)) throw new Error(`a gem of colour ${Math.max(...grid)} on a ${colours} colour grid`);
        const next = await balance(page);
        const expect = math.returnFor(500, grid, v.pct === 102 ? math.SETS[colours].boost : math.SETS[colours].pays) - 500;
        const hits = await page.locator('.cp-cell.hit').count(), lones = await page.locator('.cp-cell.lone').count();
      if (hits + lones !== 9 || (expect + 500 > 0) !== (hits > 0)) throw new Error(`grid ${grid.join('')}: ${hits} hit and ${lones} lone cells do not match the pay`);
      if (next - wallet !== expect) throw new Error(`grid ${grid.join('')}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, 'clusterpop-390.png') });
      }
      console.log('ok: 9 deals on ' + v.route + ' (3, 4 and 5 colours), each wallet change equals the math\'s pay for the grid on screen');
      const small = await page.$$eval('.clusterpop button, .clusterpop a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /Grids with one/.test(ptx) && /The whole grid in one colour is 1 grid in [0-9,]+/.test(ptx), 'the Paytable states the ' + v.pct + '% return and how often each cluster size appears');
      await page.keyboard.press('Escape');
    }
    // Space deals, and reduced motion deals the whole grid at once
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/clusterpop', { waitUntil: 'load' });
    await rp.waitForSelector('.cp-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelectorAll('.cp-cell.empty').length === 0 && document.querySelectorAll('.cp-cell.hit, .cp-cell.lone').length === 9, null, { timeout: 4000 });
    const w1 = await balance(rp);
    const g = await rp.$$eval('.cp-cell', (els) => els.map((e) => Number(e.dataset.c)));
    const math2 = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/clusterpop-math.js')).href);
    check(w1 - w0 === math2.returnFor(500, g) - 500, 'Space deals, and with reduced motion the grid arrives at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
