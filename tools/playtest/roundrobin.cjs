// Round Robin playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Round Robin and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the ten matches are all drawn with a winner who played in them, that the wins shown are the math's count of those results, that the players at the top
// are lit, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/roundrobin.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'roundrobin-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.rr-board');
  return { results: b.dataset.results || '', wins: (b.dataset.wins || '').split(',').map(Number), drawn: [...document.querySelectorAll('.rr-match')].map((e) => ({ m: e.dataset.match, w: e.dataset.winner })),
    shown: [...document.querySelectorAll('.rr-player')].map((e) => Number(e.dataset.wins)), lit: [...document.querySelectorAll('.rr-player.lead')].map((e) => e.dataset.player), counter: document.querySelector('.rr-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.rr-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/roundrobin-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'roundrobin', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'roundrobin', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'roundrobinboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'roundrobinboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.rr-board');
      await page.waitForTimeout(400);
      await page.locator(`.rr-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.rr-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.rr-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.rr-board.done') && document.querySelector('.rr-board').dataset.results && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (r.results.length !== 10 || r.drawn.length !== 10) throw new Error(`results ${r.results}, ${r.drawn.length} matches drawn`);
        const names = 'ABCDE';
        const bits = r.drawn.map((d, i) => {
          const [a1, b1] = math.PAIRS[i].map((p) => names[p]);
          if (d.m !== a1 + b1 || (d.w !== a1 && d.w !== b1) || d.w !== r.results[i]) throw new Error(`match ${i}: ${JSON.stringify(d)} recorded winner ${r.results[i]}`);
          return d.w === a1 ? 0 : 1;
        });
        r.order = bits;
        const wins = math.winsOf(bits);
        if (r.wins.join() !== wins.join() || r.shown.join() !== wins.join()) throw new Error(`results ${r.results}: wins recorded ${r.wins}, shown ${r.shown}, the math says ${wins}`);
        const leaders = math.leadersOf(wins).map((p) => names[p]);
        if (r.lit.join() !== leaders.join()) throw new Error(`lit players ${r.lit}, the math's leaders ${leaders}`);
        if (r.counter !== 'Matches: 10 of 10') throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.order, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`order ${r.order} (wins ${r.wins}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every table of wins is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.roundrobin button, .roundrobin a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /1,024/.test(ptx) && /360 of 1,024/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/roundrobin', { waitUntil: 'load' });
    await rp.waitForSelector('.rr-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, [...r.results].map((w, i) => (w === 'ABCDE'[math.PAIRS[i][0]] ? 0 : 1))) - 500, 'Space deals, and with reduced motion the matches arrive at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
