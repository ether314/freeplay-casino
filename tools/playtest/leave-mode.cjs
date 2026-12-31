// Reproduces the "round paid after leaving its game" case (js/sound-modes.js, settle() and the hashchange handler).
// The bet is placed on the dice route, the player leaves at once, and only then is the big win paid and the round finished
// in the lobby. The hashchange handler takes the session as its baseline, so the stake is already in it: settle() sees a
// stake of 0 and returns, so no win mode and no win stinger should start. The control stays on the dice route: the same
// 100x win there must start the jackpot mode and its stinger, which proves the probe can see a mode and a stinger at all.
// Checks: the control hears the jackpot stinger and holds the jackpot mode; the leave run ends with no win mode and no
// jackpot, megawin or bigwin stinger. This is a characterization of intended silence, not a regression proof: the
// negative assertions would also pass on any base that shares js/sound-modes.js. The control keeps them from being vacuous.
// The lobby song is not asserted: headless runs never start the audio instances, so getState().track is null in both runs.
// Usage: node tools/playtest/leave-mode.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');
const STINGERS = ['jackpot', 'megawin', 'bigwin'];
const WIN_MODES = ['jackpot', 'bigwin'];

async function run(browser, base, report, leave) {
  const page = await newPage(browser, report);
  await page.goto(base + '#/dice', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const s = await import('/js/store.js');
    s.placeBet(1000); // the stake is placed before any leave, so it is in the hashchange baseline
  });
  const t0 = await now(page);
  if (leave) {
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForTimeout(300);
  }
  await page.evaluate(async () => {
    const s = await import('/js/store.js');
    s.payout(100000);
    s.finishRound();
  });
  await page.waitForTimeout(2000);
  const names = await namesSince(page, t0);
  const state = await page.evaluate(async () => {
    const a = await import('/js/audio.js');
    return { mode: a.getMode(), track: a.getState().track };
  });
  await page.close();
  return { stingers: names.filter((n) => STINGERS.includes(n)), mode: state.mode, track: state.track };
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  let ok = false;
  try {
    const control = await run(browser, base, report, false);
    const left = await run(browser, base, report, true);
    report.control = control;
    report.left = left;
    ok = control.stingers.includes('jackpot')
      && WIN_MODES.includes(control.mode)
      && left.stingers.length === 0
      && !WIN_MODES.includes(left.mode)
      && report.errors.length === 0;
  } catch (e) {
    report.error = String(e.message || e);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(report));
  if (!ok) { console.error('FAILED: the control heard no jackpot stinger or held no win mode, or a win mode or stinger played after leaving'); process.exit(1); }
  console.log('leave-mode: ok');
})();
