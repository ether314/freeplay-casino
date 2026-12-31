// Checks that the level-up flourish stays with the screen the level was reached on (js/sound-modes.js): leaving a round that
// then pays and levels the player up makes no `levelup` sound on the next screen, and neither does leaving while the flourish
// is still waiting to play. The controls: it plays for a player who stays (Gumdrop Falls too, whose loops the sound modes
// leave alone), and a level reached on the next screen afterwards plays there.
// Usage: node tools/playtest/levelup-leave.cjs   (from anywhere; needs Playwright with Chromium)
const { chromium } = require('playwright');
const { serve, newPage } = require('./_leave-common.cjs');

const SAVE = { balance: 100000, xp: 24 }; // one XP short of level 2, so the next finished round levels up

const level = (page) => page.evaluate(async () => {
  const s = await import('/js/store.js');
  return s.levelFor(s.getState().xp);
});
const flourishes = (page) => page.evaluate(() => window.__sfxLog.filter((e) => e.name === 'levelup').length);
// longer than the flourish's 2.6 s wait plus a round's deal
const listen = async (page) => {
  await page.waitForTimeout(4500);
  return flourishes(page);
};

async function open(browser, base, report, route) {
  const page = await newPage(browser, report);
  await page.context().addInitScript((save) => localStorage.setItem('freeplay.v1', JSON.stringify(save)), SAVE);
  await page.goto(base + '#/' + route, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  return page;
}

// a round finished on the screen the player is on
const finishRound = (page) => page.evaluate(async () => {
  const s = await import('/js/store.js');
  s.placeBet(100);
  s.finishRound();
});
const leave = (page) => page.evaluate(() => { location.hash = '#/'; });
// a real deal on Pick a Suit; with `go` the player is gone before the cards are shown, so leaving pays the round
const deal = (page, go) => page.evaluate((go) => {
  document.querySelector('main button.pr-rank').click();
  document.querySelector('main .bj-panel .btn-primary').click();
  if (go) location.hash = '#/';
}, go);

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  const failed = [];
  const check = (name, ok, got) => {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` (${got})`}`);
    if (!ok) failed.push(name);
  };
  const run = async (name, route, fn) => {
    let page;
    try {
      page = await open(browser, base, report, route);
      await fn(page);
    } catch (e) {
      check(name, false, String(e.message || e).split('\n')[0]);
    } finally {
      await page?.context().close();
    }
  };
  try {
    for (const route of ['dice', 'gumdropfalls']) {
      await run(`${route}: stay`, route, async (page) => {
        await finishRound(page);
        const n = await listen(page);
        check(`${route}: a new level plays one flourish for a player who stays`, (await level(page)) > 1 && n === 1, `level ${await level(page)}, ${n} flourishes`);
      });
    }
    await run('dice: leave while waiting', 'dice', async (page) => {
      await finishRound(page);
      await page.waitForTimeout(300);
      await leave(page);
      const n = await listen(page);
      check('dice: a flourish still waiting is dropped when the screen is left', (await level(page)) > 1 && n === 0, `level ${await level(page)}, ${n} flourishes`);
    });
    for (const route of ['picksuit', 'picksuitboost']) {
      await run(`${route}: stay`, route, async (page) => {
        await deal(page, false);
        const n = await listen(page);
        check(`${route}: the dealt round levels up with one flourish for a player who stays`, (await level(page)) > 1 && n === 1, `level ${await level(page)}, ${n} flourishes`);
      });
      await run(`${route}: leave mid-deal`, route, async (page) => {
        const before = await level(page);
        await deal(page, true);
        const n = await listen(page);
        const after = await level(page);
        check(`${route}: a level reached by leaving mid-deal makes no flourish`, before === 1 && after > before && n === 0, `level ${before} to ${after}, ${n} flourishes`);
        await page.evaluate(async () => (await import('/js/store.js')).unlockAchievement('levelup-leave', 200));
        const later = await listen(page);
        check(`${route}: a level reached on the next screen plays there`, (await level(page)) > after && later === 1, `level ${await level(page)}, ${later} flourishes`);
      });
    }
    // the big-win banner's count-up ticks (js/sound-modes.js) are a stinger too: a screen left within their 450 ms wait drops them
    const countups = (page) => page.evaluate(() => window.__sfxLog.filter((e) => e.name === 'countup').length);
    await run('dice: big-win count-up stay', 'dice', async (page) => {
      await page.evaluate(async () => (await import('/js/audio.js')).sfx('big'));
      await page.waitForTimeout(900);
      const n = await countups(page);
      check('dice: a big-win count-up plays for a player who stays', n === 1, `${n} count-ups`);
    });
    await run('dice: big-win count-up leave', 'dice', async (page) => {
      await page.evaluate(async () => {
        (await import('/js/audio.js')).sfx('big');
        location.hash = '#/';
      });
      await page.waitForTimeout(900);
      const n = await countups(page);
      check('dice: a big-win count-up still waiting is dropped when the screen is left', n === 0, `${n} count-ups`);
    });
    check('no page errors', report.errors.length === 0, report.errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
    server.close();
  }
  if (failed.length) { console.error(`FAILED: ${failed.length} check(s)`); process.exit(1); }
  console.log('levelup-leave: ok');
})();
