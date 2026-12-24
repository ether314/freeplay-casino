// Checks that a Gem Rush spin left during its anticipation (the last drum turns slowly, with a riser) plays no tension cue and no
// coin after the player has left (js/games/slots.js afterFx and leftScreen). A control spin that stays must hear the tension cue.
// The anticipation needs the same top symbol on the first three drums, which is rare by chance, so the page's random source
// (crypto.getRandomValues, which js/rng.js reads) is set to one fixed value for each spin: every drum then stops on the same
// strip index. The control scans the index until a spin anticipates; the leave run reuses that index. Free play, so nothing is paid.
// Usage: node tools/playtest/slots-leave-quiet.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');
const MAX_INDEX = 40;

async function rigRandom(context) {
  await context.addInitScript(() => {
    window.__rigRandom = null; // when set, every random word the page draws is this value (a test seam, off by default)
    const real = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (arr) => {
      if (window.__rigRandom !== null && arr instanceof Uint32Array && arr.length === 1) { arr[0] = window.__rigRandom; return arr; }
      return real(arr);
    };
  });
}

// one spin at a fixed index; resolves to whether the cabinet took the anticipate class, and the spin's start time
async function spinAt(page, index, leaveAtOnce) {
  await page.evaluate((i) => { window.__rigRandom = i; }, index);
  const t0 = await now(page);
  await page.keyboard.press('Space');
  const hit = await page.waitForFunction(() => document.querySelector('.anticipate') !== null, null, { timeout: 1500, polling: 20 }).then(() => true, () => false);
  if (hit && leaveAtOnce) await page.evaluate(() => { location.hash = '#/'; });
  return { hit, t0 };
}

async function run(browser, base, report, index, leave) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await context.addInitScript(() => { window.__sfxLog = []; });
  await rigRandom(context);
  const page = await context.newPage();
  page.on('pageerror', (e) => report.errors.push(String(e.message)));
  await page.goto(`${base}#/slots`, { waitUntil: 'load' }); // the flat Gem Rush (js/games/slots.js); gem3d has its own spin
  await page.waitForTimeout(1000);
  let found = null;
  if (index === null) {
    for (let i = 0; i < MAX_INDEX && found === null; i++) {
      const r = await spinAt(page, i, false);
      if (r.hit) found = { index: i, t0: r.t0 };
      else await page.waitForTimeout(2600); // a plain spin ends, then the next
    }
    if (found === null) throw new Error(`no anticipating index in ${MAX_INDEX} tries`);
    if (leave) { await page.close(); await context.close(); return { index: found.index, names: [] }; }
  } else {
    const r = await spinAt(page, index, leave);
    if (!r.hit) throw new Error(`index ${index} did not anticipate`);
    found = { index, t0: r.t0 };
  }
  await page.waitForTimeout(3000);
  const names = await namesSince(page, found.t0);
  await page.close();
  await context.close();
  return { index: found.index, names: names.filter((n) => n === 'tension' || n === 'coin') };
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  let ok = false;
  try {
    const control = await run(browser, base, report, null, false);
    const left = await run(browser, base, report, control.index, true);
    report.index = control.index;
    report.control = control.names;
    report.left = left.names;
    ok = control.names.includes('tension') && left.names.length === 0 && report.errors.length === 0;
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
