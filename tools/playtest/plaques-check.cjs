// Plaques check (casino lane, 2026-12-25), about a minute: Keno's pay row wears the gold-banded prize card (css/paytable.css) and its paid row is
// lit after a round; Parking Lot's six car rows are brass valet tickets (assets/pieces/valet-ticket.webp, css/lotskin.css) with the car's colour,
// and the parked and turned-away cars keep their states. Checks at 390 px with reduced motion.
// Usage: node tools/playtest/plaques-check.cjs [screenshotDir]   (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const ROOT = path.join(__dirname, '..', '..');
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'plaques-'));
const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });

    // Keno: the pay row is a gold-banded prize card, and the row that paid is lit
    const kp = await ctx.newPage();
    kp.on('pageerror', (e) => errors.push(String(e.message)));
    await kp.goto(base + '#/keno', { waitUntil: 'load' });
    await kp.waitForSelector('.kn-pay');
    await kp.waitForTimeout(600);
    const pay = await kp.evaluate(() => {
      const el = document.querySelector('.kn-pay');
      const cs = getComputedStyle(el);
      return { sheet: !!document.querySelector('link[href*="paytable.css"]'), bg: cs.backgroundImage, border: cs.borderTopColor, h: el.getBoundingClientRect().height };
    });
    check(pay.sheet && pay.bg.includes('gradient'), `Keno pay row is a gradient prize card (sheet ${pay.sheet}, background ${pay.bg.slice(0, 40)})`);
    check(pay.border !== 'rgba(0, 0, 0, 0)' && !/^rgba\(255, 255, 255/.test(pay.border), `Keno pay row has a brass border (${pay.border})`);
    console.log(`info: keno pay row height ${pay.h.toFixed(1)} px`);
    await kp.locator('.chips .chip').first().click();
    await kp.getByRole('button', { name: 'Quick pick' }).click();
    await kp.getByRole('button', { name: 'Play' }).click();
    await kp.waitForFunction(() => document.querySelectorAll('.kn-drawn .kn-ball').length === 20 && !document.querySelector('.kn-screen .btn-primary.big')?.disabled, null, { timeout: 30000 });
    await kp.waitForTimeout(800);
    const lit = await kp.evaluate(() => {
      const matches = document.querySelectorAll('.kn-cell.drawn.hit').length;
      const paid = [...document.querySelectorAll('.kn-pay.paid')].map((e) => e.dataset.m);
      return { matches, paid, lit: getComputedStyle(document.querySelector('.kn-pay')).backgroundImage };
    });
    const want = lit.matches >= 4 ? [String(lit.matches)] : [];
    check(JSON.stringify(lit.paid) === JSON.stringify(want), `Keno lights exactly the row that paid (${lit.matches} matches, lit ${JSON.stringify(lit.paid)})`);
    // the lit state, as a style: a row given .paid takes the gold band (the round above may not pay, so the rule is checked directly too)
    const gold = await kp.evaluate(() => { const el = document.querySelector('.kn-pay'); el.classList.add('paid'); const bg = getComputedStyle(el).backgroundImage; el.classList.remove('paid'); return bg; });
    check(gold.includes('rgb(255, 226, 122)'), 'a lit Keno pay row takes the gold band');
    await kp.screenshot({ path: path.join(outDir, 'keno-pay-390.png'), fullPage: false });
    await kp.close();

    // Parking Lot: the six car rows are brass valet tickets in each car's colour, and the states still read
    const pp = await ctx.newPage();
    pp.on('pageerror', (e) => errors.push(String(e.message)));
    await pp.goto(base + '#/parkinglot', { waitUntil: 'load' });
    await pp.waitForSelector('.pkl-car');
    await pp.waitForTimeout(500);
    const rest = await pp.evaluate(() => {
      const el = document.querySelector('.pkl-car');
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundImage, h: el.getBoundingClientRect().height, car: getComputedStyle(el).getPropertyValue('--car').trim() };
    });
    check(rest.bg.includes('valet-ticket'), `Parking Lot car rows are valet tickets at rest (background ${rest.bg.slice(0, 60)})`);
    check(rest.car !== '', `Parking Lot car rows carry their car colour (${rest.car})`);
    console.log(`info: parking lot car row height ${rest.h.toFixed(1)} px`);
    await pp.locator('.chips .chip').first().click();
    await pp.getByRole('button', { name: 'Deal' }).click();
    await pp.waitForFunction(() => document.querySelector('.pkl-board.done'), null, { timeout: 30000 });
    await pp.waitForTimeout(400);
    const dealt = await pp.evaluate(() => [...document.querySelectorAll('.pkl-car')].map((e) => ({ state: e.classList.contains('parked') ? 'parked' : e.classList.contains('away') ? 'away' : 'none', bg: getComputedStyle(e).backgroundImage, h: e.getBoundingClientRect().height })));
    check(dealt.every((c) => c.state !== 'none' && c.bg.includes('valet-ticket')), `every dealt car keeps its ticket and a parked or away state (${dealt.map((c) => c.state).join(',')})`);
    // a car name that wraps to two lines was 36.8 px on base (two lines plus the old 1 px rim); the ticket has no rim, so it must not be taller
    const hs = [...new Set(dealt.map((c) => Math.round(c.h)))];
    check(Math.max(...hs) <= 37, `car rows do not grow past the old two-line height (${hs.join(',')} px at rest ${rest.h.toFixed(1)} px)`);
    await pp.screenshot({ path: path.join(outDir, 'parkinglot-390.png'), fullPage: false });
    await pp.close();

    await ctx.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
