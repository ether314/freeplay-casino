// No timed round runs on behind the reality check. The real check is made due in the middle of each thing that moves on a timer (the
// timed arcade games, Gem Breaker's ball, Bingo's Auto call, a slot's auto spins); once its dialog is up, the round must stand still until it is closed.
// The arcade games then carry on (which also shows they were still running); the auto callers stay stopped. Quick Draw and Gem Echo
// give one cue and then wait for a tap, so it is "carries on" that catches a round that ran on behind the dialog there.
// Crash and Crash Boost hold the check back instead: tools/playtest/crash-reality.cjs. A new timed round belongs in one of the two.
// The dice case is about the answer instead: a Back gesture closes the dialog without one, so the check must come back.
// Usage: node tools/playtest/reality-rounds.cjs [id ...]   (needs Playwright with Chromium). Exit 1 when any check fails.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ' (' + detail + ')'}`);
};

const ARCADE = ['whack', 'catch', 'stack', 'strike', 'reaction', 'echo'];

const due = (page) => page.evaluate(async () => {
  const m = await import('/js/store.js');
  for (let i = 0; i < 60; i++) m.tickSecond(); // one minute of play
});
const dialogUp = (page) => page.getByRole('button', { name: 'Keep playing' }).waitFor({ timeout: 8000 });
const keepPlaying = async (page) => {
  await page.waitForTimeout(700); // the buttons ignore the first 600 ms
  await page.getByRole('button', { name: 'Keep playing' }).click({ timeout: 3000 });
};

// What must not change behind the dialog, read after `settle` ms and again after `hold` ms.
async function held(page, read, settle, hold) {
  await page.waitForTimeout(settle);
  const before = await read();
  await page.waitForTimeout(hold);
  return { before, after: await read() };
}

async function arcade(page, id) {
  const read = () => page.locator('.mg').evaluate((el) => el.outerHTML);
  const start = page.locator('.mg-overlay button', { hasText: 'Start' });
  await start.click({ trial: true, timeout: 10000 }); // waits until it can be pressed
  // Start and the minute of play in one step: the check looks once a second, and Gem Echo's sequence is over in little more.
  await start.evaluate(async (button) => {
    const m = await import('/js/store.js');
    button.click();
    for (let i = 0; i < 60; i++) m.tickSecond();
  });
  await dialogUp(page);
  // longer than a whole Quick Draw wait; the settle lets short flashes clear
  const { before, after } = await held(page, read, 1200, 6000);
  check(`${id}: the round stands still behind the check`, before === after);
  // Any change counts, so a replay that ends where it began is still seen. The frame's own "Get ready" does not:
  // it is written before the round is resumed.
  await page.locator('.mg').evaluate((el) => {
    window.mgMoved = false;
    new MutationObserver((list) => {
      const own = (n) => (n.nodeType === 1 ? n : n.parentElement).closest('.mg-voice, .mg-ready');
      if (list.some((m) => !own(m.target))) window.mgMoved = true;
    }).observe(el, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await keepPlaying(page);
  await page.waitForTimeout(6000); // the get-ready beat, then a whole Quick Draw wait
  check(`${id}: the round carries on once it is closed`, await page.evaluate(() => window.mgMoved));
}

async function gemBreaker(page, id) {
  const read = () => page.locator('.gs-canvas').evaluate((el) => el.toDataURL());
  await page.getByRole('button', { name: 'Launch', exact: true }).first().click({ timeout: 10000 });
  await page.waitForTimeout(200); // keep it short: the paddle never moves here, so the ball is soon lost
  const flight = await read();
  await page.waitForTimeout(150);
  check(`${id}: the ball is in flight`, (await read()) !== flight);
  await due(page);
  await dialogUp(page);
  const lives = await page.locator('.gs-canvas').getAttribute('data-lives');
  check(`${id}: the ball is still in play when the check comes up`, lives === '3', `lives ${lives}`);
  const { before, after } = await held(page, read, 500, 2000);
  check(`${id}: the ball stands still behind the check`, before === after);
  await keepPlaying(page);
  await page.waitForTimeout(1500); // the short beat before the ball moves again
  check(`${id}: the ball moves again once it is closed`, (await read()) !== after);
}

async function bingo(page, id) {
  const read = () => page.locator('.gs-score').textContent();
  await page.getByRole('button', { name: 'Auto call' }).click({ timeout: 10000 });
  await page.waitForTimeout(1300);
  check(`${id}: the caller is running`, Number(await read()) > 0 && (await page.getByRole('button', { name: 'Stop auto' }).count()) === 1);
  await due(page);
  await dialogUp(page);
  const { before, after } = await held(page, read, 1500, 3000);
  check(`${id}: no ball is called behind the check`, before === after, `${before} -> ${after}`);
  await keepPlaying(page);
  await page.waitForTimeout(3000);
  check(`${id}: the caller stays stopped once it is closed`, (await read()) === after && (await page.getByRole('button', { name: 'Auto call' }).count()) === 1);
}

async function autoSpins(page, id) {
  const read = () => page.evaluate(async () => (await import('/js/store.js')).getSession().rounds);
  await page.locator('.pm-auto').click({ timeout: 10000 });
  const setup = page.locator('.pm-setup');
  for (const name of ['Infinite', 'No limit', 'Never']) await setup.getByRole('button', { name }).click();
  await setup.getByRole('checkbox').uncheck();
  await page.locator('.modal-actions').getByRole('button', { name: 'Start' }).click();
  await page.locator('.pm-status').waitFor({ state: 'visible', timeout: 5000 });
  await due(page);
  await dialogUp(page);
  const { before, after } = await held(page, read, 6000, 6000); // the spin already turning may finish
  check(`${id}: no auto spin starts behind the check`, before > 0 && before === after, `rounds ${before} -> ${after}`);
  await keepPlaying(page);
  await page.waitForTimeout(3000);
  check(`${id}: the run stays ended once it is closed`, (await read()) === after && !(await page.locator('.pm-status').isVisible()));
}

// A route change closes every dialog. That is not an answer: the check comes back on the next screen until a button is chosen.
async function backGesture(page, id) {
  await page.evaluate(() => { location.hash = '#/keno'; }); // something to go Back from
  await due(page);
  await dialogUp(page);
  await page.locator('.modal-backdrop').evaluate((el) => { el.dataset.first = '1'; }); // to tell the next dialog from this one
  await page.goBack();
  await page.locator('.modal-backdrop[data-first]').waitFor({ state: 'detached', timeout: 5000 });
  // no more play time is added here: only an unanswered check can come back this soon
  const again = await dialogUp(page).then(() => true, () => false);
  check(`${id}: the check comes back after a Back gesture`, again && new URL(page.url()).hash === '#/' + id, page.url());
  if (!again) return;
  await keepPlaying(page);
  await page.waitForTimeout(2500); // two more of the once-a-second looks
  check(`${id}: Keep playing answers it`, (await page.locator('.modal-backdrop').count()) === 0);
  await due(page);
  await dialogUp(page);
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Take 30 minutes' }).click({ timeout: 3000 });
  await page.locator('.modal.lock').waitFor({ timeout: 5000 });
  await page.waitForTimeout(2500);
  check(`${id}: taking a break answers it, with no check over the break screen`, (await page.locator('.modal-backdrop').count()) === 1);
}

const CASES = { ...Object.fromEntries(ARCADE.map((id) => [id, arcade])), gembreaker: gemBreaker, bingo, slots: autoSpins, dice: backGesture };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(CASES);
  try {
    await Promise.all(ids.map(async (id) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.addInitScript(() => localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 1000000, realityMinutes: 1 })));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      try {
        await page.goto(base + '#/' + id, { waitUntil: 'load' });
        await CASES[id](page, id);
      } catch (e) {
        check(`${id}: ran to the end`, false, e.message.split('\n')[0]);
      }
      check(`${id}: no page errors`, errors.length === 0, errors.join(' | '));
      await context.close();
    }));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exitCode = failed ? 1 : 0;
});
