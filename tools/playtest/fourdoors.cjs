// Four Doors playtest (games lane, 2026-12-16), about a minute: plays 8 rounds on each of Four Doors and its Boost, staying in four and switching in four, at 390 px, and checks after each pick that the host opened
// the door the math says (never the pick, never the prize), that the final door, the prize door and the win match the math, that the wallet changed by exactly what the game's own math pays, the Paytable text,
// 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// Usage: node tools/playtest/fourdoors.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'headsrow-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.fdr-board'); return { n: Number(b.dataset.case), pick: b.dataset.pick, opened: b.dataset.opened, choice: b.dataset.choice, prize: b.dataset.prize, final: b.dataset.final, win: b.dataset.win, label: [...document.querySelectorAll('.fdr-door')].map((d) => d.className.replace('fdr-door', '').trim()).join('|') }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/fourdoors-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'fourdoors', pays: math.PAYS, pct: 96 }, { route: 'fourdoorsboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.fdr-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        const choice = i % 2, pick = i % 4;
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.fdr-board').dataset.case !== undefined && !document.querySelector('.fdr-door').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        await page.locator(`.fdr-door[data-door="${pick}"]`).click();
        await page.waitForFunction(() => document.querySelector('.fdr-board').dataset.opened !== undefined && !document.querySelector('.fdr-choice').disabled, null, { timeout: 8000 });
        const mid = await readOf(page);
        if (Number(mid.pick) !== pick || mid.opened !== math.openedFor(mid.n, pick).join(',')) throw new Error(`case ${mid.n} pick ${pick}: host opened ${mid.opened}, the math says ${math.openedFor(mid.n, pick)}`);
        const openedDoors = mid.opened.split(',').map(Number);
        if (openedDoors.length !== 2 || openedDoors.includes(math.prizeOf(mid.n)) || openedDoors.includes(pick)) throw new Error('the host opened the prize, the pick, or not two doors');
        await page.locator(`.fdr-choice[data-choice="${choice}"]`).click();
        await page.waitForFunction(() => document.querySelector('.fdr-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 8000 });
        const r = await readOf(page);
        const out = math.playOut(r.n, pick, choice);
        if (Number(r.final) !== out.finalDoor || Number(r.prize) !== math.prizeOf(r.n) || r.win !== (out.win ? '1' : '0')) throw new Error(`case ${r.n} pick ${pick} choice ${choice}: final ${r.final} prize ${r.prize} win ${r.win}, the math says ${JSON.stringify(out)}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.n, pick, choice, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`case ${r.n}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 1 && v.route === 'fourdoors') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 rounds on ${v.route} (stay and switch), the host never opened the pick or the prize and each wallet change equals the math's pay`);
      const small = await page.$$eval('.fourdoors button, .fourdoors a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /48/.test(ptx) && /Stay/.test(ptx) && /Switch/.test(ptx), 'the Paytable states the ' + v.pct + '% return for both choices');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/fourdoors', { waitUntil: 'load' });
    await page.waitForSelector('.fdr-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.fdr-door').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/fourdoors', { waitUntil: 'load' });
    await rp.waitForSelector('.fdr-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.fdr-door').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.fdr-door[data-door="0"]').click();
    await rp.waitForFunction(() => !document.querySelector('.fdr-choice').disabled, null, { timeout: 8000 });
    await rp.locator('.fdr-choice[data-choice="1"]').click();
    await rp.waitForFunction(() => document.querySelector('.fdr-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.n, 0, 1) - 500, 'with reduced motion the round plays through and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
