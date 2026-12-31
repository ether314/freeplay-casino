// Checks the coin effect on the bankrupt dialog's top-up. On an empty purse, Deal on acefirst opens the "Out of crypto tokens" dialog.
// Add plays exactly one 'coin' and adds the tokens; Back to lobby plays no 'coin' and leaves the purse empty. The purse is emptied
// through the store (placeBet on the whole balance), since Deal stays enabled only while the bet is at least the minimum.
// The lobby's claim card has the same Add button: it plays one 'coin' when it adds tokens, and the purse starts empty from storage.
// Serves the repo on a free port for the run only. Nothing is paid.
// Usage: node tools/playtest/topup-sound.cjs   (about 15 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// opens the bankrupt dialog on acefirst: empties the purse through the store, then presses Deal (its bet is still the default 500)
async function openBankrupt(browser, base, report, label) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(() => { window.__sfxLog = []; });
  await page.goto(base + '#/acefirst', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await page.evaluate(async () => {
    const audio = await import('/js/audio.js');
    audio.setSoundOn(true);
    const store = await import('/js/store.js');
    store.placeBet(store.getState().balance);
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => [...document.querySelectorAll('#main button')].find((b) => b.textContent.trim() === 'Deal')?.click());
  await page.waitForSelector('.modal-backdrop button', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  report[label + 'Opened'] = await page.evaluate(() => [...document.querySelectorAll('.modal-backdrop button')].map((b) => b.textContent.trim()).join('|'));
  await page.evaluate(() => { window.__sfxLog = []; });
  return page;
}

// the lobby's claim card: Add on an empty purse (the purse is set in storage before the page loads)
async function lobbyAdd(browser, base, report) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(() => {
    window.__sfxLog = [];
    if (!sessionStorage.getItem('topup-lobby-seeded')) {
      sessionStorage.setItem('topup-lobby-seeded', '1');
      localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 0 }));
    }
  });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  report.lobbyAddFound = await page.locator('.claim .btn-ghost', { hasText: /^Add/ }).count();
  if (report.lobbyAddFound) await page.locator('.claim .btn-ghost', { hasText: /^Add/ }).first().click();
  await page.waitForTimeout(500);
  return page;
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    // A: Add plays one coin and tops the purse up
    const add = await openBankrupt(browser, base, report, 'add');
    await add.evaluate(() => [...document.querySelectorAll('.modal-backdrop button')].find((b) => /^Add/.test(b.textContent.trim()))?.click());
    await add.waitForTimeout(500);
    report.coinsOnAdd = await add.evaluate(() => window.__sfxLog.filter((c) => c.name === 'coin').length);
    report.balanceAfterAdd = await add.evaluate(async () => (await import('/js/store.js')).getState().balance);
    await add.close();
    // B: Back to lobby plays no coin and adds nothing
    const back = await openBankrupt(browser, base, report, 'back');
    await back.evaluate(() => [...document.querySelectorAll('.modal-backdrop button')].find((b) => b.textContent.trim() === 'Back to lobby')?.click());
    await back.waitForTimeout(600);
    report.coinsOnBack = await back.evaluate(() => window.__sfxLog.filter((c) => c.name === 'coin').length);
    report.balanceAfterBack = await back.evaluate(async () => (await import('/js/store.js')).getState().balance);
    report.hashAfterBack = await back.evaluate(() => location.hash);
    await back.close();
    // C: the lobby's Add plays one coin and tops the purse up
    const lobby = await lobbyAdd(browser, base, report);
    report.coinsOnLobbyAdd = await lobby.evaluate(() => window.__sfxLog.filter((c) => c.name === 'coin').length);
    report.balanceAfterLobbyAdd = await lobby.evaluate(async () => (await import('/js/store.js')).getState().balance);
    await lobby.close();
    report.ok = report.coinsOnAdd === 1 && report.balanceAfterAdd === 10000
      && report.coinsOnBack === 0 && report.balanceAfterBack === 0 && report.hashAfterBack === '#/'
      && report.lobbyAddFound === 1 && report.coinsOnLobbyAdd === 1 && report.balanceAfterLobbyAdd === 10000
      && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, report }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
