// Back-button check (games lane, 2026-12-23), about a minute and a half: a round is left for another page (pagehide gives the stake back or pays it), then the
// browser's Back button brings the game back from the back/forward cache. The restored screen must not be able to pay that round again. js/games/owed.js
// reloads such a page and has the store refuse its writes until then. The reload is held back here, as on a slow line, so that taps and a deal or show
// that is still running land on the old page first. --control serves the games without the refusal, and the check must then report the double payout.
// Usage: node tools/playtest/leave-back-check.cjs [--control] [--ids twinwheels,sealedbid,threecard]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const CONTROL = process.argv.includes('--control');
const IDS = process.argv.includes('--ids') ? process.argv[process.argv.indexOf('--ids') + 1].split(',') : ['twinwheels', 'sealedbid', 'hintshop', 'threecard', 'gumdropfalls'];
let holdMs = 0; // how long the next pages are held back: the reload of a restored page on a slow line
const DEALING = new Set(['threecard']); // left while the deal is still running, so the old page carries on by itself
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/elsewhere.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>elsewhere</title>elsewhere'); return; }
  const p = path.join(process.cwd(), url.replace(/\/$/, '/index.html'));
  fs.readFile(p, async (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    if (holdMs && p.endsWith('index.html')) await new Promise((r) => setTimeout(r, holdMs));
    let body = d;
    if (CONTROL && (url === '/js/games/owed.js' || url === '/js/games/gumdropfalls.js')) body = d.toString().replace(/(store\.)?freeze\(\);/, 'void 0;');
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(body);
  });
});
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1') || '{}'));
// Runs in the page. Playwright cannot reach a page while its reload is pending, so the old page presses its own buttons: after a restore from the cache it
// clicks every game button that could settle a round (not Deal, not the chips or the bet tools), as each becomes enabled.
function pressAfterRestore() {
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    sessionStorage.setItem('restored', '1');
    if (location.hash === '#/gumdropfalls') return; // its show runs on by itself
    const skip = /^(deal|clear|½|2×|←.*|paytable|your numbers)$/i;
    const tried = new Set();
    const press = () => {
      const b = [...document.querySelectorAll('.game button')].find((x) => !tried.has(x) && !x.disabled && !x.closest('.chips, .bet-line') && !skip.test(x.textContent.trim()));
      if (b && tried.size < 8) {
        tried.add(b);
        sessionStorage.setItem('pressed', String(tried.size));
        b.click();
      }
      setTimeout(press, 250);
    };
    setTimeout(press, 300);
  });
}
const balance = async (page) => (await saved(page)).balance ?? 10000;
const rounds = async (page) => (await saved(page)).stats?.rounds ?? 0;

// Gumdrop Falls pays a running show through its own handler: spin until a winning show is left, come back, and let the show finish.
async function gumdropCase(browser, base, errors) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(pressAfterRestore);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`gumdropfalls: ${e.message}`));
  try {
    for (let tries = 1; tries <= 40; tries++) {
      await page.goto(base + 'elsewhere.html');
      await page.goto(base + '#/gumdropfalls', { waitUntil: 'load' });
      await page.locator('.gdf-spin:not([disabled])').waitFor({ timeout: 15000 });
      await page.locator('.gdf-spin').click();
      await page.waitForTimeout(150);
      const staked = await balance(page);
      await page.goto(base + 'elsewhere.html');
      const left = await balance(page);
      if (left <= staked) continue; // nothing was owed for this spin
      const leftRounds = await rounds(page);
      holdMs = 18000;
      await page.goBack({ waitUntil: 'commit' });
      await page.waitForTimeout(21000);
      holdMs = 0;
      const end = await balance(page);
      const endRounds = await rounds(page);
      const restored = await page.evaluate(() => sessionStorage.getItem('restored') === '1');
      const ok = restored && end === left && endRounds === leftRounds;
      console.log(`${ok ? 'ok' : 'FAIL'}: gumdropfalls: spin ${tries} owed ${left - staked} when left; after Back ${end}, rounds ${leftRounds} then ${endRounds} (restored from cache: ${restored})${end > left || endRounds > leftRounds ? ' (the show was paid twice)' : ''}`);
      return ok;
    }
    console.log('FAIL: gumdropfalls: no winning show in 40 spins');
    return false;
  } finally {
    await ctx.close();
  }
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  // Playwright turns the back/forward cache off by default; this check needs it
  const browser = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] }); // the full build: the headless shell keeps no back/forward cache
  let bad = 0;
  const errors = [];
  const gumdrop = () => gumdropCase(browser, base, errors);
  try {
    for (const id of IDS) {
      if (id === 'gumdropfalls') { if (!(await gumdrop())) bad++; continue; }
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.addInitScript(pressAfterRestore);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.game .btn-primary');
      await page.waitForTimeout(400);
      const start = await balance(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      const dealing = DEALING.has(id);
      await page.waitForTimeout(dealing ? 200 : 1500); // mid-deal, or waiting for a choice
      const staked = await balance(page);
      await page.goto(base + 'elsewhere.html');
      const left = await balance(page);
      const leftRounds = await rounds(page);
      holdMs = 8000;
      await page.goBack({ waitUntil: 'commit' }); // a restore from the cache fires no load event
      await page.waitForTimeout(13000); // the reload lands after holdMs; until then the old page runs and presses
      holdMs = 0;
      const restored = await page.evaluate(() => sessionStorage.getItem('restored') === '1');
      const pressed = await page.evaluate(() => Number(sessionStorage.getItem('pressed') || 0));
      const end = await balance(page);
      const endRounds = await rounds(page);
      const ok = restored && left === start && end <= left && (end !== left || endRounds === leftRounds);
      if (!ok) bad++;
      console.log(`${ok ? 'ok' : 'FAIL'}: ${id}: ${start} then ${staked} staked; ${left} once left; after Back and ${pressed} presses ${end}, rounds ${leftRounds} then ${endRounds} (restored from cache: ${restored})${end > left || endRounds > leftRounds ? ' (the round was paid twice)' : ''}`);
      await ctx.close();
    }
    if (errors.length) { bad++; console.log('FAIL: page errors: ' + errors.slice(0, 3).join('; ')); }
  } finally {
    await browser.close();
    server.close();
  }
  if (CONTROL) {
    console.log(bad ? 'control: the check sees a double payout without the refusal' : 'control FAILED: no double payout seen without the refusal');
    process.exit(bad ? 0 : 1);
  }
  process.exit(bad ? 1 : 0);
});
