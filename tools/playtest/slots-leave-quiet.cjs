// Checks that a Gem Rush spin left during its anticipation (the last drum turns slowly, with a riser) plays no tension cue and no
// coin after the player has left (js/games/slots.js afterFx and leftScreen). A control spin that stays must hear the tension cue.
// Spins are repeated until one anticipates (the cabinet takes the 'anticipate' class). Free play, so nothing is paid.
// Usage: node tools/playtest/slots-leave-quiet.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');
const MAX_SPINS = 60;

// spin until a spin anticipates; returns the time of the spin's start, or null
async function spinUntilAnticipates(page, leaveAtOnce) {
  for (let i = 0; i < MAX_SPINS; i++) {
    const t0 = await now(page);
    await page.keyboard.press('Space');
    const hit = await page.waitForFunction(() => document.querySelector('.anticipate') !== null, null, { timeout: 1500, polling: 20 }).then(() => true, () => false);
    if (hit) {
      if (leaveAtOnce) await page.evaluate(() => { location.hash = '#/'; });
      return t0;
    }
    await page.waitForTimeout(2600); // a plain spin ends, then the next
  }
  return null;
}

async function run(browser, base, report, leave) {
  const page = await newPage(browser, report);
  await page.goto(`${base}#/slots`, { waitUntil: 'load' }); // the flat Gem Rush (js/games/slots.js); gem3d has its own spin
  await page.waitForTimeout(1000);
  const t0 = await spinUntilAnticipates(page, leave);
  if (t0 === null) throw new Error('no anticipating spin in 60 tries');
  await page.waitForTimeout(3000);
  const names = await namesSince(page, t0);
  await page.close();
  return names.filter((n) => n === 'tension' || n === 'coin');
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
    report.control = stayed;
    report.left = left;
    ok = stayed.includes('tension') && left.length === 0 && report.errors.length === 0;
  } catch (e) {
    report.error = String(e.message || e);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(report));
  if (!ok) { console.error('FAILED: a tension or coin sounded after leaving, or the control heard no tension'); process.exit(1); }
  console.log('slots-leave-quiet: ok');
})();
