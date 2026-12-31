// Each of the seven Sin slots has its own reel spin, reel stop, win and loss: 28 effects, chosen by route, audible and silent by
// two seconds. One real spin on each machine asks for nothing but its own for those events.
// Usage: node tools/playtest/sin-sfx.cjs
const { run } = require('./sound-serve.cjs');

const SINS = ['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust'];
const EVENTS = ['spin', 'stop', 'win', 'lose'];

run(async ({ browser, base, check }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => { window.__sfxLog = []; });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);

  const out = await page.evaluate(async ([sins, events]) => {
    const A = await import('/js/audio.js');
    const names = {};
    const bad = [];
    for (const sin of sins) {
      history.replaceState(null, '', `#/${sin}`);
      for (const event of events) {
        const sound = A.effectFor?.(event) ?? event;
        names[`${sin} ${event}`] = sound;
        if (!A.sfxNames().includes(sound)) continue;
        for (const arg of [undefined, 1, 5]) {
          const r = await A.renderSfx(sound, arg);
          if (r.peak < 0.02 || r.seconds > 2) bad.push(`${sound}(${arg ?? ''}) peak ${r.peak} for ${r.seconds} s`);
        }
      }
      // a crown line asks for `bonus`
      names[`${sin} bonus`] = A.effectFor?.('bonus') ?? 'bonus';
    }
    history.replaceState(null, '', '#/');
    return { names, bad };
  }, [SINS, EVENTS]);

  const want = (sin, event) => `sin_${sin}_${event === 'bonus' ? 'win' : event}`;
  const wrong = Object.entries(out.names).filter(([k, v]) => v !== want(...k.split(' '))).map(([k, v]) => `${k} -> ${v}`);
  check(wrong.length === 0, `each sin chooses its own spin, stop, win and loss (${wrong.length} did not: ${wrong.slice(0, 6).join('; ')})`);
  check(out.bad.length === 0, `each is audible and silent by 2 s (${out.bad.slice(0, 4).join('; ')})`);

  for (const sin of SINS) {
    await page.evaluate((id) => { location.hash = `#/${id}`; }, sin);
    await page.waitForSelector('.btn-spin', { timeout: 15000 });
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.__sfxLog = []; });
    await page.click('.btn-spin');
    // the round ends in a win or a loss
    await page.waitForFunction(() => window.__sfxLog.some((e) => ['win', 'lose', 'bonus', 'chime'].includes(e.name)), null, { timeout: 15000 });
    const log = await page.evaluate(() => window.__sfxLog.filter((e) => ['spin', 'stop', 'win', 'lose', 'bonus'].includes(e.name)));
    const heard = [...new Set(log.map((e) => e.heard ?? e.name))];
    check(log.some((e) => e.name === 'spin') && log.some((e) => e.name === 'stop') && heard.every((s) => s.startsWith(`sin_${sin}_`)), `a real spin on ${sin}: ${heard.join(', ')}`);
  }
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
