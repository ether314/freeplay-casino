// Auto spins: the reason a run stops (casino empty-purse handling, 2026-12-25). A run that stops because a break is on must say so
// ("Stopped because you are on a break", whether the break began before the run or during it), and one that stops because the purse
// fell under ₿1.00 must say "Not enough tokens for the next spin". The mid-run cases set the lock through the page's storage event, as
// another tab would, so the stop comes from the lock the loop checks before each spin. The third case sets the break while the Auto
// setup is open, so the run starts during the break. Before this change each case printed "Could not start the next spin".
//
// Usage: node tools/playtest/auto-stop-reason.cjs     (any working directory; needs Playwright with Chromium; a few minutes)
// Exit 0 when every stop line is right, 1 otherwise.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const KEY = 'freeplay.v1';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// Writes a wallet and fires the storage event the page listens for, as another tab would.
async function writeWallet(page, save) {
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k, v);
    window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: v }));
  }, [KEY, JSON.stringify(save)]);
}

// Starts an Auto spins run on the slots page with the default setup. `before` is written while the setup is open (the run then
// starts during that state); `after` is written once the run is going.
async function runOnce(browser, base, { before = null, after = null }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  try {
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ balance: 1000 })]);
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(() => { location.hash = '#/slots'; });
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Auto spins' }).first().click({ timeout: 10000 });
    if (before) {
      await page.waitForTimeout(300);
      await writeWallet(page, before);
      await page.waitForTimeout(300);
    }
    await page.getByRole('button', { name: 'Start', exact: true }).first().click({ timeout: 10000 });
    // a run that starts behind a lock can stop before its status line shows: either one is the start
    await page.waitForFunction(() => !!document.querySelector('.pm-status:not([hidden])') || /Stopped|Could not|Not enough/.test(document.querySelector('.pm-note')?.textContent || ''), null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    if (after) await writeWallet(page, after);
    await page.waitForFunction(() => /Stopped|Could not|Not enough|Auto spins ended/.test(document.querySelector('.pm-note')?.textContent || ''), null, { timeout: 150000 });
    const note = (await page.locator('.pm-note').textContent()) || '';
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    return note;
  } finally {
    await context.close();
  }
}

// A run can end on a big win before the lock is written (a random result, not the lock under test): that run is set aside and played again.
async function runCase(browser, base, c) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const note = await runOnce(browser, base, c);
    if (note.includes('Stopped on a big win') && attempt < 3) continue;
    return note;
  }
  return '';
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  const cases = [
    { name: 'break during a run', after: { balance: 1000, breakUntil: Date.now() + 600000 }, want: 'Stopped because you are on a break' },
    { name: 'empty purse during a run', after: { balance: 50 }, want: 'Not enough tokens for the next spin' },
    { name: 'break set while the setup is open', before: { balance: 1000, breakUntil: Date.now() + 600000 }, want: 'Stopped because you are on a break' },
  ];
  try {
    for (const c of cases) {
      try {
        const note = await runCase(browser, base, c);
        if (!note.includes(c.want)) throw new Error(`stop line was "${note.slice(0, 120)}", expected it to say "${c.want}"`);
        console.log(`ok   ${c.name}: "${c.want}"`);
      } catch (e) {
        failed += 1;
        console.log(`FAIL ${c.name}: ${e.message}`);
      }
    }
  } finally {
    await browser.close();
    server.close();
    console.log(failed ? `${failed} case(s) failed` : 'every stop line is right');
    process.exit(failed ? 1 : 0);
  }
});
