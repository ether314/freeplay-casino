// Auto spins: the reason a run stops (casino empty-purse handling, 2026-12-25). A run that stops because a break started must say so
// ("Stopped because a break started"), and one that stops because the purse fell under ₿1.00 must say "Not enough tokens for the next
// spin". Both are set mid-run through the page's storage event, as another tab would, so the stop comes from the lock the loop checks
// before each spin. Before this change both cases printed "Could not start the next spin".
//
// Usage: node tools/playtest/auto-stop-reason.cjs     (any working directory; needs Playwright with Chromium; under two minutes)
// Exit 0 when both stop lines are right, 1 otherwise.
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

// Starts an Auto spins run on the slots page with the default setup, then changes the stored wallet while it runs.
async function runAndChange(browser, base, change) {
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
    await page.getByRole('button', { name: 'Start', exact: true }).first().click({ timeout: 10000 });
    await page.waitForSelector('.pm-status:not([hidden])', { timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.evaluate(([k, v]) => {
      localStorage.setItem(k, v);
      window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: v }));
    }, [KEY, JSON.stringify(change)]);
    await page.waitForFunction(() => /Stopped|Could not|Not enough|Auto spins ended/.test(document.querySelector('.pm-note')?.textContent || ''), null, { timeout: 150000 });
    const note = (await page.locator('.pm-note').textContent()) || '';
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    return note;
  } finally {
    await context.close();
  }
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  const cases = [
    { name: 'break', change: { balance: 1000, breakUntil: Date.now() + 600000 }, want: 'Stopped because a break started' },
    { name: 'empty purse', change: { balance: 50 }, want: 'Not enough tokens for the next spin' },
  ];
  try {
    for (const c of cases) {
      try {
        const note = await runAndChange(browser, base, c.change);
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
    console.log(failed ? `${failed} case(s) failed` : 'both stop lines are right');
    process.exit(failed ? 1 : 0);
  }
});
