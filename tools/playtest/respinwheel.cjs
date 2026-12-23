// Respin Wheel playtest (games lane, 2026-12-16), about two minutes: deals 14 times on each of Respin Wheel and its Boost, on both the Calm and the Wild table, at 390 px, and checks that every spin list ends exactly on its first prize sector,
// that the sector lit and the prize recorded are the math's, that the wheel labels are the chosen table's pays, that the wallet changed by exactly what the game's own math pays, that a Respin was seen, that leaving mid-spin settles the round, the Paytable text, 44 px taps,
// and Space plus reduced motion at 320 px.
// Usage: node tools/playtest/respinwheel.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'respinwheel-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.rsw-board');
  return { spins: b.dataset.spins, prize: Number(b.dataset.prize), sector: Number(b.dataset.sector), final: [...document.querySelectorAll('.rsw-cell.final')].map((e) => e.dataset.s).join(), label: document.querySelector('.rsw-hand').textContent, labels: [...document.querySelectorAll('.rsw-lab')].map((e) => e.textContent) };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.rsw-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/respinwheel-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    let respins = 0;
    for (const v of [{ route: 'respinwheel', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'respinwheel', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'respinwheelboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'respinwheelboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.rsw-board');
      await page.waitForTimeout(400);
      await page.locator(`.rsw-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.rsw-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 14; i++) {
        await page.evaluate(() => document.querySelector('.rsw-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.rsw-board.done') && document.querySelector('.rsw-board').dataset.prize !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 30000 });
        const r = await stateOf(page);
        const spins = r.spins.split(',').map(Number);
        if (spins.some((x) => !(x >= 0 && x < 12))) throw new Error('bad spins ' + r.spins);
        const ended = math.settle(spins);
        if (!ended || ended.used !== spins.length) throw new Error(`spins ${r.spins}: the round did not end exactly on its first prize sector`);
        respins += spins.length - 1;
        if (r.prize !== ended.prize || r.sector !== spins[spins.length - 1] || r.final !== String(r.sector)) throw new Error(`spins ${r.spins}: prize ${r.prize} sector ${r.sector} final ${r.final}, the math says ${ended.prize}`);
        const want = math.WHEEL.map((pz) => (pz < 0 ? '↻' : v.pays[pz] === 0 ? '0' : '×' + String(v.pays[pz]).replace(/^/, '').replace(/(\.\d)$/, '$10')));
        if (r.labels.map((x) => x.replace('×', '')).join() !== want.map((x) => x.replace('×', '')).join()) throw new Error(`labels ${r.labels} do not match the ${v.risk} table`);
        const next = await balance(page);
        const expect = math.returnFor(500, ended.prize, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`spins ${r.spins}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 14 deals on ${v.route} (${v.risk}), every spin list ends on its first prize sector, the labels are the table's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.respinwheel button, .respinwheel a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /10 prizes/.test(ptx) && /Calm prizes/.test(ptx) && /Wild prizes/.test(ptx), 'the Paytable states the ' + v.pct + '% return and both tables');
      await page.keyboard.press('Escape');
    }
    // leaving while the wheel turns pays the drawn round at once: the stake is never just lost
    await page.goto(base + '#/respinwheel', { waitUntil: 'load' });
    await page.waitForSelector('.rsw-board');
    await page.locator('.rsw-riskbtn[data-risk="calm"]').click(); // the table is remembered, and the loop above ends on Wild
    const before = await balance(page);
    const rounds = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).stats.rounds || 0);
    const r0 = await rounds();
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(300);
    const after = await balance(page);
    check((await rounds()) === r0 + 1 && math.PAYS.some((p) => after - before === math.returnFor(500, math.PAYS.indexOf(p)) - 500), 'leaving mid-spin records the round and pays a prize of the table');
    check(respins > 0, `at least one Respin sector was seen (${respins} respins in all)`);
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/respinwheel', { waitUntil: 'load' });
    await rp.waitForSelector('.rsw-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.prize) - 500, 'Space deals, and with reduced motion the wheel settles at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
