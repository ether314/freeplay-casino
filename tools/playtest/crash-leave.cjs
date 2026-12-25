// Checks that a left screen plays no sound or effect afterwards, for three games:
//   lottery (Lucky Numbers): the draw's ball ticks and result sounds after the player leaves mid-draw (js/games/lottery.js);
//   gemswap (Gem Swap): the cascade's steps after the player leaves mid-cascade (js/games/gemswap.js);
//   crash (Crash): the cash-out sound and the big cash-out banner after a round left at 10x or more (js/games/crash.js).
// Each game runs twice: a control stays on its route and must hear its own sounds; the leave run changes route about 100 ms
// after the action and must hear none of them afterwards. Crash's point is forced high for the one bet (the flag makes the
// draw's getRandomValues return its top value), so the climb reaches 10x. Nothing is paid or posted.
// Usage: node tools/playtest/crash-leave.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage, namesSince, now } = require('./_leave-common.cjs');

const CASES = {
  lottery: { route: '#/lottery', names: ['tick', 'big', 'chime', 'lose'], wait: 3000 },
  gemswap: { route: '#/gemswap', names: ['coin', 'chime'], wait: 1500 },
  crash: { route: '#/crash', names: ['cashout', 'big'], wait: 1500 },
};

// Six picks, then Draw. The first ball is drawn at once; the leave run changes route 100 ms later, before the second ball.
async function lottery(page, leave) {
  for (const b of (await page.locator('.lt-num').all()).slice(0, 6)) await b.click();
  await page.getByRole('button', { name: 'Draw', exact: true }).click();
  const t0 = await now(page);
  await page.waitForTimeout(100);
  if (leave) await page.evaluate(() => { location.hash = '#/'; });
  return t0;
}

// Hint shows a valid pair; swapping it starts the cascade, whose first step lands about 160 ms later.
async function gemswap(page, leave) {
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  const labels = await page.locator('.gw-cell.hint').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  if (labels.length !== 2) throw new Error(`hint shows ${labels.length} cells, not 2`);
  await page.getByRole('button', { name: labels[0], exact: true }).click();
  await page.getByRole('button', { name: labels[1], exact: true }).click();
  const t0 = await now(page);
  await page.waitForTimeout(100);
  if (leave) await page.evaluate(() => { location.hash = '#/'; });
  return t0;
}

// The point is forced for this one bet only, then the climb is watched until it reaches 10x.
async function crash(page, leave) {
  await page.evaluate(() => { window.__forceCrash = true; });
  await page.getByRole('button', { name: 'Bet', exact: true }).click();
  await page.evaluate(() => { window.__forceCrash = false; });
  await page.waitForFunction(() => parseFloat(document.querySelector('.crash-mult')?.textContent) >= 10, null, { timeout: 30000 });
  const t0 = await now(page);
  if (leave) await page.evaluate(() => { location.hash = '#/'; });
  else await page.locator('.crash-cash').click();
  return t0;
}

const ACTIONS = { lottery, gemswap, crash };

async function run(browser, base, report, id, leave) {
  const c = CASES[id];
  const page = await newPage(browser, report);
  await page.addInitScript(() => {
    // crash draws its point with randInt(1e9): with the flag on, getRandomValues returns 999999999, a point far above 10x
    const orig = Crypto.prototype.getRandomValues;
    Crypto.prototype.getRandomValues = function (arr) {
      if (window.__forceCrash && arr.length === 1) { arr[0] = 999999999; return arr; }
      return orig.call(this, arr);
    };
  });
  await page.goto(base + c.route, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const t0 = await ACTIONS[id](page, leave);
  await page.waitForTimeout(c.wait);
  const names = await namesSince(page, t0);
  await page.close();
  return names.filter((n) => c.names.includes(n));
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [], control: {}, left: {} };
  let ok = false;
  try {
    for (const id of Object.keys(CASES)) {
      report.control[id] = await run(browser, base, report, id, false);
      report.left[id] = await run(browser, base, report, id, true);
    }
    ok = Object.keys(CASES).every((id) => report.control[id].length > 0 && report.left[id].length === 0) && report.errors.length === 0;
  } catch (e) {
    report.error = String(e.message || e);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(report));
  if (!ok) { console.error('FAILED: a sound or effect played after leaving the screen, or a control heard none'); process.exit(1); }
  console.log('crash-leave: ok');
})();
