// A noise burst plays to its own length. js/audio.js keeps a 1 s noise buffer and starts it from a random offset of up to 0.5 s,
// so a burst longer than that was cut short at a length that changed on each play. This renders one 1.5 s noise bed, the kind
// cheer (js/audio-extra.js) plays, 12 times off line, and each render must still be above 1e-4 at 1.3 s (the envelope is about 0.2 s from its floor there;
// the 1e-3 floor used for effects would end it near 1.0 s even when it is whole). The render is of the noise alone: no claps, so nothing else can end it.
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
    for (let i = 0; i < 12; i++) out.push((await A.renderNoise(1.5, { type: 'bandpass', freq: 1300, q: 0.6, gain: 0.12, a: 0.5, rev: 0.3 }, 0.0001)).seconds);
    return out;
  });
  const shortest = Math.min(...ends);
  check(ends.length === 12 && ends.every((s) => s > 0), `12 renders of a 1.5 s noise (${ends.join(', ')} s)`);
  check(shortest >= 1.3, `every render still sounds at 1.3 s: shortest ends at ${shortest} s`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
