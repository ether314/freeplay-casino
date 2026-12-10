// Tile Flip playtest (games lane, 2026-12-08), about 40 seconds: plays 8 rounds on each of Tile Flip and its Boost at 390 px, tapping three different
// tiles each time, and checks that the wallet changed by exactly what the game's own math pays for the three symbols that showed (read from the
// tile labels), that all eight tiles are shown at the end with two of each symbol, and that the Paytable states the return. Also: "Flip for me",
// Space with reduced motion at 320 px, and that leaving mid-round settles the round. Usage: node tools/playtest/tileflip.cjs [screenshotDir]
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'tileflip-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const WORDS = ['star', 'crown', 'gem', 'coin'];
const labels = (page) => page.$$eval('.tf-tile', (els) => els.map((e) => e.getAttribute('aria-label')));
const symOf = (label) => WORDS.findIndex((w) => new RegExp(', ' + w + '$').test(label));
const finished = (page) => page.waitForFunction(() => document.querySelector('.tf-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 9000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/tileflip-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'tileflip', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'tileflip', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'tileflipboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'tileflipboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page (an empty page with no app on it): reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.tf-board');
      await page.waitForTimeout(400);
      await page.locator(`.tf-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.tf-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        // the deal must start a round: the board leaves its finished state and every tile is face down again
        await page.waitForFunction(() => !document.querySelector('.tf-board.done') && [...document.querySelectorAll('.tf-tile')].every((t) => /face down/.test(t.getAttribute('aria-label'))), null, { timeout: 4000 }).catch(async () => {
          const d = await page.evaluate(() => ({ msg: document.querySelector('.dice-message').textContent, done: !!document.querySelector('.tf-board.done'), deal: document.querySelector('.btn-primary.big').textContent + (document.querySelector('.btn-primary.big').disabled ? ' (disabled)' : ''), tiles: [...document.querySelectorAll('.tf-tile')].map((t) => t.getAttribute('aria-label')).join(' | '), bal: JSON.parse(localStorage.getItem('freeplay.v1')).balance }));
          throw new Error(`round ${i} on ${v.route} (${v.risk}): the Deal click did not start a round: ` + JSON.stringify(d));
        });
        const picks = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, 3);
        for (const k of picks) await page.locator(`.tf-tile[data-i="${k}"]`).click();
        await finished(page);
        const l = await labels(page);
        const all = l.map(symOf);
        if (all.some((s) => s < 0) || [0, 1, 2, 3].some((s) => all.filter((x) => x === s).length !== 2)) throw new Error('the eight tiles do not hold two of each symbol: ' + l.join(' | '));
        const flipped = picks.map((k) => all[k]);
        const next = await balance(page);
        const expect = math.returnFor(500, flipped, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`picks ${picks} showing ${flipped}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 rounds on ${v.route}, each wallet change equals the math's pay for the three tiles flipped, and every round shows two of each symbol`);
      const small = await page.$$eval('.tileflip button, .tileflip a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((e) => e.h < 44 || e.w < 44));
      check(small.length === 0, 'every control is at least 44 px' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /56/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the 56 picks');
      await page.keyboard.press('Escape');
    }
    // "Flip for me" finishes a round, and leaving mid-round settles it
    await page.goto(base + '#/tileflip', { waitUntil: 'load' });
    await page.waitForSelector('.tf-board');
    let w = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Flip for me' }).click();
    await finished(page);
    const fl = await labels(page);
    check(fl.slice(0, 3).every((x) => symOf(x) >= 0), '"Flip for me" turns the next tiles and finishes the round');
    w = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.locator('.tf-tile[data-i="0"]').click();
    const midBal = await balance(page);
    check(midBal === w - 500, 'the stake leaves the wallet at the deal');
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).games.tileflip);
    check(rec && rec.rounds >= 2 && (await balance(page)) >= midBal, 'leaving mid-round finishes and pays the round (wallet never lower, the round is counted)');
    // Space and reduced motion
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/tileflip', { waitUntil: 'load' });
    await rp.waitForSelector('.tf-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    for (let i = 0; i < 3; i++) await rp.keyboard.press('Space');
    await finished(rp);
    const l2 = await labels(rp);
    const w1 = await balance(rp);
    const s2 = l2.map(symOf);
    const flipped2 = [0, 1, 2].map((k) => s2[k]);
    check(w1 - w0 === math.returnFor(500, flipped2) - 500, 'Space deals and flips (reduced motion), and the wallet matches the math');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
