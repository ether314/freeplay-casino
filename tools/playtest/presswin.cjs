// Press Your Win playtest (games lane, 2026-12-16), about a minute: plays 12 rounds on each of Press Your Win and its Boost (every first card and call), at 390 px, and checks after each round that the outcome, the champion
// and the result match the math, the wallet change, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/presswin.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'presswin-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.prw-board'); return { n: Number(b.dataset.outcome), heads: b.dataset.heads, choice: b.dataset.choice === undefined ? -1 : Number(b.dataset.choice), roll: b.dataset.roll === undefined ? -1 : Number(b.dataset.roll), win: b.dataset.win, coin: document.querySelector('.prw-coin').textContent, second: document.querySelector('.prw-second').textContent }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/presswin-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'presswin', pays: math.PAYS, pct: 96 }, { route: 'presswinboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.prw-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      const seen = [0, 0, 0];
      let tails = 0;
      for (let i = 0; i < 70 && (seen.some((x) => x < 2) || tails < 2); i++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.prw-board').dataset.heads !== undefined, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        const heads = await page.$eval('.prw-board', (b) => b.dataset.heads);
        let c = -1;
        if (heads === '1') {
          await page.waitForFunction(() => [...document.querySelectorAll('.prw-choice')].some((e) => !e.disabled), null, { timeout: 8000 });
          c = seen.indexOf(Math.min(...seen));
          for (let k = 0; k < 3; k++) { const t = await page.locator(`.prw-choice[data-choice="${k}"] b`).innerText(); const want = '×' + v.pays[k].toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, ''); if (t.replace('.00', '') !== want.replace('.00', '')) throw new Error(`choice ${k}: pay shown ${t}, expected ${want}`); }
          await page.locator(`.prw-choice[data-choice="${c}"]`).click();
        }
        await page.waitForFunction(() => document.querySelector('.prw-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        const m = math.partsOf(r.n);
        if (String(m.heads) !== r.heads || r.coin !== (m.heads ? 'Heads' : 'Tails')) throw new Error(`outcome ${r.n}: coin shows ${r.coin} data ${r.heads}, the math says heads ${m.heads}`);
        if (c < 0) tails++; else seen[c]++;
        const win = m.heads === 1 && math.pressWins(c, m.roll);
        if (c >= 0 && c !== r.choice) throw new Error(`choice ${c} but board says ${r.choice}`);
        if (c > 0 && (r.roll !== m.roll || r.second === '')) throw new Error(`outcome ${r.n} choice ${c}: roll shown ${r.roll} / ${r.second}, math ${m.roll}`);
        if (r.win !== (win ? '1' : '0')) throw new Error(`outcome ${r.n} choice ${c}: win ${r.win}, the math says ${win}`);
        const next = await balance(page);
        const expect = (c < 0 ? 0 : math.returnFor(500, r.n, c, v.pays)) - 500;
        if (next - wallet !== expect) throw new Error(`outcome ${r.n} choice ${c}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'presswin') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: ${seen.join('/')} choices and ${tails} tails on ${v.route}, each coin, roll and wallet change equals the math's`);
      const small = await page.$$eval('.presswin button, .presswin a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /12 equally/.test(ptx) && /You choose/.test(ptx) && /Press with a die/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every choice');
      await page.keyboard.press('Escape');
    }
    // leaving with a head waiting for its choice pays the take-it amount (a head was won): deal until a head
    await page.goto(base + '#/presswin', { waitUntil: 'load' });
    await page.waitForSelector('.prw-board');
    let before = await balance(page);
    for (let k = 0; k < 30; k++) {
      before = await balance(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.prw-board').dataset.heads !== undefined, null, { timeout: 8000 });
      if ((await page.$eval('.prw-board', (b) => b.dataset.heads)) === '1') break;
      await page.waitForFunction(() => document.querySelector('.prw-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 8000 });
    }
    await page.waitForFunction(() => [...document.querySelectorAll('.prw-choice')].some((e) => !e.disabled), null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before - 500 + math.returnFor(500, 1, 0), 'leaving with a head waiting for its choice pays the take-it amount');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/presswin', { waitUntil: 'load' });
    await rp.waitForSelector('.prw-board');
    await rp.waitForTimeout(400);
    let w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelector('.prw-board').dataset.heads !== undefined, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    let done = false;
    for (let k = 0; k < 30 && !done; k++) {
      if ((await rp.$eval('.prw-board', (b) => b.dataset.heads)) === '1') {
        await rp.locator('.prw-choice[data-choice="2"]').click();
        await rp.waitForFunction(() => document.querySelector('.prw-board.done'), null, { timeout: 8000 });
        const rr = await readOf(rp);
        const w1 = await balance(rp);
        check(w1 - w0 === math.returnFor(500, rr.n, 2) - 500, 'with reduced motion the press resolves at once and pays the math\'s amount');
        done = true;
      } else {
        await rp.waitForFunction(() => document.querySelector('.prw-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 8000 });
        w0 = await balance(rp);
        await rp.keyboard.press('Space');
        await rp.waitForFunction(() => document.querySelector('.prw-board').dataset.heads !== undefined, null, { timeout: 8000 });
      }
    }
    if (!done) throw new Error('no head in 30 deals');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
