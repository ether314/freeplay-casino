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
const FORCE = { roulette: 1, slots: 36, crash: 999999999, keno: 0, dice: 0, coinflip: 0 };
// the face-picking games need a varying draw, or their loop never ends (as the experiments found): the first five draws are 36 (a win),
// then the draws cycle through 0 to 15
const CYCLE = ['gemhd', 'vaultrush', 'vaultboost'];
const WIN_SOUNDS = ['win', 'big', 'coins', 'cashout', 'chime', 'bonus'];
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
  keno: async (page) => {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Quick pick')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('button[aria-label^="Add"]')?.click());
    await page.waitForTimeout(150);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Play')?.click());
  },
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, errors: [] };
  try {
    const cases = [...Object.entries(FORCE), ...CYCLE.map((r) => [r, 'cycle'])];
    for (const [route, value] of cases) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
      // the forcing applies to this route only: the init script checks the hash of the page it runs in
      await context.addInitScript(({ route, value }) => {
        if (location.hash !== '#/' + route) return;
        // the draws count from each spin (window.__draws, reset by the driver before it presses Spin), not from page load
        window.__draws = 0;
        crypto.getRandomValues = (buf) => {
          const draws = window.__draws;
          if (value === 'cycle') buf.fill(draws < 5 ? 36 : (draws - 5) % 16);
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
        A.onSfx((name) => window.__sounds.push(name));
        new MutationObserver(() => { if (document.querySelector('.fx-win')) window.__glow = true; })
          .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
      });
      // the vault routes can lose a spin on the forced draws (the draws also feed the bonus), so they get up to three spins
      const spins = route.startsWith('vault') ? 3 : 1;
      for (let k = 0; k < spins; k++) {
        await page.evaluate(() => { window.__draws = 0; });
        await DRIVE[route](page);
        await page.waitForTimeout(route === 'roulette' ? 9000 : 4000); // the roulette wheel takes longer to stop
        if (await page.evaluate(() => !!document.querySelector('.fx-win') || window.__glow)) break;
      }
      const seen = await page.evaluate(() => ({ glow: window.__glow || !!document.querySelector('.fx-win'), sounds: window.__sounds.slice() }));
      const winSound = seen.sounds.some((n) => WIN_SOUNDS.includes(n));
      report.routes[route] = { value, glow: seen.glow, winSound, sounds: [...new Set(seen.sounds)], ok: seen.glow && winSound };
      await context.close();
    }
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
