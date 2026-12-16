// Combo Lock playtest (games lane, 2026-12-16), about a minute: sets the three dials with the up and down buttons and deals 8 times on each of Combo Lock and its Boost, on both the Calm and the Wild table, at 390 px, and checks that the guess
// recorded is the one set, that the dials show the secret code, that the green dials and the label are the math's, that the wallet changed by exactly what the game's own math pays, the Paytable text, 44 px taps, and Space plus reduced
// motion at 320 px.
// Usage: node tools/playtest/combolock.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'combolock-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.clk-board');
  return { code: Number(b.dataset.code), guess: b.dataset.guess, hand: Number(b.dataset.hand), hits: b.dataset.hits, shown: [...document.querySelectorAll('.clk-secret')].map((e) => e.textContent).join(''), green: [...document.querySelectorAll('.clk-secret')].map((e, i) => (e.classList.contains('hit') ? i : -1)).filter((x) => x >= 0).join(','), label: document.querySelector('.clk-hand').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.clk-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/combolock-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'combolock', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'combolock', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'combolockboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'combolockboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.clk-board');
      await page.waitForTimeout(400);
      await page.locator(`.clk-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.clk-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.clk-board').classList.remove('done'));
        // set a new guess with the buttons: dial k is stepped (i + k + 1) times up, and one dial is stepped down
        const want = [0, 1, 2].map((k) => (((k * 2 + i * 3) % 5) + 5) % 5);
        for (let k = 0; k < 3; k++) {
          const have = Number(await page.locator(`.clk-digit[data-i="${k}"]`).innerText());
          const ups = (want[k] - have + 5) % 5;
          for (let t = 0; t < ups; t++) await page.locator(`.clk-step[data-i="${k}"][data-d="1"]`).click();
        }
        const dn = await page.locator('.clk-digit').allInnerTexts();
        if (dn.join('') !== want.join('')) throw new Error(`dials read ${dn.join('')}, wanted ${want.join('')}`);
        await page.locator('.clk-step[data-i="2"][data-d="-1"]').click();
        want[2] = (want[2] + 4) % 5;
        if ((await page.locator('.clk-digit[data-i="2"]').innerText()) !== String(want[2])) throw new Error('the down button did not step the dial down');
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.clk-board.done') && document.querySelector('.clk-board').dataset.hand !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (!(r.code >= 0 && r.code < 125)) throw new Error('bad code ' + r.code);
        if (r.guess !== want.join('') || (await page.locator('.clk-digit').allInnerTexts()).join('') !== want.join('')) throw new Error(`guess recorded ${r.guess}, set ${want.join('')}`);
        const secret = math.codeOf(r.code);
        if (r.shown !== secret.join('')) throw new Error(`code ${r.code}: dials show ${r.shown}, the math says ${secret.join('')}`);
        const hand = math.handOf(want, secret);
        const hits = math.matchesAt(want, secret).join(',');
        if (r.hand !== hand || r.hits !== hits || r.green !== hits) throw new Error(`code ${r.code} guess ${want.join('')}: hand ${r.hand} hits ${r.hits}/${r.green}, the math says ${hand} ${hits}`);
        if (r.label !== `Lock: ${math.HANDS[hand]}`) throw new Error(`the lock label reads "${r.label}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, want, r.code, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`code ${r.code} (hand ${r.hand}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every dial, match and pay is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.combolock button, .combolock a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /125/.test(ptx) && /48 of 125/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/combolock', { waitUntil: 'load' });
    await rp.waitForSelector('.clk-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.guess.split('').map(Number), r.code) - 500, 'Space deals, and with reduced motion the lock opens at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
