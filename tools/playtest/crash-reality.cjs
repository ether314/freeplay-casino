// A reality check that falls due while a Crash or Crash Boost round is climbing waits for the round: no dialog covers Cash out, and
// the dialog opens the moment the round settles (cashed out or crashed). Also: a check due between rounds still opens on the timer,
// and one held by a round that is left for the lobby opens there.
// Usage: node tools/playtest/crash-reality.cjs   (needs Playwright with Chromium). Exit 1 when any check fails.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ' (' + detail + ')'}`);
};

// Runs before the page's scripts: the crash draw is fixed by window.__u (randInt(1e9) returns it), and the check is due each minute.
const INIT = () => {
  window.__u = 960000000; // a crash point of 24× (25.5× on Boost): about ten seconds of climb
  const orig = Crypto.prototype.getRandomValues;
  Crypto.prototype.getRandomValues = function (a) {
    if (a instanceof Uint32Array && a.length === 1) { a[0] = window.__u; return a; }
    return orig.call(this, a);
  };
  localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 1000000, realityMinutes: 1 }));
};

async function run(browser, base, id) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(INIT);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '#/' + id, { waitUntil: 'load' });
  const bet = page.locator('.crash-panel button.btn-primary:not(.crash-cash)');
  const cash = page.locator('.crash-cash');
  const dialogs = () => page.locator('.modal-backdrop').count();
  const message = () => page.locator('.crash-message').textContent();
  const due = () => page.evaluate(async () => {
    const m = await import('/js/store.js');
    for (let i = 0; i < 60; i++) m.tickSecond(); // one minute of play
  });
  // whether the dialog is up in the same turn as the settle, before the one-second timer could have opened it
  const watchSettle = () => page.evaluate(() => {
    window.__atSettle = null;
    const msg = document.querySelector('.crash-message');
    new MutationObserver((_, seen) => {
      if (!/Cashed out|Crashed|Busted/.test(msg.textContent)) return;
      seen.disconnect();
      window.__atSettle = !!document.querySelector('.modal-backdrop');
    }).observe(msg, { childList: true, characterData: true, subtree: true });
  });
  const keepPlaying = async () => {
    await page.waitForTimeout(700); // the buttons ignore the first 600 ms
    await page.locator('.modal-actions button', { hasText: 'Keep playing' }).click({ timeout: 3000 });
  };
  const newRound = async () => {
    await page.locator('.chip.c500').click({ timeout: 3000 });
    await bet.click({ timeout: 3000 });
    await cash.waitFor({ state: 'visible', timeout: 3000 });
  };

  try {
    // 1. due mid-flight, then cashed out by hand
    await bet.waitFor({ timeout: 10000 });
    await newRound();
    await due();
    await page.waitForTimeout(1600); // longer than the app's timer
    check(`${id}: no dialog while the round climbs`, (await dialogs()) === 0 && (await cash.isVisible()), `dialogs ${await dialogs()}, ${await message()}`);
    await watchSettle();
    await cash.click({ timeout: 3000 });
    check(`${id}: Cash out works with the check due`, /Cashed out at/.test(await message()), await message());
    check(`${id}: the dialog opens as the round settles`, (await page.evaluate(() => window.__atSettle)) === true && (await dialogs()) === 1);
    const text = (await page.locator('.modal-body').textContent({ timeout: 3000 })) || '';
    check(`${id}: the dialog counts the settled round`, /over 1 round\./.test(text), text);
    await keepPlaying();
    check(`${id}: Keep playing returns the focus to Bet`, await bet.evaluate((b) => document.activeElement === b), await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)));

    // 2. due mid-flight, left to crash
    await page.evaluate(() => { window.__u = 800000000; }); // 4.8×: about five seconds
    await newRound();
    await due();
    await watchSettle();
    await page.waitForTimeout(1600);
    check(`${id}: no dialog while a round that will crash climbs`, (await dialogs()) === 0 && (await cash.isVisible()), `dialogs ${await dialogs()}, ${await message()}`);
    await page.waitForFunction(() => window.__atSettle !== null, null, { timeout: 15000 });
    check(`${id}: the dialog follows the crash`, (await page.evaluate(() => window.__atSettle)) === true && /Crashed at/.test(await message()), await message());
    await keepPlaying();

    // 3. due between rounds: the timer opens it as before
    await due();
    await page.waitForSelector('.modal-backdrop', { timeout: 3000 }).catch(() => {});
    check(`${id}: a check due between rounds still opens`, (await dialogs()) === 1);
    await keepPlaying();

    // 4. held by a round that the player leaves
    await page.evaluate(() => { window.__u = 960000000; });
    await newRound();
    await due();
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('.modal-backdrop', { timeout: 3000 }).catch(() => {});
    check(`${id}: a held check opens after leaving mid-round`, (await dialogs()) === 1);
  } catch (e) {
    check(`${id}: ran to the end`, false, e.message.split('\n')[0]);
  }
  check(`${id}: no page errors`, errors.length === 0, errors.join(' | '));
  await context.close();
}

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    for (const id of ['crash', 'crashboost']) await run(browser, `http://127.0.0.1:${server.address().port}/`, id);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exitCode = failed ? 1 : 0;
});
