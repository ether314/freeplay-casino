// "Your numbers" closes properly when a break is started from it: the dialog is gone, and focus goes back to the
// "Your numbers" button that opened it. The break button used to remove the dialog's backdrop by hand, which skipped
// modal()'s close(), so the focus was never returned (js/main.js, "Take a break"). The check runs on the lobby at 390 px,
// where the hash does not change when the break starts, so only a real close can hand the focus back.
// Usage: node tools/playtest/numbers-break.cjs   (exit 0 = pass, 1 = fail)
const path = require('path');
const { chromium } = require('playwright');
const { serve, newPage } = require(path.join(__dirname, '_leave-common.cjs'));

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const report = { errors: [], failures: [] };
  try {
    const page = await newPage(browser, report);
    await page.goto(`${base}/#/`, { waitUntil: 'load' });
    await page.click('button.numbers-btn');
    await page.waitForSelector('[role="dialog"][aria-label="Your numbers"]');
    await page.click('button[aria-label="Take a break for 30 minutes"]');
    await page.waitForTimeout(400);

    const dialogOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"][aria-label="Your numbers"]'));
    if (dialogOpen) report.failures.push('the Your numbers dialog is still open after the break started');
    const backdrop = await page.evaluate(() => !!document.querySelector('.modal-backdrop'));
    if (backdrop) report.failures.push('a modal backdrop is still on the page after the break started');
    const focus = await page.evaluate(() => {
      const a = document.activeElement;
      return a && a.classList.contains('numbers-btn') ? 'numbers-btn' : a ? `${a.tagName.toLowerCase()}${a.className ? '.' + String(a.className).split(' ')[0] : ''}` : 'nothing';
    });
    if (focus !== 'numbers-btn') report.failures.push(`focus is on ${focus}, not back on the Your numbers button`);
    if (report.errors.length) report.failures.push(`page errors: ${report.errors.join(' | ')}`);
    await page.context().close();
  } finally {
    await browser.close();
    server.close();
  }
  if (report.failures.length) {
    console.log('FAIL numbers-break');
    for (const f of report.failures) console.log('  - ' + f);
    process.exit(1);
  }
  console.log('PASS numbers-break: the dialog closed and focus returned to Your numbers');
})().catch((e) => {
  console.log('FAIL numbers-break: ' + e.message);
  process.exit(1);
});
