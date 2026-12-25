// Every effect is short: each name in sfxNames() is rendered off line, without the engine's two-second cut, and must be silent by
// two seconds on its own (so the cut never takes the end off one), whatever its argument, and must be audible with none.
// Usage: node tools/playtest/sfx-length.cjs   (about three minutes, so it is not in feelall.sh)
const { run } = require('./sound-serve.cjs');

run(async ({ browser, base, check }) => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const out = await page.evaluate(async () => {
    const A = await import('/js/audio.js');
    const long = [];
    const quiet = [];
    let longest = { seconds: 0 };
    for (const name of A.sfxNames()) {
      let worst = null;
      // no argument, small counts and tiers, and the durations in milliseconds the games pass
      for (const arg of [undefined, 1, 2, 3, 6, 100, 1200, 10000]) {
        const r = await A.renderSfx(name, arg);
        if (arg === undefined && r.peak < 0.005) quiet.push(name);
        if (!worst || r.seconds > worst.seconds) worst = { name, arg, seconds: r.seconds };
      }
      if (worst.seconds > 2) long.push(`${name}(${worst.arg ?? ''}) ${worst.seconds}`);
      if (worst.seconds > longest.seconds) longest = worst;
    }
    return { count: A.sfxNames().length, long, quiet, longest };
  });
  check(out.count >= 120, `${out.count} effects rendered`);
  check(out.long.length === 0, `silent by 2 s: longest ${out.longest.name}(${out.longest.arg ?? ''}) at ${out.longest.seconds} s${out.long.length ? `; over: ${out.long.join(', ')}` : ''}`);
  check(out.quiet.length === 0, `each is audible (${out.quiet.join(', ')})`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
