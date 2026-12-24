// Checks that a Gem Rush spin left during its anticipation (the last drum turns slowly, with a riser) plays no tension cue and no
// coin after the player has left (js/games/slots.js afterFx and leftScreen). A control spin that stays must hear the tension cue.
// The anticipation needs the same top symbol on the middle row of the first three drums, which chance rarely gives in a short run,
// so the page's random words (crypto.getRandomValues, which js/rng.js reads) are set for the next five draws: the stop each drum
// takes, chosen from the strips in js/games/slots-math.js so the middle row shows the same top symbol. Free play, so nothing is paid.
// Usage: node tools/playtest/slots-leave-quiet.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');

async function rigRandom(context) {
  await context.addInitScript(() => {
    window.__rigQueue = []; // the next random words to hand out (a test seam; empty by default, so the player's draws are unchanged)
    const real = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (arr) => {
      if (window.__rigQueue.length && arr instanceof Uint32Array && arr.length === 1) { arr[0] = window.__rigQueue.shift(); return arr; }
      return real(arr);
    };
  });
}

// the five stops that put one top symbol on the middle row of the first three drums (a stop k shows strip[k + 1] in the middle)
async function anticipatingStops(page) {
  const stops = await page.evaluate(async () => {
    const m = await import('/js/games/slots-math.js');
    for (const sym of ['seven', 'diamond', 'bar']) {
      const ks = [];
      for (let r = 0; r < 3; r++) {
        const s = m.STRIPS[r];
        let k = -1;
        for (let i = 0; i < m.STRIP_LENGTH && k < 0; i++) if (s[(i + 1) % s.length] === sym) k = i;
        if (k >= 0) ks.push(k);
      }
      if (ks.length === 3) return [...ks, 0, 0];
    }
    return null;
  });
  if (!stops) throw new Error('no strip stop puts a top symbol on the first three drums');
  return stops;
}

// one spin with the stops set; resolves to whether the cabinet took the anticipate class, and the spin's start time
async function spin(page, stops, leaveAtOnce) {
  await page.evaluate((q) => { window.__rigQueue = q.slice(); }, stops);
  const t0 = await now(page);
  await page.keyboard.press('Space');
  const hit = await page.waitForFunction(() => document.querySelector('.anticipate') !== null, null, { timeout: 1500, polling: 20 }).then(() => true, () => false);
  if (hit && leaveAtOnce) await page.evaluate(() => { location.hash = '#/'; });
  return { hit, t0 };
}

async function run(browser, base, report, stops, leave) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await context.addInitScript(() => { window.__sfxLog = []; });
  await rigRandom(context);
  const page = await context.newPage();
  page.on('pageerror', (e) => report.errors.push(String(e.message)));
  await page.goto(`${base}#/slots`, { waitUntil: 'load' }); // the flat Gem Rush (js/games/slots.js); gem3d has its own spin
  await page.waitForTimeout(1000);
  const chosen = stops ?? (await anticipatingStops(page));
  const r = await spin(page, chosen, leave);
  if (!r.hit) throw new Error(`the spin with stops ${chosen.join(',')} did not anticipate`);
  await page.waitForTimeout(3000);
  const names = await namesSince(page, r.t0);
  await page.close();
  await context.close();
  return { stops: chosen, names: names.filter((n) => n === 'tension' || n === 'coin') };
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  let ok = false;
  try {
    const control = await run(browser, base, report, null, false);
    const left = await run(browser, base, report, control.stops, true);
    report.stops = control.stops;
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
