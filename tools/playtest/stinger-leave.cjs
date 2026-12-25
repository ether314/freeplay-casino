// Checks that a win stinger queued by a big win does not play once the player has left the screen (js/sound-modes.js, later()).
// A control stays on the dice route and must hear the jackpot stinger; the leave run changes route 150 ms after the 100x win and
// must hear no jackpot or megawin stinger afterwards. The win is forced through the store (placeBet, payout, finishRound).
// Usage: node tools/playtest/stinger-leave.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');
const STINGERS = ['jackpot', 'megawin'];

async function run(browser, base, report, leave) {
  const page = await newPage(browser, report);
  await page.goto(base + '#/dice', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const s = await import('/js/store.js');
    s.placeBet(1000);
    s.payout(100000);
    s.finishRound();
  });
  await page.waitForTimeout(150); // the win is settled and its stinger queued (sound-modes.js settle runs 60 ms after the round)
  const t0 = await now(page);
  if (leave) await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForTimeout(2000);
  const names = await namesSince(page, t0);
  await page.close();
  return names.filter((n) => STINGERS.includes(n));
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  let ok = false;
  try {
    const stayed = await run(browser, base, report, false);
    const left = await run(browser, base, report, true);
    report.control_stingers = stayed;
    report.left_stingers = left;
    ok = stayed.length > 0 && left.length === 0 && report.errors.length === 0;
  } catch (e) {
    report.error = String(e.message || e);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(report));
  if (!ok) { console.error('FAILED: a stinger played after leaving the screen, or the control heard none'); process.exit(1); }
  console.log('stinger-leave: ok');
})();
