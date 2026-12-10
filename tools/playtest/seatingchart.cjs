// Seating Chart playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Seating Chart and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the ten seats drawn are a seating of the guests A1 to E2, that the lit pairs are exactly the neighboring couples and the count is the math's, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/seatingchart.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'seatingchart-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.sch-board');
  return { seating: b.dataset.seating, together: b.dataset.together, count: Number(b.dataset.count), seats: [...document.querySelectorAll('.sch-seat')].map((e) => e.dataset.guest || '').join(''), labels: [...document.querySelectorAll('.sch-seat')].map((e) => e.textContent).join(' '), lit: [...document.querySelectorAll('.sch-seat')].map((e, i) => (e.classList.contains('pair') ? i : -1)).filter((i) => i >= 0), counter: document.querySelector('.sch-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.sch-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/seatingchart-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'seatingchart', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'seatingchart', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'seatingchartboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'seatingchartboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.sch-board');
      await page.waitForTimeout(400);
      await page.locator(`.sch-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.sch-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.sch-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.sch-board.done') && document.querySelector('.sch-board').dataset.count !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (r.seats !== r.seating) throw new Error(`seats ${r.seats} differ from the recorded seating ${r.seating}`);
        const order = [...r.seating].map(Number);
        if ([...order].sort().join('') !== '0123456789') throw new Error('not a seating of the ten guests: ' + r.seating);
        if (r.labels !== order.map((g) => math.NAMES[g]).join(' ')) throw new Error(`labels ${r.labels} do not match the guests`);
        const at = math.togetherAt(order);
        if (r.together !== at.join(',') || r.count !== at.length) throw new Error(`seating ${r.seating}: together ${r.together} (${r.count}), the math says ${at.join(',')}`);
        if (r.lit.join() !== at.flatMap((i) => [i, i + 1]).filter((v, k, a) => a.indexOf(v) === k).join()) throw new Error(`lit seats ${r.lit} do not match the pairs ${at}`);
        if (r.counter !== `Couples together: ${at.length}`) throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, order, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`seating ${r.seating} (together ${r.count}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every lit run is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.seatingchart button, .seatingchart a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /3,628,800/.test(ptx) && /1,401,600 of 3,628,800/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/seatingchart', { waitUntil: 'load' });
    await rp.waitForSelector('.sch-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, [...r.seating].map(Number)) - 500, 'Space deals, and with reduced motion the seating arrives at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
