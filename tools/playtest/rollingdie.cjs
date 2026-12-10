// Rolling Die playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Rolling Die and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the six roll cards are the recorded rolls, that the top faces, the total and the distance from 21 are the math's replay of the die, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/rollingdie.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'rollingdie-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.rdl-board');
  return { list: Number(b.dataset.list), rolls: b.dataset.rolls, tops: b.dataset.tops, sum: Number(b.dataset.sum), dirs: [...document.querySelectorAll('.rdl-card')].map((e) => e.dataset.dir || '').join(''), shown: [...document.querySelectorAll('.rdl-card')].map((e) => e.dataset.top || '').join(''), total: document.querySelector('.rdl-sum').textContent, counter: document.querySelector('.rdl-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.rdl-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/rollingdie-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'rollingdie', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'rollingdie', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'rollingdieboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'rollingdieboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.rdl-board');
      await page.waitForTimeout(400);
      await page.locator(`.rdl-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.rdl-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.rdl-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.rdl-board.done') && document.querySelector('.rdl-board').dataset.sum !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (!(r.list >= 0 && r.list < 4096)) throw new Error('bad list ' + r.list);
        const dirs = math.dirsOf(r.list);
        const g = math.play(dirs);
        const want = dirs.map((d) => math.DIRS[d]).join('');
        if (r.rolls !== want || r.dirs !== want) throw new Error(`list ${r.list}: rolls ${r.rolls} / cards ${r.dirs}, the math says ${want}`);
        if (r.tops !== g.tops.join('') || r.shown !== r.tops || r.sum !== g.sum) throw new Error(`list ${r.list}: tops ${r.tops} shown ${r.shown} total ${r.sum}, the math says ${g.tops.join('')} ${g.sum}`);
        if (g.tops.some((t) => !(t >= 1 && t <= 6)) || g.sum < 9 || g.sum > 33) throw new Error('impossible total ' + g.sum);
        if (r.total !== `Total: ${g.sum}` || r.counter !== `Distance from 21: ${Math.abs(g.sum - 21)}`) throw new Error(`the labels read "${r.total}" / "${r.counter}"`);
        // consecutive tops can never repeat or be opposite faces after a roll: a roll always brings a side face up
        for (let i = 1; i < g.tops.length; i++) if (g.tops[i] === g.tops[i - 1] || g.tops[i] + g.tops[i - 1] === 7) throw new Error('a roll left the same or the opposite face on top');
        const next = await balance(page);
        const expect = math.returnFor(500, r.list, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`list ${r.list} (sum ${r.sum}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every lit run is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.rollingdie button, .rollingdie a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /4,096/.test(ptx) && /756 of 4,096/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/rollingdie', { waitUntil: 'load' });
    await rp.waitForSelector('.rdl-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.list) - 500, 'Space deals, and with reduced motion the rolls arrive at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
