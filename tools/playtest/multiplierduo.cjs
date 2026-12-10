// Multiplier Duo playtest (games lane, 2026-12-08), about 30 seconds: deals 10 times on each of Multiplier Duo and its Boost at 390 px and checks,
// for each, that the wallet changed by exactly what the game's own math pays for the two cards that turned over, that the cards' text shows the
// strips' values, and that the Paytable states the return. Then Space and reduced motion at 320 px.
// Usage: node tools/playtest/multiplierduo.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'multiplierduo-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const cardsOf = (page) => page.evaluate(() => ({ p: Number(document.querySelector('.md-card.prize').dataset.i), m: Number(document.querySelector('.md-card.mult').dataset.i), pt: document.querySelector('.md-card.prize b').textContent, mt: document.querySelector('.md-card.mult b').textContent }));
const dealt = (page) => page.waitForFunction(() => document.querySelector('.md-card.prize').dataset.i !== undefined && document.querySelector('.md-card.mult').dataset.i !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 9000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/multiplierduo-math.js')).href);
    const fx = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'multiplierduo', prizes: math.PRIZES, mults: math.MULTS, pct: 96, risk: 'calm' }, { route: 'multiplierduo', prizes: math.WILD.prizes, mults: math.WILD.mults, pct: 96, risk: 'wild' }, { route: 'multiplierduoboost', prizes: math.BOOST_PRIZES, mults: math.MULTS, pct: 102, risk: 'calm' }, { route: 'multiplierduoboost', prizes: math.BOOST_WILD.prizes, mults: math.BOOST_WILD.mults, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page (an empty page with no app on it): reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.md-card');
      await page.waitForTimeout(400);
      { const b0 = await balance(page); if (b0 < 9000) throw new Error(`${v.route} (${v.risk}): the wallet reset did not stick, balance ${b0}`); }
      await page.locator(`.md-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.md-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' strips selected');
      let wallet = await balance(page);
      for (let i = 0; i < 10; i++) {
        await page.evaluate(() => document.querySelectorAll('.md-card').forEach((c) => delete c.dataset.i));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await dealt(page);
        const c = await cardsOf(page);
        if (c.pt !== fx(v.prizes[c.p]) || c.mt !== fx(v.mults[c.m])) throw new Error(`cards show ${c.pt} and ${c.mt}, the strips say ${fx(v.prizes[c.p])} and ${fx(v.mults[c.m])}`);
        const next = await balance(page);
        const expect = math.returnFor(500, c.p, c.m, v.prizes, v.mults) - 500;
        if (next - wallet !== expect) throw new Error(`cards ${c.p},${c.m}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 10 deals on ${v.route}, each card matches its strip and each wallet change equals the math's pay`);
      const small = await page.$$eval('.multiplierduo button, .multiplierduo a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /Multiplier card/.test(ptx) && /1 pair in 100/.test(ptx), 'the Paytable states the ' + v.pct + '% return and both strips');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/multiplierduo', { waitUntil: 'load' });
    await rp.waitForSelector('.md-card');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await dealt(rp);
    const c = await cardsOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, c.p, c.m) - 500, 'Space deals, and with reduced motion the cards turn at once and pay the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
