// Plays one Mines round to a mine and one round to a cash-out, on each Mines route, at a phone and a desktop width. Each round is checked: a lost round shows
// the result text, at least one revealed mine and a losing message; a cash-out shows its result text and at least one revealed safe cell. The screen at the end of each round is saved.
//
// Usage: node tools/playtest/mines-rounds.cjs [--out=DIR] [routeId ...]     (default routes: mines and minesboost; the screens go to --out, default the system temp folder)
// Run it from the repo root. Needs Playwright with Chromium. About a minute. A cash-out round can hit a mine on its first pick, so it starts again (up to ten tries).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const out = path.resolve(flag('out', path.join(os.tmpdir(), 'freeplay-mines-rounds')));
const routes = args.filter((a) => !a.startsWith('--'));
if (!routes.length) routes.push('mines', 'minesboost');
const WIDTHS = [390, 1280];
const CASH_TRIES = 10;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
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
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  let failures = 0;
  const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
  const state = (page) => page.evaluate(() => ({
    msg: document.querySelector('.dice-message')?.textContent || '',
    msgClass: document.querySelector('.dice-message')?.className || '',
    mines: document.querySelectorAll('.mn-cell.mine').length,
    safe: document.querySelectorAll('.mn-cell.safe').length,
  }));

  // Starts a round on a fresh page, clicks cells in order and stops when `stopWhen` says so. Returns the page and its context, open, so the caller can screenshot it.
  async function round(route, width, stopWhen) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForSelector('.mn-cell');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(200);
    for (let i = 0; i < 25; i++) {
      const cells = page.locator('.mn-cell');
      if (await cells.nth(i).isDisabled()) break;
      await cells.nth(i).click();
      await page.waitForTimeout(160);
      const s = await state(page);
      if (stopWhen(s)) return { page, ctx, s };
    }
    return { page, ctx, s: await state(page) };
  }

  for (const route of routes) {
    for (const width of WIDTHS) {
      // a round that ends on a mine
      {
        const { page, ctx, s } = await round(route, width, (x) => x.msgClass.includes('lose'));
        const tag = `${route} at ${width} px, a round that hits a mine`;
        check(s.msgClass.includes('lose') && s.msg.startsWith('A mine!'), `${tag}: the result reads "${s.msg}"`);
        check(s.mines >= 1, `${tag}: ${s.mines} mine(s) revealed`);
        await page.locator('.mn-screen').screenshot({ path: path.join(out, `${route}-${width}-mine.png`) });
        await ctx.close();
      }
      // a round cashed out after the first safe pick (a mine on the first pick starts it again)
      {
        let done = null;
        for (let t = 0; t < CASH_TRIES && !done; t++) {
          const r = await round(route, width, (x) => x.safe >= 1 || x.msgClass.includes('lose'));
          if (r.s.safe >= 1 && !r.s.msgClass.includes('lose')) { done = r; } else { await r.ctx.close(); }
        }
        const tag = `${route} at ${width} px, a round cashed out`;
        if (!done) { check(false, `${tag}: no safe first pick in ${CASH_TRIES} tries`); continue; }
        const { page, ctx } = done;
        await page.getByRole('button', { name: 'Cash out', exact: true }).click();
        await page.waitForTimeout(400);
        const s = await state(page);
        check(s.msgClass.includes('win') && s.msg.startsWith('Cashed out at'), `${tag}: the result reads "${s.msg}"`);
        check(s.safe >= 1, `${tag}: ${s.safe} safe cell(s) shown`);
        await page.locator('.mn-screen').screenshot({ path: path.join(out, `${route}-${width}-cash.png`) });
        await ctx.close();
      }
    }
  }
  await browser.close();
  server.close();
  console.log(failures ? `${failures} check(s) failed; screens in ${out}` : `all checks passed; screens in ${out}`);
  process.exitCode = failures ? 1 : 0;
});
