// A roulette spin sounds as two short effects: the launch ('wheel') when the wheel starts and the ball's drop ('wheeldrop') as it
// lands, in the 3D wheel and in the flat one (WebGL withheld). With reduced motion there is no launch, and the drop is still
// heard before the result's sound. Usage: node tools/playtest/roulette-sfx.cjs   (about 30 seconds)
const { run } = require('./sound-serve.cjs');

run(async ({ browser, base, check }) => {
  for (const [flat, calm] of [[false, false], [true, false], [false, true], [true, true]]) {
    const label = (flat ? 'flat wheel' : '3D wheel') + (calm ? ', reduced motion' : '');
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((noGl) => {
      window.__sfxLog = [];
      if (!noGl) return;
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : get.call(this, type, ...rest); };
    }, flat);
    if (calm) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + '#/roulette', { waitUntil: 'load' });
    if (!flat) await page.waitForSelector('.wheel-wrap.is3d', { timeout: 20000 });
    await page.waitForTimeout(800);
    await page.locator('button.spot[data-key="red"]').click();
    await page.getByRole('button', { name: 'Spin', exact: true }).click();
    await page.waitForFunction(() => window.__sfxLog.some((c) => c.name === 'win' || c.name === 'lose'), null, { timeout: 30000 });
    const log = await page.evaluate(() => window.__sfxLog.map((c) => ({ name: c.name, t: c.t })));
    const launch = log.filter((c) => c.name === 'wheel');
    const drop = log.filter((c) => c.name === 'wheeldrop');
    const result = log.find((c) => c.name === 'win' || c.name === 'lose');
    const gap = launch.length && drop.length ? (drop[0].t - launch[0].t) / 1000 : 0;
    const room = drop.length ? (result.t - drop[0].t) / 1000 : 0;
    check(launch.length === (calm ? 0 : 1) && drop.length === 1, `${label}: one launch and one drop (${launch.length}, ${drop.length})`);
    if (!calm) check(gap > 4.3, `${label}: the drop comes as the wheel lands, ${gap.toFixed(2)} s after the launch`);
    check(room > 0.3, `${label}: the drop is heard before the result's sound, ${room.toFixed(2)} s`);
    check(errors.length === 0, `${label}: no page errors (${errors.slice(0, 2).join(' | ')})`);
    await page.close();
  }
});
