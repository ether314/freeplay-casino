// Hovering plays nothing, and neither does focusing the lobby's search box: an effect answers a press or a game event. Pointing at
// three tiles and focusing the search box leave the sound log empty; pressing a tile plays its click. Usage: node tools/playtest/hovertick.cjs
const { run } = require('./sound-serve.cjs');

run(async ({ browser, base, check }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { window.__sfxLog = []; });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  await page.waitForTimeout(900);
  const log = () => page.evaluate(() => window.__sfxLog.map((c) => c.name));
  const tiles = page.locator('a.tile');
  await page.mouse.move(2, 2);
  const start = (await log()).length;
  for (const i of [0, 1, 2]) {
    await tiles.nth(i).hover(); // hover() scrolls the tile into view and moves the mouse onto it
    await page.waitForTimeout(150);
  }
  const hovered = (await log()).slice(start);
  check(hovered.length === 0, `hovering over three tiles plays nothing (${hovered.join(',')})`);
  await page.locator('.game-search').focus();
  await page.keyboard.type('dic', { delay: 80 });
  const searched = (await log()).slice(start);
  check(searched.length === 0, `focusing and typing in the search box plays nothing (${searched.join(',')})`);
  await page.locator('a.tile:visible').first().click();
  const pressed = (await log()).slice(start);
  check(pressed.includes('click'), `pressing a tile clicks (${pressed.join(',')})`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
