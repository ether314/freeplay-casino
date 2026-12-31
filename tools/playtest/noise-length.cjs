// A noise burst plays to its own length. js/audio.js keeps a 1 s noise buffer and starts it from a random offset of up to 0.5 s,
// so a burst longer than that was cut short at a length that changed on each play. cheer (js/audio-extra.js) is two 1.5 s noise
// beds with a clap train; each render is taken off line and must still be sounding at 1.2 s, where its noise has about 0.3 s left.
// Usage: node tools/playtest/noise-length.cjs   (a few seconds)
const { run } = require('./sound-serve.cjs');

run(async ({ browser, base, check }) => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const ends = await page.evaluate(async () => {
    const A = await import('/js/audio.js');
    const out = [];
    for (let i = 0; i < 12; i++) out.push((await A.renderSfx('cheer')).seconds);
    return out;
  });
  const shortest = Math.min(...ends);
  check(ends.length === 12 && ends.every((s) => s > 0), `12 cheer renders (${ends.join(', ')} s)`);
  check(shortest >= 1.2, `every cheer noise still sounds at 1.2 s: shortest ends at ${shortest} s`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
