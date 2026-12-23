// Andar Bahar playtest (games lane, 2026-12-23), about a minute: plays 16 rounds on each of Andar Bahar and its Boost at 390 px, every bet twice, and
// checks after each round that the cards alternate Andar, Bahar, only the last matches the joker's rank, the count and side shown, and that the wallet
// change equals the math's pay. Also: the pays on the bet buttons, arrow keys, 44 px taps, leaving mid-deal pays, Space and reduced motion at 320 px.
// Usage: node tools/playtest/andarbahar.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'andarbahar-'));
const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
const readRound = (page) => page.evaluate(() => {
  const card = (e) => [e.querySelector('.hl-r').textContent, e.querySelector('.hl-s').textContent];
  const st = document.querySelector('.anb-stage');
  return { joker: card(document.querySelector('.anb-jslot .hl-card')), rows: [...document.querySelectorAll('.anb-cards')].map((r) => [...r.querySelectorAll('.hl-card')].map(card)), count: Number(st.dataset.count), side: Number(st.dataset.side) };
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/andarbahar-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    const done = () => page.waitForFunction(() => document.querySelector('.anb-stage.done') && !document.querySelector('.anb-go').disabled, null, { timeout: 15000 });
    for (const v of [{ route: 'andarbahar', pays: math.PAYS }, { route: 'andarbaharboost', pays: math.BOOST_PAYS }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 100000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.anb-bet');
      await page.waitForTimeout(400);
      const shown = await page.$$eval('.anb-bet', (els) => els.map((e) => [e.dataset.bet, e.querySelector('b').textContent]));
      check(shown.length === math.BETS.length && shown.every(([id, t]) => t === v.pays[id].toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×'), v.route + ': the bet buttons show the math pays');
      let w = (await wallet(page)).balance;
      let wins = 0;
      for (let i = 0; i < 16; i++) {
        const b = math.BETS[i % math.BETS.length];
        await page.locator(`.anb-bet[data-bet="${b.id}"]`).click();
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('.anb-stage').classList.contains('done'));
        await done();
        const r = await readRound(page);
        const rankOf = (c) => c[0];
        const all = [];
        for (let k = 0; k < r.count; k++) all.push(r.rows[k % 2][Math.floor(k / 2)]);
        if (r.rows[0].length !== Math.ceil(r.count / 2) || r.rows[1].length !== Math.floor(r.count / 2)) throw new Error(`cards do not alternate: ${r.rows[0].length} and ${r.rows[1].length} for ${r.count}`);
        if (rankOf(all[r.count - 1]) !== rankOf(r.joker) || all.slice(0, -1).some((c) => rankOf(c) === rankOf(r.joker))) throw new Error('the match is not the first card of the joker rank');
        if (r.side !== (r.count - 1) % 2) throw new Error(`side ${r.side} for ${r.count} cards`);
        const keys = all.concat([r.joker]).map((c) => c.join());
        if (new Set(keys).size !== keys.length) throw new Error('a card was dealt twice');
        const round = { count: r.count, side: r.side };
        const expect = math.returnFor(500, b.id, round, v.pays) - 500;
        const now = (await wallet(page)).balance;
        if (now - w !== expect) throw new Error(`${b.id} on ${r.count} cards: wallet moved ${now - w}, the math says ${expect}`);
        if (expect > -500) wins++;
        w = now;
        if (i === 3 && v.route === 'andarbahar') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 16 rounds on ${v.route} (every bet twice, ${wins} paid), cards alternate, only the last matches, wallet changes equal the math's`);
      const small = await page.$$eval('.andarbahar button, .andarbahar a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, v.route + ': every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
    }
    // arrow keys move the choice
    await page.goto(base + '#/andarbahar', { waitUntil: 'load' });
    await page.waitForSelector('.anb-bet');
    await page.locator('.anb-bet[data-bet="andar"]').focus();
    await page.keyboard.press('ArrowRight');
    check(await page.locator('.anb-bet[data-bet="bahar"]').getAttribute('aria-checked') === 'true', 'the arrow keys move the bet');
    // leaving mid-deal pays the round
    for (let i = 0; i < 3; i++) {
      await page.goto(base + '#/andarbahar', { waitUntil: 'load' });
      await page.waitForSelector('.anb-bet');
      await page.locator('.anb-bet[data-bet="r1"]').click();
      const before = await wallet(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForTimeout(100);
      await page.evaluate(() => { location.hash = '#/'; });
      await page.waitForSelector('a.tile');
      const after = await wallet(page);
      const d = after.balance - before.balance;
      if (after.rounds !== before.rounds + 1 || (d !== -500 && d !== Math.round(500 * math.PAYS.r1) - 500)) throw new Error(`leaving mid-deal: wallet ${d}, rounds ${before.rounds} to ${after.rounds}`);
    }
    console.log('ok: leaving mid-deal three times settled the round each time');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/andarbahar', { waitUntil: 'load' });
    await rp.waitForSelector('.anb-bet');
    await rp.waitForTimeout(400);
    const w0 = (await wallet(rp)).balance;
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelector('.anb-stage.done'), null, { timeout: 8000 });
    const rr = await readRound(rp);
    check((await wallet(rp)).balance - w0 === math.returnFor(500, 'andar', { count: rr.count, side: rr.side }) - 500, 'Space deals; with reduced motion the round shows at once and pays the math\'s amount');
    check(await rp.evaluate(() => document.documentElement.scrollWidth <= 320), 'no sideways scroll at 320 px');
    await rp.screenshot({ path: path.join(outDir, 'andarbahar-320.png') });
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
