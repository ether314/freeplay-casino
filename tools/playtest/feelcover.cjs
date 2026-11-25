// Checks the feel goal route by route: does each game make a sound when a round starts and a sound when it resolves, and does
// its result glow (fx-win or fx-lose) appear? Plays six rounds per route, the way the smoke test does, with the sound log
// (window.__sfxLog) and a glow log turned on. Results are random, so a route with no win in six rounds shows only its loss
// cues; a gap is a route with no round sound, no result sound, or no glow at all.
// Serves the repo on a free port for the run only.
// Usage: GAMES=slotsboost,dice node tools/playtest/feelcover.cjs     GAMES=all for every lobby route
//   SMOKE_JOBS=6     routes played at once (default 6)
//   PROGRESS=<file>  appends one JSON line per finished route, which survives a kill
//   SAVE=<file>      writes the routes that pass now, as a baseline
//   COMPARE=<file>   exits 1 and names any route in that baseline that passed and no longer does
// A run of about 20 routes takes about four minutes; split longer lists into batches, or give PROGRESS and run in the background.
// Time-based games (coinpusher, marbles, gemswap, lockpick) can differ between runs, because their sounds depend on a physics or
// race timer inside the six rounds. Rerun a flagged one before treating it as a gap.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const ACTIONS = ['Spin', 'Roll', 'Race', 'Flip', 'Deal', 'Drop', 'Buy card', 'Play', 'Start', 'Bet', 'Quick pick', 'Reveal all', 'Draw',
  'Try this code', 'Start race', 'Call', 'Drop a coin', 'Hit', 'Stand', 'Walk'];
// controls the extra presses leave alone: navigation, settings, help and the way out
const DENY = /back|home|menu|sound|turbo|auto|limit|break|reset|help|close|cancel|exit|rules|how|info|quit|buy/i;
// routes that pass with a stated reason: no win or loss by design, or an animation drawn on a canvas, which the class count
// cannot see (lane notes items 91, 92 and 95)
const EXEMPT = {
  coinpusher: 'canvas animation: the plate flashes and a coin lands on the tray with each push (js/games/coinpusher.js); the three-coin pulse is not driven',
  pachinko: 'a free drop: every landing plays one coin and a particle burst (canvas), and no bin is a win or a loss',
};
const PLAIN = new Set(['click', 'chip', 'tick']); // the button and hover sounds, which do not count as a round sound
const RESULT = new Set(['win', 'lose', 'bust', 'chime', 'coins', 'cashout', 'big', 'bonus', 'scratch', 'coin', 'wheel', 'respin']);
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const GAMES = (process.env.GAMES || '').split(',').filter(Boolean);
if (!GAMES.length) {
  console.error('Set GAMES to a comma-separated list of route ids, for example GAMES=dice,slots, or GAMES=all');
  process.exit(2);
}
const PROGRESS = process.env.PROGRESS;
const JOBS = Math.max(1, Number(process.env.SMOKE_JOBS) || 6);

async function lobbyIds(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  await page.close();
  return ids;
}

async function playOne(browser, base, id) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  // logs start before the page's own scripts, so the first round is counted too
  await page.addInitScript(() => {
    window.__sfxLog = [];
    window.__glowLog = [];
    new MutationObserver((records) => {
      for (const r of records) {
        const c = r.target.classList;
        if (c && c.contains('fx-win')) window.__glowLog.push('fx-win');
        if (c && c.contains('fx-lose')) window.__glowLog.push('fx-lose');
        // mini-games animate with score pops and penalty shakes instead of a result glow
        if (c && c.contains('mg-pop')) window.__glowLog.push('mg-pop');
        if (c && c.contains('mg-hurt')) window.__glowLog.push('mg-hurt');
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.goto(base + '#/' + id, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  let actions = 0; // round buttons really pressed; a route with none was not driven, so silence there proves nothing
  for (let round = 0; round < 6; round++) {
    await page.locator('.chip.c500').first().evaluate((el) => el.click()).catch(() => {});
    // some games bet with amount buttons (₿5, $1) instead of chips; press one, so the round can be dealt or drawn
    const amount = page.locator('#main button:not([disabled])', { hasText: /^\s*[₿$]\d+\s*$/ }).first();
    if (await amount.isVisible({ timeout: 200 }).catch(() => false)) await amount.evaluate((el) => el.click()).catch(() => {});
    if (id === 'keno') await page.locator('button', { hasText: 'Quick pick' }).first().evaluate((el) => el.click()).catch(() => {});
    // Four Faces needs four faces picked before the roll (item 194: it had one, so the roll never ran); the four faces are the same each round
    if (id === 'fourfacesboost' || id === 'fourfaces') {
      // clicks are dispatched in the page (items 195 and 197): a Playwright click can time out under load and leave the round unstarted
      for (const face of ['⚀', '⚁', '⚂', '⚃']) await page.locator('#main button', { hasText: face }).first().evaluate((el) => el.click()).catch(() => {});
    }
    for (const label of ACTIONS) {
      const btn = page.locator('button', { hasText: new RegExp('^\\s*' + label + '\\s*$', 'i') }).filter({ hasNot: page.locator('[disabled]') }).first();
      const enabled = await btn.isEnabled({ timeout: 300 }).catch(() => false);
      const visible = await btn.isVisible({ timeout: 300 }).catch(() => false);
      if (enabled && visible) {
        if (await btn.click({ timeout: 1500 }).then(() => true, () => false)) actions++;
        break;
      }
    }
    if (id === 'mines') for (let c = 0; c < 4; c++) await page.locator('.mn-cell:not([disabled])').nth(c).evaluate((el) => el.click()).catch(() => {});
    // arcade games with their own steps: stack drops on Space or a tap on its board; memory turns over two tiles a round;
    // lottery's six picks draw by themselves after a moment
    if (id === 'stack') {
      await page.keyboard.press('Space').catch(() => {});
      await page.locator('.mg-board').first().evaluate((el) => el.click()).catch(() => {});
    }
    // coin pusher pays only when the plate pushes three coins at once, so drop several a round
    // Bingo: call balls until a line completes (about 45 calls, item 196); each call is a dispatched click, so the round is quick
    if (id === 'bingo') {
      for (let c = 0; c < 75; c++) {
        const done = await page.evaluate(() => !!document.querySelector('.dice-message.win') && /BINGO/.test(document.querySelector('.dice-message.win').textContent));
        if (done) break;
        await page.evaluate(() => [...document.querySelectorAll('#main button')].find((b) => b.textContent.trim() === 'Call')?.click());
        await page.waitForTimeout(20);
      }
    }
    // Edge Walk needs an edge picked before its Walk button is enabled (item 194: the driver had no step for it)
    if (id === 'edgewalk' || id === 'edgewalkboost') {
      await page.locator('#main button.ew-pick').first().evaluate((el) => el.click()).catch(() => {});
      await page.waitForTimeout(150);
    }
    if (id === 'coinpusher') for (let c = 0; c < 8; c++) await page.locator('#main button', { hasText: 'Drop a coin' }).first().evaluate((el) => el.click()).catch(() => {});
    if (id === 'memory') {
      // flip a pair: the face of each card is the img in its front; take two face-down cards that show the same picture,
      // by their absolute index among all the cards (the face-down list shrinks as cards turn over)
      const cards = await page.$$eval('#main button.gp-card', (els) => els.map((b) => ({ src: b.querySelector('img')?.getAttribute('src') || '', down: !b.classList.contains('up') && !b.disabled })));
      let pair = null;
      for (let i = 0; i < cards.length && !pair; i++) for (let j = i + 1; j < cards.length && !pair; j++) if (cards[i].down && cards[j].down && cards[i].src && cards[i].src === cards[j].src) pair = [i, j];
      for (const k of pair || [cards.findIndex((c) => c.down), cards.findIndex((c, i) => c.down && i > 0)]) {
        if (k < 0) continue;
        await page.locator('#main button.gp-card').nth(k).evaluate((el) => el.click()).catch(() => {});
        await page.waitForTimeout(150);
      }
    }
    if (id === 'lottery' && round === 0) {
      for (let n = 1; n <= 6; n++) await page.locator('#main button', { hasText: new RegExp('^' + n + '$') }).first().evaluate((el) => el.click()).catch(() => {});
      await page.waitForTimeout(2500);
    }
    // multi-step games need a pick before the round can resolve, so press up to two other enabled controls in the game view
    const others = page.locator('#main button:not([disabled])').filter({ hasNotText: DENY });
    for (let i = 0; i < 2; i++) {
      const n = await others.count().catch(() => 0);
      if (!n) break;
      const b = others.nth((round * 5 + i * 3 + id.length) % n); // a fixed choice, so two runs of a route match
      if (await b.isVisible({ timeout: 200 }).catch(() => false)) await b.click({ timeout: 800 }).then(() => { actions++; }, () => {});
    }
    // gemswap: press Hint and swap the two cells it shows, a valid match; marbles: back a marble before the race starts
    if (id === 'gemswap') {
      await page.locator('#main button', { hasText: /^\s*Hint\s*$/ }).first().evaluate((el) => el.click()).catch(() => {});
      await page.waitForTimeout(150);
      const hinted = await page.$$eval('#main button.gw-cell', (els) => els.map((b, k) => (b.classList.contains('hint') ? k : -1)).filter((k) => k >= 0));
      for (const k of hinted.slice(0, 2)) {
        await page.locator('#main button.gw-cell').nth(k).evaluate((el) => el.click()).catch(() => {});
        await page.waitForTimeout(250);
      }
    }
    if (id === 'marbles') await page.locator('#main button.mb-pick').nth(round % 5).evaluate((el) => el.click()).catch(() => {});
    await page.waitForTimeout(id === 'slots' || id === 'slotsboost' || id === 'vaultboost' || id === 'vaultrush' || id === 'blackjack' ? 2500 : id === 'marbles' ? 6000 : 1500);
  }
  const logs = await page.evaluate(() => ({ sounds: window.__sfxLog.map((c) => c.name), glows: window.__glowLog }));
  await page.close();
  const names = [...new Set(logs.sounds)];
  const roundSound = names.some((n) => !PLAIN.has(n));
  const resultSound = names.some((n) => RESULT.has(n));
  const count = (k) => logs.glows.filter((g) => g === k).length;
  const glow = { win: count('fx-win'), lose: count('fx-lose'), pop: count('mg-pop'), hurt: count('mg-hurt') };
  const gaps = [];
  if (!roundSound) gaps.push('no round sound');
  if (!resultSound) gaps.push('no result sound');
  if (glow.win + glow.lose + glow.pop + glow.hurt === 0) gaps.push('no animation');
  if (actions === 0) return { driven: false, sounds: names, glow, gaps: [], errors: errors.length ? errors.slice(0, 3) : 'none' };
  if (EXEMPT[id]) return { driven: true, actions, sounds: names, glow, gaps: [], designed: EXEMPT[id], errors: errors.length ? errors.slice(0, 3) : 'none' };
  return { driven: true, actions, sounds: names, glow, gaps, errors: errors.length ? errors.slice(0, 3) : 'none' };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = {};
  try {
    const ids = GAMES.length === 1 && GAMES[0] === 'all' ? await lobbyIds(browser, base) : GAMES;
    const queue = [...ids];
    const results = {};
    const worker = async () => {
      while (queue.length) {
        const id = queue.shift();
        try {
          results[id] = await playOne(browser, base, id);
        } catch (e) {
          results[id] = { driven: true, sounds: [], glow: { win: 0, lose: 0 }, gaps: ['fatal: ' + e.message], errors: ['fatal'] };
        }
        if (PROGRESS) fs.appendFileSync(PROGRESS, JSON.stringify({ id, ...results[id] }) + '\n');
      }
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    for (const id of ids) report[id] = results[id];
  } finally {
    await browser.close();
    server.close();
    const gapRoutes = Object.entries(report).filter(([, r]) => r.driven && r.gaps.length).map(([id, r]) => `${id} (${r.gaps.join(', ')})`);
    const undriven = Object.entries(report).filter(([, r]) => r.driven === false).map(([id]) => id);
    const passing = Object.entries(report).filter(([, r]) => r.driven && !r.gaps.length).map(([id]) => id);
    if (process.env.SAVE) fs.writeFileSync(process.env.SAVE, JSON.stringify({ passing }, null, 1) + '\n');
    let regressed = [];
    if (process.env.COMPARE) {
      const base = JSON.parse(fs.readFileSync(process.env.COMPARE, 'utf8')).passing;
      regressed = base.filter((id) => report[id] && !passing.includes(id));
    }
    console.log(JSON.stringify({ routes: report, gaps: gapRoutes, undriven, regressed }, null, 1));
    if (gapRoutes.length || regressed.length) process.exitCode = 1;
  }
});
