// The forced-win pass for the major games (item 94): each route's random draws are forced, in an init script, so one round wins,
// and the check reads the result. A win must show a win glow (fx-win) and play a win-type sound (not only the loss or the bet).
// Forced values, from the test-only experiments in docs/lanes/feel.md: roulette draws 1 (red), slots 36 (a five-lemon payline),
// crash 999999999 (the climb never reaches it before a cash-out), keno 0 (the draws all come up 0). The forcing replaces every
// crypto.getRandomValues draw on that route only; the game code is unchanged. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/forcewin.cjs   (about 30 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
// dice: a roll of 1 wins a roll-under bet; coinflip: a draw of 0 is heads, the default call (item 200)
// the newer table games (item 202): the house hand 0 is Rock, so Paper wins; a six each roll reaches 10; a die of 1 with a heads is all heads;
// a draw of 0 is a step up
const FORCE = { roulette: 1, slots: 36, crash: 999999999, keno: 0, dice: 0, coinflip: 0, mines: 0, wheel: 99, plinko: 0, scratch: 999, blackjack: 0, hilo: 'hilo', rps: 0, rpsboost: 0, sixagain: 'sixagain', sixagainboost: 'sixagain', rollflip: 0, rollflipboost: 0, edgewalk: 1, edgewalkboost: 1, walk: 1, walkboost: 1, newhigh: 'newhigh', newhighboost: 'newhigh', twobag: 0, twobagboost: 0, letitride: 0, letitrideboost: 0, lottery: 'queue', lockpick: 'math', memory: 'none', bingo: 'none' };
// the face-picking games need a varying draw, or their loop never ends (as the experiments found): the first five draws are 36 (a win),
// then the draws cycle through 0 to 15
const CYCLE = ['gemhd', 'vaultrush', 'vaultboost'];
// the seven sin machines (item 201): each is forced to a seal-only win, through the randInt queue as sealforce.cjs does, and
// its seal must ring the chime with the sin's own index (its place in SINS)
const SEAL_ROUTES = ['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust'];
const WIN_SOUNDS = ['win', 'big', 'coins', 'cashout', 'chime', 'bonus'];
const SEAL_WAIT_MS = 5000; // a sin's reels take about 4.5 seconds to stop
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// one forced round on a route: the driver presses that game's own controls, dispatched in the page
const DRIVE = {
  roulette: async (page) => {
    await page.evaluate(() => document.querySelector('[aria-label="Bet on Red"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Spin')?.click());
  },
  slots: async (page) => {
    await page.evaluate(() => document.querySelector('.btn-spin')?.click());
  },
  crash: async (page) => {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Bet')?.click());
    await page.waitForTimeout(800);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cash out')?.click());
  },
  gemhd: async (page) => { await page.evaluate(() => (document.querySelector('.btn-spin') || [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Spin'))?.click()); },
  vaultrush: async (page) => { await page.evaluate(() => (document.querySelector('.btn-spin') || [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Spin'))?.click()); },
  vaultboost: async (page) => { await page.evaluate(() => (document.querySelector('.btn-spin') || [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Spin'))?.click()); },
  dice: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Roll')?.click());
  },
  coinflip: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Flip')?.click());
  },
  // Mines: reveal cells in order until a gem shows, then cash out (a bomb ends the round, so the driver stops at the first gem)
  mines: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Start')?.click());
    await page.waitForTimeout(400);
    for (let c = 0; c < 12; c++) {
      if (await page.evaluate(() => !!document.querySelector('.mn-gem'))) break;
      await page.evaluate((i) => [...document.querySelectorAll('.mn-cell:not([disabled])')][i]?.click(), c);
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cash out')?.click());
  },
  wheel: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Spin')?.click());
  },
  plinko: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Drop')?.click());
  },
  scratch: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Buy card')?.click());
    await page.waitForTimeout(400);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Reveal all')?.click());
  },
  blackjack: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deal')?.click());
    await page.waitForTimeout(700);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Stand')?.click());
  },
  hilo: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deal')?.click());
    await page.waitForTimeout(500);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Higher'))?.click());
  },
  // a sin: unlock every achievement (so no achievement chime, which is the same chime, is mistaken for the seal), then spin a seal-only grid
  seal: async (page) => {
    await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const { ACHIEVEMENTS } = await import('/js/features/achievements.js');
      for (const a of ACHIEVEMENTS) S.unlockAchievement(a.id, 0);
      await new Promise((r) => setTimeout(r, 2000));
      window.__sounds = []; window.__soundArgs = [];
    });
    const stops = await page.evaluate(async () => {
      const M = await import('/js/games/slots-math.js');
      let seed = 7;
      const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
      for (let t = 0; t < 400000; t++) {
        const st = [0, 1, 2, 3, 4].map(() => Math.floor(rnd() * M.STRIP_LENGTH));
        const grid = M.gridAt(st);
        if (grid.flat().filter((x) => x === 'star').length < 3) continue;
        const res = M.evaluate(grid, 100);
        const wins = res.wins ?? res.lines ?? [];
        if (wins.length && wins.every((w) => w.type === 'scatter')) return st;
      }
      return null;
    });
    if (!stops) return;
    await page.evaluate((st) => { window.__stopQueue = st.slice(); document.querySelector('.btn-spin')?.click(); }, stops);
  },
  rps: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label="Paper"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Play')?.click());
  },
  sixagain: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Reaches'))?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Roll')?.click());
  },
  rollflip: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('All heads'))?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Roll')?.click());
  },
  edgewalk: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('#main button.ew-pick')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Walk')?.click());
  },
  walk: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label="Walk ends at +3"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Walk')?.click());
  },
  newhigh: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label="Fourth beats the high"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Roll')?.click());
  },
  twobag: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label="One red"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Draw')?.click());
  },
  letitride: async (page) => {
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deal')?.click());
    // the third card, then the fourth: ride each bet (a Ride button is enabled at each decision)
    for (let k = 0; k < 2; k++) {
      await page.waitForTimeout(1500);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Ride' && !b.disabled)?.click());
    }
  },
  // Lucky Numbers: the picks 1 to 6, then a draw of six values that gives three or more matches (arcadeburst.cjs), from the queue
  lottery: async (page) => {
    for (let n = 1; n <= 6; n++) await page.evaluate((n) => [...document.querySelectorAll('#main button')].find((b) => b.textContent.trim() === String(n))?.click(), n);
    const seq = await page.evaluate(async () => {
      const R = await import('/js/games/lottery-rules.js');
      let seed = 99;
      const lcg = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
      for (let t = 0; t < 300000; t++) {
        const q = [0, 1, 2, 3, 4, 5].map(() => Math.floor(lcg() * 1000000));
        let i = 0;
        const drawn = R.drawBalls(() => q[i++] / 1000000);
        if (R.matchCount([1, 2, 3, 4, 5, 6], drawn) >= 3) return q;
      }
      return null;
    });
    if (!seq) return;
    await page.evaluate((q) => { window.__stopQueue = q.slice(); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Draw')?.click(); }, seq);
  },
  // Lockpick: the code is three draws of Math.random (3, 1, 4), so a wrong guess first, then the right one (lockpickburst.cjs)
  lockpick: async (page) => {
    await page.evaluate(() => { window.__randQueue = [0.35, 0.15, 0.45]; [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Start')?.click(); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { document.querySelectorAll('.lp-digit').forEach((s) => { s.value = '0'; }); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Try this code')?.click(); });
    await page.waitForTimeout(900);
    await page.evaluate(() => { ['3', '1', '4'].forEach((v, i) => { document.querySelectorAll('.lp-digit')[i].value = v; }); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Try this code')?.click(); });
  },
  // Gem Pairs: the deck is random, so the pairs are found by their faces (memoryburst.cjs), with no forcing
  memory: async (page) => {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Start$/.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(600);
    for (let pair = 0; pair < 8; pair++) {
      const ok = await page.evaluate(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const hidden = [...document.querySelectorAll('#main button.gp-card')].filter((b) => !b.classList.contains('up') && !b.disabled);
        const src = (b) => b.querySelector('img')?.getAttribute('src') || '';
        for (let i = 0; i < hidden.length; i++) for (let j = i + 1; j < hidden.length; j++) {
          if (src(hidden[i]) && src(hidden[i]) === src(hidden[j])) { hidden[i].click(); await wait(120); hidden[j].click(); await wait(1000); return true; }
        }
        return false;
      });
      if (!ok) break;
    }
  },
  // Bingo: call balls until a line completes (bingoline.cjs; about 45 calls)
  bingo: async (page) => {
    for (let c = 0; c < 75; c++) {
      const done = await page.evaluate(() => !!document.querySelector('.dice-message.win') && /BINGO/.test(document.querySelector('.dice-message.win').textContent));
      if (done) break;
      await page.evaluate(() => [...document.querySelectorAll('#main button')].find((b) => b.textContent.trim() === 'Call')?.click());
      await page.waitForTimeout(20);
    }
  },
  keno: async (page) => {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Quick pick')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Play')?.click());
  },
};

for (const id of SEAL_ROUTES) DRIVE[id] = DRIVE.seal;
DRIVE.rpsboost = DRIVE.rps;
DRIVE.edgewalkboost = DRIVE.edgewalk;
DRIVE.sixagainboost = DRIVE.sixagain;
DRIVE.walkboost = DRIVE.walk;
DRIVE.newhighboost = DRIVE.newhigh;
DRIVE.twobagboost = DRIVE.twobag;
DRIVE.letitrideboost = DRIVE.letitride;
DRIVE.rollflipboost = DRIVE.rollflip;

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, errors: [] };
  try {
    // FORCEWIN_CASES='[["wheel",0]]' runs chosen routes with chosen forced values (for trying a value); the default is the pass
    const cases = process.env.FORCEWIN_CASES ? JSON.parse(process.env.FORCEWIN_CASES) : [...Object.entries(FORCE), ...CYCLE.map((r) => [r, 'cycle']), ...SEAL_ROUTES.map((r) => [r, 'seal'])];
    // the routes run in parallel, FORCEWIN_JOBS at a time (default 6): each has its own context, so they do not share state
    const runCase = async ([route, value]) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
      // the forcing applies to this route only: the init script checks the hash of the page it runs in
      await context.addInitScript(({ route, value }) => {
        if (location.hash !== '#/' + route) return;
        // the draws count from each spin (window.__draws, reset by the driver before it presses Spin), not from page load
        window.__draws = 0;
        window.__stopQueue = [];
        const real = crypto.getRandomValues.bind(crypto);
        window.__randQueue = [];
        const realMath = Math.random.bind(Math);
        Math.random = () => (window.__randQueue.length ? window.__randQueue.shift() : realMath());
        crypto.getRandomValues = (buf) => {
          if (value === 'none') return real(buf);
          if (value === 'queue' || value === 'seal') {
            // the queue gives each randInt draw in order: the sin machines' reel stops (sealforce.cjs), or the lottery's draws (arcadeburst.cjs)
            const q = window.__stopQueue;
            if (q.length && buf instanceof Uint32Array && buf.length === 1) { buf[0] = q.shift(); return buf; }
            return real(buf);
          }
          const draws = window.__draws;
          if (value === 'cycle') buf.fill(draws < 5 ? 36 : (draws - 5) % 16);
          else if (value === 'newhigh') buf.fill(draws === 3 ? 5 : 0); // three dice of 1 and a fourth of 6: the fourth beats the high
          else if (value === 'sixagain') buf.fill(draws < 2 ? 5 : 0); // a six, a six (the total 12), then a one: reaches 10 and stops rolling
          else if (value === 'hilo') buf.fill(draws === 0 ? 6 : draws === 2 ? 12 : 0); // the first card a 7, the next a King: higher wins, with a payout above a quiet win
          else buf.fill(value);
          window.__draws = draws + 1;
          return buf;
        };
      }, { route, value });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(route + ': ' + e.message));
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(1000);
      await page.evaluate(async () => {
        const A = await import('/js/audio.js');
        window.__sounds = [];
        window.__glow = false;
        window.__soundArgs = [];
        A.onSfx((name, arg) => { window.__sounds.push(name); window.__soundArgs.push(arg); });
        window.__maxChips = 0;
        new MutationObserver(() => { const n = document.querySelectorAll('.fx-chip').length; if (n > window.__maxChips) window.__maxChips = n; }).observe(document.body, { childList: true, subtree: true });
        new MutationObserver(() => { if (document.querySelector('.fx-win')) window.__glow = true; })
          .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
      });
      // the vault routes can lose a spin on the forced draws (the draws also feed the bonus), so they get up to three spins
      const spins = route.startsWith('vault') ? 3 : 1;
      for (let k = 0; k < spins; k++) {
        await page.evaluate(() => { window.__draws = 0; });
        await DRIVE[route](page);
        // the roulette and Wheel Spin wheels take longer to stop; a sin's reels about 4.5 seconds
        await page.waitForTimeout(route === 'roulette' || route === 'wheel' ? 9000 : SEAL_ROUTES.includes(route) ? SEAL_WAIT_MS : 4000);
        if (await page.evaluate(() => !!document.querySelector('.fx-win') || window.__glow)) break;
      }
      const seen = await page.evaluate(() => ({ glow: window.__glow || !!document.querySelector('.fx-win'), burst: window.__maxChips, sounds: window.__sounds.slice(), args: window.__soundArgs.slice() }));
      const winSound = seen.sounds.some((n) => WIN_SOUNDS.includes(n));
      // a sin's win must ring the chime with its own index (its place in SEAL_ROUTES, which is the order of SINS)
      const sealOk = !SEAL_ROUTES.includes(route) || seen.sounds.some((n, i) => n === 'chime' && seen.args[i] === SEAL_ROUTES.indexOf(route));
      // a win shows a glow, or the coin burst (Gem Pairs celebrates a cleared board with the burst only)
      const mark = seen.glow || seen.burst >= 8;
      report.routes[`${route}:${value}`] = { value, glow: seen.glow, burst: seen.burst, winSound, sealOk, sounds: [...new Set(seen.sounds)], ok: mark && winSound && sealOk };
      await context.close();
    };
    const queue = [...cases];
    const JOBS = Math.max(1, Number(process.env.FORCEWIN_JOBS) || 6);
    await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await runCase(queue.shift()); }));
    report.ok = Object.values(report.routes).every((r) => r.ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
