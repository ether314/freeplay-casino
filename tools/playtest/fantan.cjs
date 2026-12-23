// Fan-Tan playtest (games lane, 2026-12-23), about a minute: plays 10 rounds on each of Fan-Tan and its Boost at 390 px, every kind of bet on two
// numbers, and checks after each round that the beads left are the heap counted off in fours, the board marks that number, and the wallet change equals
// the math's pay. Also: the pays and WIN / PUSH / LOSE on the buttons, arrow keys, 44 px taps, leaving mid-rake pays, Space and reduced motion at 320 px.
// Usage: node tools/playtest/fantan.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'fantan-'));
const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
const readRound = (page) => page.evaluate(() => {
  const st = document.querySelector('.ftn-stage');
  return { beads: Number(st.dataset.beads), result: Number(st.dataset.result), left: document.querySelectorAll('.ftn-bead.left').length, shown: document.querySelectorAll('.ftn-bead').length, hit: [...document.querySelectorAll('.ftn-num.hit')].map((e) => Number(e.dataset.number)) };
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/fantan-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    const done = () => page.waitForFunction(() => document.querySelector('.ftn-stage.done') && !document.querySelector('.ftn-go').disabled, null, { timeout: 15000 });
    // also used by the leaving check below
    const pick = async (kind, number) => { await page.locator(`.ftn-kind[data-kind="${kind}"]`).click(); await page.locator(`.ftn-num[data-number="${number}"]`).click(); };
    for (const v of [{ route: 'fantan', pays: math.PAYS }, { route: 'fantanboost', pays: math.BOOST_PAYS }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 100000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.ftn-kind');
      await page.waitForTimeout(400);
      const shown = await page.$$eval('.ftn-kind', (els) => els.map((e) => [e.dataset.kind, e.querySelector('b').textContent]));
      check(shown.length === math.KINDS.length && shown.every(([id, t]) => t === v.pays[id].toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×'), v.route + ': the bet buttons show the math pays');
      let w = (await wallet(page)).balance;
      let paid = 0;
      for (let i = 0; i < 10; i++) {
        const kind = math.KINDS[i % math.KINDS.length].id;
        const number = 1 + ((i * 3) % 4);
        await pick(kind, number);
        const roles = await page.$$eval('.ftn-num', (els) => els.map((e) => e.dataset.role));
        if (roles.some((r, k) => r !== math.roleOf(kind, number, k + 1))) throw new Error(`${kind} on ${number}: the board shows ${roles.join('')}`);
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('.ftn-stage').classList.contains('done'));
        await done();
        const r = await readRound(page);
        if (r.beads < math.LOW || r.beads > math.HIGH || r.result !== math.resultOf(r.beads) || r.left !== r.result || r.shown !== r.result) throw new Error(`heap ${r.beads}: result ${r.result}, ${r.left} left of ${r.shown}`);
        if (r.hit.length !== 1 || r.hit[0] !== r.result) throw new Error(`the board marks ${r.hit} for ${r.result}`);
        const expect = math.returnFor(500, kind, number, r, v.pays) - 500;
        const now = (await wallet(page)).balance;
        if (now - w !== expect) throw new Error(`${kind} on ${number}, ${r.result} left: wallet moved ${now - w}, the math says ${expect}`);
        if (expect >= 0) paid++;
        w = now;
        if (i === 3 && v.route === 'fantan') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 10 rounds on ${v.route} (${paid} paid or pushed), the beads left are the heap in fours and wallet changes equal the math's`);
      const small = await page.$$eval('.fantan button, .fantan a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((e) => e.h < 44 || e.w < 44));
      check(small.length === 0, v.route + ': every control is at least 44 px' + (small.length ? ' ' + JSON.stringify(small) : ''));
    }
    // arrow keys move both choices
    await page.goto(base + '#/fantan', { waitUntil: 'load' });
    await page.waitForSelector('.ftn-kind');
    await page.locator('.ftn-num[data-number="4"]').click();
    await page.keyboard.press('ArrowRight');
    check(await page.locator('.ftn-num[data-number="1"]').getAttribute('aria-checked') === 'true', 'the arrow keys move the number, from 4 round to 1');
    await page.locator('.ftn-kind[data-kind="fan"]').click();
    await page.keyboard.press('ArrowRight');
    check(await page.locator('.ftn-kind[data-kind="tan"]').getAttribute('aria-checked') === 'true', 'the arrow keys move the kind of bet');
    // leaving mid-rake settles the round
    for (let i = 0; i < 3; i++) {
      await page.goto(base + '#/fantan', { waitUntil: 'load' });
      await page.waitForSelector('.ftn-kind');
      await pick('fan', 1); // the same address does not remount, so say which bet this is
      const before = await wallet(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForTimeout(150);
      await page.evaluate(() => { location.hash = '#/'; });
      await page.waitForSelector('a.tile');
      const after = await wallet(page);
      const d = after.balance - before.balance;
      if (after.rounds !== before.rounds + 1 || (d !== -500 && d !== Math.round(500 * math.PAYS.fan) - 500)) throw new Error(`leaving mid-rake: wallet ${d}, rounds ${before.rounds} to ${after.rounds}`);
    }
    console.log('ok: leaving mid-rake three times settled the round each time');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/fantan', { waitUntil: 'load' });
    await rp.waitForSelector('.ftn-kind');
    await rp.waitForTimeout(400);
    const w0 = (await wallet(rp)).balance;
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelector('.ftn-stage.done'), null, { timeout: 8000 });
    const rr = await readRound(rp);
    check((await wallet(rp)).balance - w0 === math.returnFor(500, 'fan', 1, rr) - 500, "Space deals; with reduced motion the result shows at once and pays the math's amount");
    check(await rp.evaluate(() => document.documentElement.scrollWidth <= 320), 'no sideways scroll at 320 px');
    await rp.screenshot({ path: path.join(outDir, 'fantan-320.png') });
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
