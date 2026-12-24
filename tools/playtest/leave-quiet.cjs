// Checks that a deal left mid-animation plays no more effects or coin showers on the next screen (js/ui.js sleepHere, used by
// js/games/acefirst.js and js/games/wheel.js). A control stays and must hear the deal's own sounds; each leave run changes route
// at once after the deal click and must hear none of them afterwards; a return to the same route inside the deal's length is
// checked too, since the old deal must not resume on the returned screen. Free play, so nothing is paid.
// Usage: node tools/playtest/leave-quiet.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');
const DEAL_SOUNDS = ['flip', 'lose', 'cashout', 'click', 'win', 'coins'];
const ROUTES = [
  { route: 'acefirst', deal: 'Deal' },
  { route: 'wheel', deal: 'Spin' },
];

// mode: 'stay' (control: the deal plays out), 'leave' (route changes at once), 'return' (route changes at once, then the
// player comes back to the same route within the deal's length; nothing of the old deal may sound after the return)
async function run(browser, base, report, { route, deal }, mode) {
  const page = await newPage(browser, report);
  await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const button = page.getByRole('button', { name: deal, exact: false }).first();
  if ((await button.count()) === 0) throw new Error(`no ${deal} button on #/${route}`);
  const t0 = await now(page);
  await button.click();
  if (mode !== 'stay') await page.evaluate(() => { location.hash = '#/'; });
  let t1 = t0;
  if (mode === 'return') {
    await page.waitForTimeout(1000);
    await page.evaluate((r) => { location.hash = `#/${r}`; }, route);
    t1 = await now(page);
  }
  await page.waitForTimeout(5500); // longer than the wheel's spin (4200 ms), so a control hears its whole result
  const names = await namesSince(page, t1);
  await page.close();
  return names.filter((n) => DEAL_SOUNDS.includes(n));
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [], routes: {} };
  let ok = false;
  try {
    for (const r of ROUTES) {
      const stayed = await run(browser, base, report, r, 'stay');
      const left = await run(browser, base, report, r, 'leave');
      const back = await run(browser, base, report, r, 'return');
      report.routes[r.route] = { control: stayed, left, returned: back };
      if (stayed.length === 0 || left.length > 0 || back.length > 0) report.routes[r.route].bad = true;
    }
    ok = !Object.values(report.routes).some((x) => x.bad) && report.errors.length === 0;
  } catch (e) {
    report.error = String(e.message || e);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(report));
  if (!ok) { console.error('FAILED: a deal sounded after leaving, or a control heard nothing'); process.exit(1); }
  console.log('leave-quiet: ok');
})();
