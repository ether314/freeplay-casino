// Video Poker playtest (games lane, 2026-12-23), about a minute: plays 12 rounds on each of Video Poker and its Boost at 390 px with varied holds, and
// checks after each round that held cards stay, replaced cards are new ones from the deck, and the wallet change equals the pay of the final hand.
// Also: the pays shown match the math, 44 px taps, leaving after Deal pays the dealt hand (or draws with the holds), keys 1 to 5 and Space at 320 px
// with reduced motion.
// Usage: node tools/playtest/videopoker.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'videopoker-'));

const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
const reset = async (page, base) => {
  await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 100000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
};
const readHand = (page) => page.$$eval('.vp-card .hl-card', (els) => els.map((e) => [e.querySelector('.hl-r')?.textContent || '', e.querySelector('.hl-s')?.textContent || '']));
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/videopoker-math.js')).href);
    const cardOf = ([r, s]) => { const rank = math.RANK_LABEL.indexOf(r), suit = math.SUITS.indexOf(s); return rank < 0 || suit < 0 ? -1 : suit * 13 + rank; };
    const hand = async (page) => (await readHand(page)).map(cardOf);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    const idle = () => page.waitForFunction(() => document.querySelector('.vp-go').textContent === 'Deal' && !document.querySelector('.vp-go').disabled, null, { timeout: 10000 });
    const holding = () => page.waitForFunction(() => document.querySelector('.vp-go').textContent === 'Draw' && !document.querySelector('.vp-go').disabled, null, { timeout: 10000 });
    // hold choices, in turn: none, all, the pairs (or the high cards), the first two
    const choose = (cs, i) => {
      const ranks = cs.map((c) => c % 13);
      if (i % 4 === 0) return [];
      if (i % 4 === 1) return [0, 1, 2, 3, 4];
      if (i % 4 === 2) { const p = [0, 1, 2, 3, 4].filter((k) => ranks.filter((r) => r === ranks[k]).length > 1); return p.length ? p : [0, 1, 2, 3, 4].filter((k) => ranks[k] >= math.JACK); }
      return [0, 1];
    };
    for (const v of [{ route: 'videopoker', pays: math.PAYS }, { route: 'videopokerboost', pays: math.BOOST_PAYS }]) {
      await reset(page, base);
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.vp-card');
      await page.waitForTimeout(400);
      const shown = await page.$$eval('.vp-pay', (els) => els.map((e) => [e.dataset.hand, e.querySelector('.vp-pay-x').textContent]));
      check(shown.length === math.HANDS.length && shown.every(([k, t]) => t === v.pays[k] + '×'), v.route + ': the pay table shows the math pays');
      let w = (await wallet(page)).balance;
      let wins = 0;
      for (let i = 0; i < 12; i++) {
        await idle();
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await holding();
        const dealt = await hand(page);
        if (dealt.some((c) => c < 0) || new Set(dealt).size !== 5) throw new Error('bad deal ' + dealt);
        if ((await wallet(page)).balance !== w - 500) throw new Error('the stake was not taken at Deal');
        const holds = choose(dealt, i);
        for (const k of holds) await page.locator('.vp-card').nth(k).click();
        const pressed = await page.$$eval('.vp-card', (els) => els.map((e) => e.getAttribute('aria-pressed') === 'true'));
        if (pressed.some((p, k) => p !== holds.includes(k))) throw new Error('holds shown ' + pressed + ' chosen ' + holds);
        if (i === 2 && v.route === 'videopoker') await page.screenshot({ path: path.join(outDir, v.route + '-hold-390.png') });
        await page.getByRole('button', { name: 'Draw', exact: true }).click();
        await idle();
        const final = await hand(page);
        for (let k = 0; k < 5; k++) {
          if (holds.includes(k) ? final[k] !== dealt[k] : dealt.includes(final[k])) throw new Error(`card ${k}: dealt ${dealt}, final ${final}, held ${holds}`);
        }
        const key = math.classify(final);
        const expect = math.returnFor(500, key, v.pays) - 500;
        const now = (await wallet(page)).balance;
        if (now - w !== expect) throw new Error(`final ${final} (${key}): wallet moved ${now - w}, the math says ${expect}`);
        if (key) wins++;
        const msg = await page.locator('.dice-message').innerText();
        if (key ? !msg.toLowerCase().includes(math.HAND_NAME[key].toLowerCase()) : !/no paying hand/i.test(msg)) throw new Error('message "' + msg + '" for ' + key);
        w = now;
        if (i === 11 && v.route === 'videopoker') await page.screenshot({ path: path.join(outDir, v.route + '-result-390.png') });
      }
      console.log(`ok: 12 rounds on ${v.route} (${wins} paying hands), held cards kept, drawn cards new, and every wallet change equals the math's`);
      const small = await page.$$eval('.videopoker button, .videopoker a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, v.route + ': every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
    }
    // leaving after Deal keeps the dealt hand and pays it
    await reset(page, base);
    for (let i = 0; i < 4; i++) {
      await page.goto(base + '#/videopoker', { waitUntil: 'load' });
      await page.waitForSelector('.vp-card');
      await page.waitForTimeout(300);
      const before = await wallet(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await holding();
      const dealt = await hand(page);
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForSelector('a.tile');
      const after = await wallet(page);
      const expect = math.returnFor(500, math.classify(dealt), math.PAYS) - 500;
      if (after.balance - before.balance !== expect || after.rounds !== before.rounds + 1) throw new Error(`left with ${dealt}: wallet moved ${after.balance - before.balance}, expected ${expect}; rounds ${before.rounds} to ${after.rounds}`);
    }
    console.log('ok: leaving after Deal four times paid the dealt hand each time and counted the round');
    // leaving during the draw, and with cards held, finishes the round
    await page.goto(base + '#/videopoker', { waitUntil: 'load' });
    await page.waitForSelector('.vp-card');
    await page.waitForTimeout(300);
    let before = await wallet(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await holding();
    await page.locator('.vp-card').nth(0).click();
    await page.getByRole('button', { name: 'Draw', exact: true }).click();
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('a.tile');
    let after = await wallet(page);
    check(after.rounds === before.rounds + 1 && [...Object.values(math.PAYS), 0].some((m) => after.balance - before.balance === 500 * m - 500), 'leaving during the draw pays a table result and counts the round');
    // reload mid-round also settles
    await page.goto(base + '#/videopoker', { waitUntil: 'load' });
    await page.waitForSelector('.vp-card');
    await page.waitForTimeout(300);
    before = await wallet(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await holding();
    const dealtR = await hand(page);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.vp-card');
    after = await wallet(page);
    check(after.balance - before.balance === math.returnFor(500, math.classify(dealtR), math.PAYS) - 500 && after.rounds === before.rounds + 1, 'reloading after Deal pays the dealt hand');
    // keyboard at 320 px with reduced motion
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/videopoker', { waitUntil: 'load' });
    await rp.waitForSelector('.vp-card');
    await rp.waitForTimeout(400);
    const w0 = (await wallet(rp)).balance;
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelector('.vp-go').textContent === 'Draw' && !document.querySelector('.vp-go').disabled, null, { timeout: 8000 });
    check((await wallet(rp)).balance === w0 - 500, 'Space deals and takes the stake');
    await rp.keyboard.press('2');
    await rp.keyboard.press('4');
    const kept = await hand(rp);
    const pressed = await rp.$$eval('.vp-card', (els) => els.map((e) => e.getAttribute('aria-pressed')));
    check(pressed.join() === 'false,true,false,true,false', 'keys 2 and 4 hold the second and fourth cards');
    await rp.screenshot({ path: path.join(outDir, 'videopoker-320-hold.png') });
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelector('.vp-go').textContent === 'Deal', null, { timeout: 8000 });
    const fin = await hand(rp);
    check(fin[1] === kept[1] && fin[3] === kept[3] && (await wallet(rp)).balance - w0 === math.returnFor(500, math.classify(fin), math.PAYS) - 500, 'Space draws, keeps the held cards and pays the math\'s amount');
    const wide = await rp.evaluate(() => document.documentElement.scrollWidth <= 320);
    check(wide, 'no sideways scroll at 320 px');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
