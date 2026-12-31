// Checks that a game event plays its own effect, not the button click: a lost round plays one 'lose', a dice throw one 'dice', coins that
// land 'coin' (one by one), the Press Your Win toss 'flip', and each reveal of the card, tile, ball, roll and pull games its own effect. With reduced motion the throw, the coins and the
// toss are silent, so the result's effect plays alone. First it reads every file in js/games
// (tightrope.js, another session's, is left out), then it plays sample routes and reads window.__sfxLog.
// Usage: node tools/playtest/game-event-sounds.cjs      (about a minute; run from anywhere, needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const GAMES = path.join(ROOT, 'js', 'games');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

const DICE_GAMES = 'coupondice dicedifference dicehands diceorder evenoddsplit gapdice ladderrungs lowdrop luckypairs mirrordice oddone pairingdice ropeslides rundice secondhigh spreaddice sumedge'.split(' ');

const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); };

for (const file of fs.readdirSync(GAMES).filter((f) => f.endsWith('.js') && f !== 'tightrope.js')) {
  const src = fs.readFileSync(path.join(GAMES, file), 'utf8');
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    if (line.includes("'dice-message lose'")) check(!lines.slice(Math.max(0, i - 2), i + 1).join('\n').includes("sfx('click')"), `${file}:${i + 1} a lost round clicks`);
  });
}

// the dice and coin games never click for a die or coin they show (card, ball and tile draws are not covered here)
for (const game of [...DICE_GAMES, 'headsrow']) {
  const src = fs.readFileSync(path.join(GAMES, game + '.js'), 'utf8');
  check(!/show\(i, dice\[i\]\);\s*sfx\('click'\)/.test(src), `${game} clicks for each die or coin it shows`);
  check(src.includes(game === 'headsrow' ? "sfx('coin')" : "sfx('dice')"), `${game} has no effect of its own for the throw`);
}

// the single-die Dice game plays one dice-cup effect for its throw, not a tick for each frame of the count; gated for reduced motion and turbo
{
  const src = fs.readFileSync(path.join(GAMES, 'dice.js'), 'utf8');
  check(!src.includes("sfx('tick')"), 'dice.js plays a tick for each frame of the roll');
  check(src.includes("if (!reducedMotion() && !store.turboOn()) sfx('dice');"), 'dice.js has no dice effect for the throw, gated for reduced motion and turbo');
}

// Dice Race (and its boost, the same mount) plays one dice effect for the race, not a tick for each die roll step; gated for reduced motion and turbo
{
  const src = fs.readFileSync(path.join(GAMES, 'dicerace.js'), 'utf8');
  check(!src.includes("sfx('tick')"), 'dicerace.js plays a tick for each die roll step');
  check(src.includes("if (!reducedMotion() && !store.turboOn()) sfx('dice');"), 'dicerace.js has no dice effect for the race, gated for reduced motion and turbo');
}

// the card, tile, ball, roll and pull games give each reveal its own effect, not the button click
const REVEAL_SOUNDS = { cardpair: 'card', tilematch: 'tick', urndraw: 'chip', rollingdie: 'stop', tugofwar: 'tick' };
for (const [game, name] of Object.entries(REVEAL_SOUNDS)) {
  const src = fs.readFileSync(path.join(GAMES, game + '.js'), 'utf8');
  check(new RegExp(`if \\(!reducedMotion\\(\\) && !store\\.turboOn\\(\\)\\) sfx\\('${name}'\\);\\s*\\}\\s*await sleep`).test(src), `${game} has no '${name}' effect for each reveal, gated for reduced motion and turbo`);
  check(!/sfx\('click'\);\s*\}\s*await sleep/.test(src), `${game} clicks for each reveal`);
}

// the four coin reveals play one 'flip' at the start of each reveal (one for the round with reduced motion), gated for turbo, and never a tick per frame
const COIN_GAMES = ['coinpattern', 'firsttail', 'longestrun', 'pickcoin'];
for (const game of COIN_GAMES) {
  const src = fs.readFileSync(path.join(GAMES, game + '.js'), 'utf8');
  check(!src.includes("sfx('tick')"), `${game} ticks for each frame of a coin reveal`);
  check((src.match(/sfx\('flip'\)/g) || []).length === 1, `${game} does not have exactly one 'flip' effect for a reveal`);
  const flipLine = /if \(!store\.turboOn\(\) && \(!reducedMotion\(\) \|\| i === 0\)\) sfx\('flip'\);|if \(!store\.turboOn\(\)\) sfx\('flip'\);/;
  check(flipLine.test(src), `${game} has no 'flip' effect at the start of each coin reveal, gated for turbo, one for the round with reduced motion`);
}

// the roll and flip games that kept a tick for each step play their own effect instead: one 'dice' for each throw (gated for reduced motion and turbo),
// the coin and card reveals keep their 'flip', and no game plays a tick for each step of its roll
const ROLL_GAMES = ['rollflip', 'repeatroll', 'sixagain', 'sumtoten', 'twobag', 'letitride'];
for (const game of ROLL_GAMES) {
  const src = fs.readFileSync(path.join(GAMES, game + '.js'), 'utf8');
  check(!src.includes("sfx('tick')"), `${game} ticks for each step of a roll or flip`);
}
for (const game of ['rollflip', 'repeatroll', 'sixagain', 'sumtoten', 'twobag']) {
  const src = fs.readFileSync(path.join(GAMES, game + '.js'), 'utf8');
  check(src.includes("if (!reducedMotion() && !store.turboOn()) sfx('dice');"), `${game} has no dice effect for each throw, gated for reduced motion and turbo`);
}

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const count = (log, name) => log.filter((n) => n === name).length;

// one round: Deal, make the call a game asks for (the last one offered), wait for the end; returns what was logged
async function round(page, choice) {
  await page.evaluate(() => { window.__sfxLog = []; });
  await page.locator('#main .btn-primary.big').click();
  for (let i = 0; i < 300; i++) {
    const state = await page.evaluate((sel) => {
      const open = sel ? [...document.querySelectorAll(sel)].filter((b) => !b.disabled) : [];
      if (open.length) { open[open.length - 1].click(); return 'chose'; }
      return document.querySelector('#main .btn-primary.big').disabled ? 'busy' : 'over';
    }, choice);
    if (state === 'over') break;
    await page.waitForTimeout(50);
  }
  return page.evaluate(() => ({
    log: window.__sfxLog.map((c) => c.name),
    lost: !!document.querySelector('#main .dice-message.lose'),
    path: document.querySelector('#main [data-path]')?.dataset.path || '',
  }));
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try {
    const { chromium } = require('playwright');
    browser = await chromium.launch();
    const open = async (route, reducedMotion) => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion });
      const page = await context.newPage();
      page.on('pageerror', (e) => failures.push(`${route}: ${e.message}`));
      await page.addInitScript(() => { window.__sfxLog = []; });
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('#main .btn-primary.big');
      await page.waitForTimeout(400);
      return { page, context };
    };

    // a lost round
    for (const [route, choice] of [['balloonpump', '.blp-target'], ['nextcard', '.nxc-call'], ['diceorder'], ['rundice'], ['headsrow'], ['presswin', '.prw-choice']]) {
      const { page, context } = await open(route, 'reduce');
      let r;
      for (let i = 0; i < 18; i++) {
        r = await round(page, choice);
        if (r.lost) break;
      }
      check(r.lost, `${route}: no lost round in 18 deals`);
      check(!r.lost || count(r.log, 'lose') === 1, `${route}: a lost round logged ${r.log.join(',')}`);
      await context.close();
    }

    // a Nim Heaps lost position plays 'lose' at the reveal and not again with the result
    {
      const { page, context } = await open('nimheaps', 'reduce');
      let r, move;
      for (let i = 0; i < 60; i++) {
        r = await round(page);
        move = await page.evaluate(() => document.querySelector('#main [data-move]')?.dataset.move);
        if (move === 'lost') break;
      }
      check(move === 'lost', 'nimheaps: no lost position in 60 deals');
      check(move !== 'lost' || count(r.log, 'lose') === 1, `nimheaps: a lost position logged ${r.log.join(',')}`);
      await context.close();
    }

    // one dice effect for each throw, however many dice it has; none with reduced motion
    for (const route of ['diceorder', 'rundice', 'ropeslides']) {
      for (const motion of ['no-preference', 'reduce']) {
        const { page, context } = await open(route, motion);
        const { log } = await round(page);
        check(count(log, 'dice') === (motion === 'reduce' ? 0 : 1), `${route} (${motion}): a throw logged ${log.join(',')}`);
        await context.close();
      }
    }

    // the single-die Dice game: one dice effect for the throw and no tick per frame of the count; none with reduced motion
    for (const motion of ['no-preference', 'reduce']) {
      const { page, context } = await open('dice', motion);
      const { log } = await round(page);
      check(count(log, 'dice') === (motion === 'reduce' ? 0 : 1) && count(log, 'tick') === 0, `dice (${motion}): a throw logged ${log.join(',')}`);
      await context.close();
    }

    // Dice Race and its boost: one dice effect for the whole race and no tick per die roll step; none with reduced motion
    for (const route of ['dicerace', 'diceraceboost']) {
      for (const motion of ['no-preference', 'reduce']) {
        const { page, context } = await open(route, motion);
        await page.locator('#main .dr-pick').first().click();
        await page.evaluate(() => { window.__sfxLog = []; });
        await page.locator('#main .btn-primary.big').click();
        await page.waitForTimeout(300);
        await page.waitForFunction(() => !document.querySelector('#main .btn-primary.big').disabled, null, { timeout: 120000 });
        const log = await page.evaluate(() => window.__sfxLog.map((c) => c.name));
        check(count(log, 'dice') === (motion === 'reduce' ? 0 : 1) && count(log, 'tick') === 0, `${route} (${motion}): a race logged ${log.join(',')}`);
        await context.close();
      }
    }

    // coins: one sound for each that lands; none with reduced motion, where they arrive at once
    for (const [route, coins] of [['headsrow', () => 8], ['cointowers', () => 6], ['latticewalk', (r) => r.path.split(',').length - 1]]) {
      for (const motion of ['no-preference', 'reduce']) {
        const { page, context } = await open(route, motion);
        const r = await round(page);
        const want = motion === 'reduce' ? 0 : coins(r);
        check(count(r.log, 'coin') === want, `${route} (${motion}): wanted ${want} coin sounds, logged ${r.log.join(',')}`);
        await context.close();
      }
    }

    // each reveal of these games plays its own effect (a round logs at least one); none with reduced motion, where the reveals come at once
    for (const [route, name] of Object.entries(REVEAL_SOUNDS)) {
      for (const motion of ['no-preference', 'reduce']) {
        const { page, context } = await open(route, motion);
        const { log } = await round(page);
        const n = count(log, name);
        check(motion === 'reduce' ? n === 0 : n >= 1, `${route} (${motion}): a round logged ${log.join(',')}, wanted ${motion === 'reduce' ? 'no' : 'a'} '${name}' for a reveal`);
        await context.close();
      }
    }

    // coin reveals: one 'flip' for each coin (firsttail: each coin it shows, counted on the page), one for the round with reduced motion, and no tick
    const COIN_ROUTES = [['coinpattern', '.cp-pick', 3], ['firsttail', '.ft-pick', null], ['longestrun', null, 4], ['pickcoin', '.pc-coin', 1]];
    for (const [route, pick, want] of COIN_ROUTES) {
      for (const motion of ['no-preference', 'reduce']) {
        const { page, context } = await open(route, motion);
        if (pick) await page.locator(`#main ${pick}`).first().click();
        const { log } = await round(page);
        const n = count(log, 'flip');
        const shown = route === 'firsttail'
          ? await page.evaluate(() => [...document.querySelectorAll('#main .ft-coin')].filter((c) => c.textContent.trim() !== '–').length)
          : want;
        check(shown >= 1, `${route} (${motion}): no coin shown after the round`);
        const wanted = motion === 'reduce' ? 1 : shown;
        check(n === wanted, `${route} (${motion}): a coin round logged ${log.join(',')}, wanted ${wanted} 'flip'`);
        check(count(log, 'tick') === 0, `${route} (${motion}): a coin round logged a tick`);
        await context.close();
      }
    }

    for (const motion of ['no-preference', 'reduce']) {
      const { page, context } = await open('presswin', motion);
      const { log } = await round(page, '.prw-choice');
      check(count(log, 'flip') === (motion === 'reduce' ? 0 : 1), `presswin (${motion}): the toss logged ${log.join(',')}`);
      await context.close();
    }
  } catch (e) {
    failures.push('fatal: ' + e.message);
  } finally {
    if (browser) await browser.close();
    server.close();
    console.log(failures.length ? 'FAIL (' + failures.length + ')\n' + failures.slice(0, 40).join('\n') : 'passed: lose, dice, coin and flip effects play for their events');
    process.exitCode = failures.length ? 1 : 0;
  }
});
