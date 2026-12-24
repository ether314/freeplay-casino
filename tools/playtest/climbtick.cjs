// The crash flight ticks at its milestones (2x, 5x, 10x ...) and never as a loop. The crash point is held high (about 99x) so the
// flight outlasts the nine seconds watched: it passes 2x, 5x and 10x in that time, so three ticks. Usage: node tools/playtest/climbtick.cjs
const { run } = require('./sound-serve.cjs');

run(async ({ browser, base, check }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.__sfxLog = [];
    crypto.getRandomValues = (buf) => { buf.fill(990000000); return buf; }; // drawCrashPoint(0.99)
  });
  await page.goto(base + '#/crash', { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.locator('#main button', { hasText: /^₿5$/ }).first().click({ timeout: 800 }).catch(() => {});
  await page.locator('#main button', { hasText: /^Bet$/ }).first().click();
  await page.waitForTimeout(9000);
  const log = await page.evaluate(() => window.__sfxLog.map((c) => c.name));
  const ticks = log.filter((n) => n === 'tick').length;
  check(log.filter((n) => n === 'rocket').length === 1, `the launch effect plays once (${log.join(',')})`);
  check(ticks === 3, `three milestones passed, ${ticks} ticks`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
