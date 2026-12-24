// Four money edges found by the 2026-12-23 review of the older decision games, each played in the browser:
//   1. Random Walk: reloading mid-walk pays the walk already drawn (the stake is not just lost).
//   2. Crash: an auto cash out at 2x wins when the crash point is exactly 2.00x.
//   3. Three Card Poker: when the Play bet is refused (a break started in another tab), Play leaves the hand open instead of folding it.
//   4. Roulette: a spin that ends while a dialog is open leaves the focus in the dialog.
//   5. Any dialog: a focus() call on a button behind it is sent back, and of two stacked dialogs the top one holds.
//   6. Yacht: a digit key pressed after a click on a dialog's text (which leaves the focus on the page) holds no die behind it.
//   7. Holding Enter on the main button plays one round, not one per key repeat.
//   8. A game whose file fails to load says so and offers a retry that works, instead of a blank screen.
// Usage: node tools/playtest/money-edges.cjs   (run from the repo root; needs Playwright with Chromium; under a minute; exits 1 on a failure)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const fails = [];
  const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails.push(m); };
  const wallet = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).balance);
  async function open(id, { balance = 100000, draw = null, reduced = false } = {}) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript(({ balance, draw }) => {
      if (!sessionStorage.getItem('edges')) { localStorage.setItem('freeplay.v1', JSON.stringify({ balance })); sessionStorage.setItem('edges', '1'); }
      // every draw returns this 32-bit number
      if (draw !== null) Crypto.prototype.getRandomValues = function (a) { new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4).fill(draw); return a; };
    }, { balance, draw });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForSelector('main .game');
    await page.waitForTimeout(500);
    return { context, page, errors };
  }
  try {
    { // 1. every step draws +1 (an odd number), so the walk ends at +7, and picking +1 loses; an even draw ends at -7. Either way the round must be counted.
      const { context, page, errors } = await open('walk', { draw: 1 });
      await page.getByRole('button', { name: 'Walk ends at +1' }).click();
      await page.getByRole('button', { name: 'Walk', exact: true }).click();
      await page.waitForTimeout(150);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(500);
      const rounds = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).stats.rounds || 0);
      check(rounds === 1 && !errors.length, `walk: a reload mid-walk settles the round (rounds counted: ${rounds})`);
      await context.close();
    }
    { // 2. u = 520000000 / 1e9 gives 0.96 / 0.48 = 2.00
      const { context, page, errors } = await open('crash', { draw: 520000000 });
      await page.getByRole('button', { name: '2×', exact: true }).first().click();
      const before = await wallet(page);
      await page.getByRole('button', { name: /^(Start|Bet|Launch|Place)/ }).first().click();
      await page.waitForFunction(() => /Cashed out|Crashed/.test(document.querySelector('.crash-message').textContent), null, { timeout: 20000 });
      const said = await page.locator('.crash-message').textContent();
      const net = (await wallet(page)) - before;
      check(net === 500 && !errors.length, `crash: auto 2x at a 2.00x crash point wins (net ${net}, "${said}")`);
      await context.close();
    }
    { // 3. a break started in a second tab refuses the Play bet in the first
      const { context, page, errors } = await open('threecard', { reduced: true });
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForSelector('button:has-text("Fold")');
      const other = await context.newPage();
      await other.goto(base + '#/', { waitUntil: 'load' });
      await other.evaluate(async () => (await import('./js/store.js')).startBreak(30));
      await page.waitForTimeout(400);
      await page.evaluate(() => [...document.querySelectorAll('main .game button')].find((b) => b.textContent === 'Play').click());
      await page.waitForTimeout(600);
      const msg = await page.locator('main .dice-message').first().textContent();
      check(!/You folded/.test(msg) && !errors.length, `three card: a refused Play bet keeps the hand ("${msg.slice(0, 60)}")`);
      await context.close();
    }
    { // 4. open a dialog while the wheel turns, after spinning by keyboard
      const { context, page, errors } = await open('roulette');
      await page.locator('.chip.c500, .rl-chip').first().click();
      await page.locator('[data-key="red"], .rl-spot, .rl-bet').first().click();
      await page.getByRole('button', { name: 'Spin', exact: true }).focus();
      await page.keyboard.press('Enter');
      await page.evaluate(async () => { const u = await import('./js/ui.js'); u.modal({ title: 'Edge check', body: u.h('p', { text: 'open' }), actions: [{ label: 'OK', value: 1 }] }); });
      await page.waitForFunction(() => document.querySelector('.rl-result').textContent !== '—' && !document.querySelector('.rl-result').hasAttribute('aria-busy'), null, { timeout: 30000 });
      await page.waitForTimeout(300);
      const inside = await page.evaluate(() => !!document.activeElement.closest('.modal-backdrop'));
      check(inside && !errors.length, 'roulette: the focus stays in the dialog when the spin ends');
      await context.close();
    }
    { // 5. the dialog holds the focus whatever the screen behind it does
      const { context, page, errors } = await open('dice');
      const held = await page.evaluate(async () => {
        const u = await import('./js/ui.js');
        const behind = [...document.querySelectorAll('main .game button')].find((b) => b.textContent === 'Roll');
        u.modal({ title: 'First', body: u.h('p', { text: 'one' }), actions: [{ label: 'OK', value: 1 }] });
        behind.focus();
        const one = !!document.activeElement.closest('.modal-backdrop');
        u.modal({ title: 'Second', body: u.h('p', { text: 'two' }), actions: [{ label: 'Fine', value: 1 }] });
        behind.focus();
        const two = document.activeElement.textContent;
        [...document.querySelectorAll('.modal button')].pop().click();
        behind.focus();
        const after = !!document.activeElement.closest('.modal-backdrop');
        document.querySelector('.modal button').click();
        behind.focus();
        return { one, two, after, closed: document.activeElement === behind };
      });
      check(held.one && held.two === 'Fine' && held.after && held.closed && !errors.length, `dialogs keep the focus, the top one first, and let go when closed ${JSON.stringify(held)}`);
      await context.close();
    }
    { // 6. a click on dialog text moves the focus to the page: the digits must still be the dialog's
      const { context, page, errors } = await open('yacht', { reduced: true });
      await page.getByRole('button', { name: /^Roll/ }).first().click();
      await page.waitForFunction(() => { const d = document.querySelector('.yht-die'); return d && !d.disabled; }, null, { timeout: 10000 });
      await page.evaluate(async () => { const u = await import('./js/ui.js'); u.modal({ title: 'Edge check', body: u.h('p', { class: 'edge-text', text: 'tap me' }), actions: [{ label: 'OK', value: 1 }] }); });
      await page.click('.edge-text');
      await page.keyboard.press('1');
      const held = await page.evaluate(() => document.querySelector('.yht-die').getAttribute('aria-pressed'));
      await page.evaluate(() => document.querySelector('.modal button').click());
      await page.keyboard.press('1');
      const after = await page.evaluate(() => document.querySelector('.yht-die').getAttribute('aria-pressed'));
      check(held === 'false' && after === 'true' && !errors.length, `yacht: a digit holds no die behind a dialog (held ${held}, after closing ${after})`);
      await context.close();
    }
    for (const [id, name] of [['dice', 'Roll'], ['keno', 'Play'], ['andarbahar', 'Deal']]) { // 7. one held press, one round
      const { context, page, errors } = await open(id, { reduced: true });
      if (id === 'keno') await page.getByRole('button', { name: 'Quick pick' }).click();
      await page.getByRole('button', { name, exact: true }).focus();
      for (let i = 0; i < 30; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(50); } // the repeats of one press
      await page.keyboard.up('Enter');
      await page.waitForTimeout(800);
      const count = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).stats.rounds || 0);
      const held = await count();
      await page.getByRole('button', { name, exact: true }).press('Enter');
      await page.waitForTimeout(800);
      const again = await count();
      check(held === 1 && again === 2 && !errors.length, `${id}: a held Enter plays one round (${held}), a new press another (${again})`);
      await context.close();
    }
    { // 8. the game's file is refused once
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(base, { waitUntil: 'load' });
      await page.waitForSelector('a.tile');
      let down = true;
      await page.route('**/js/games/dice.js', (r) => (down ? r.abort() : r.continue()));
      await page.evaluate(() => { location.hash = '#/dice'; });
      const said = await page.locator('main .load-failed h1').textContent({ timeout: 8000 }).catch(() => '');
      down = false;
      await page.getByRole('button', { name: 'Try again' }).click({ timeout: 4000 }).catch(() => {});
      const back = await page.getByRole('button', { name: 'Roll', exact: true }).waitFor({ timeout: 8000 }).then(() => true, () => false);
      check(/^This game did not\sload$/.test(said) && back, `a refused game file says so and loads on retry ("${said}", loaded ${back})`);
      await context.close();
    }
    // two tabs on the same game, each with a round open at once: both stakes and both returns are in the one wallet at the end
    for (const [id, start, finish] of [['blackjack', 'Deal', 'Stand'], ['videopoker', 'Deal', 'Draw'], ['letitride', 'Deal', 'Ride']]) {
      const { context, page, errors } = await open(id, { reduced: true });
      const other = await context.newPage();
      other.on('pageerror', (e) => errors.push(e.message));
      await other.goto(base + '#/' + id, { waitUntil: 'load' });
      await other.waitForSelector('main .game');
      await other.waitForTimeout(500);
      const press = async (tab, name) => {
        await tab.waitForFunction((n) => [...document.querySelectorAll('main .game button')].some((b) => b.textContent.trim() === n && !b.disabled && b.offsetParent), name, { timeout: 15000 }).catch(() => {});
        await tab.evaluate((n) => [...document.querySelectorAll('main .game button')].find((b) => b.textContent.trim() === n && !b.disabled && b.offsetParent)?.click(), name);
        await tab.waitForTimeout(400);
      };
      const stats = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1')); return { balance: s.balance, rounds: s.stats.rounds || 0, wagered: s.stats.wagered || 0, won: s.stats.won || 0 }; });
      for (const tab of [page, other]) { await tab.evaluate(() => document.querySelector('main .game .chip:not([disabled])')?.click()); await press(tab, start); }
      for (const tab of [page, other]) for (let n = 0; n < 4 && (await stats()).rounds < (tab === page ? 1 : 2); n++) await press(tab, finish);
      await page.waitForTimeout(2500);
      const a = await stats();
      check(a.rounds === 2 && a.wagered > 0 && a.balance === 100000 - a.wagered + a.won && !errors.length, `${id}: rounds in two tabs at once both count (rounds ${a.rounds}, staked ${a.wagered}, returned ${a.won}, wallet ${a.balance})`);
      await context.close();
    }
  } catch (e) {
    check(false, e.message.split('\n')[0]);
  } finally { await browser.close(); server.close(); }
  console.log(fails.length ? `${fails.length} failure(s)` : 'all edges hold');
  process.exit(fails.length ? 1 : 0);
});
