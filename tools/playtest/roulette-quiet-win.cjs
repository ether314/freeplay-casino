// Roulette's quiet result: a spin whose return is above zero but no more than the total bet plays the quiet click, not the win
// sound, and its line words the return with quietLine, as the Wheel and Keno do. Roulette Boost shares this mount, so both routes run.
// The draw is forced to 1 (red), so a red chip returns 2x its stake (the Boost's red pays a little more; the margins below hold for both).
// Cases, each on a fresh page with the chips placed by click (a chip is 5.00):
//   win:   red 5.00                    returns 10.00 on 5.00    -> 'win', "You win"
//   quiet: red 5.00 + 10.00 on 5        returns 10.00 on 15.00   -> 'click', "Returned"
//   loss:  red 5.00 + 15.00 on 5        returns 10.00 on 20.00   -> 'click', "Returned" (a net loss with a return above zero)
//   lose:  15.00 on 5 only              returns 0                -> 'lose', "No win this time"
//   push:  a return equal to the stake is quiet too, so it plays the click and reads "Returned X of your X bet". The chip is 1.00 here,
//          because Boost's red pays 2.1x, not 2x: a base red of 10.00 plus 10.00 on 5 returns 20.00 on 20.00, but the Boost needs
//          a red of 10.00 plus 11.00 on 5 (returns 21.00 on 21.00). Each route gets its own bets (boostBets).
// Usage: node tools/playtest/roulette-quiet-win.cjs   (about 1 minute; run from anywhere, it serves the repo itself)
const { run } = require('./sound-serve.cjs');

const ROUTES = ['#/roulette', '#/rouletteboost'];
const times = (k, key) => Array(k).fill(key);
const CASES = [
  { name: 'win', bets: ['red'], want: 'win', msg: /You win/ },
  { name: 'quiet', bets: ['red', 'n:5', 'n:5'], want: 'click', msg: /Returned/ },
  { name: 'net loss', bets: ['red', 'n:5', 'n:5', 'n:5'], want: 'click', msg: /Returned/ },
  { name: 'push', chip: 100, bets: [...times(10, 'red'), ...times(10, 'n:5')], boostBets: [...times(10, 'red'), ...times(11, 'n:5')],
    want: 'click', msg: /Returned (.+?) of your \1 bet/ },
  { name: 'lose', bets: ['n:5'], want: 'lose', msg: /No win this time/ },
];

run(async ({ browser, base, check }) => {
  for (const route of ROUTES) {
    for (const c of CASES) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(() => {
        window.__sfxLog = [];
        const real = crypto.getRandomValues.bind(crypto);
        // the roulette draw reads one Uint32; a draw of 1 is number 1 (red)
        crypto.getRandomValues = (buf) => {
          if (buf.length === 1) { buf[0] = 1; return buf; }
          return real(buf);
        };
      });
      await page.goto(base + route, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      const bets = route === '#/rouletteboost' && c.boostBets ? c.boostBets : c.bets;
      const chip = c.chip || 500;
      if (chip !== 500) {
        await page.locator(`.chip.c${chip}`).first().click();
        await page.waitForTimeout(120);
      }
      for (const key of bets) {
        await page.locator(`button.spot[data-key="${key}"]`).first().click();
        await page.waitForTimeout(120);
      }
      const stake = bets.length * chip;
      const placed = ((await page.locator('.bet-amount').first().textContent()) || '').trim();
      const placedOk = placed.includes((stake / 100).toFixed(2));
      const before = await page.evaluate(() => window.__sfxLog.length);
      await page.getByRole('button', { name: 'Spin', exact: true }).first().click();
      try {
        await page.waitForFunction(() => {
          const r = document.querySelector('.rl-result');
          return r && /\d/.test(r.textContent || '') && !/…/.test(r.textContent || '');
        }, null, { timeout: 30000 });
      } catch (e) {
        check(false, `${route} ${c.name}: the spin did not resolve`);
        await page.close();
        continue;
      }
      await page.waitForTimeout(300);
      // the result's effect is the last of these three: the spin's own button press plays none of them in the check
      const names = await page.evaluate((b) => window.__sfxLog.slice(b).map((e) => e.name).filter((n) => ['win', 'lose', 'click'].includes(n)), before);
      const msg = ((await page.locator('.rl-msg').first().textContent()) || '').trim();
      const sfxOk = names[names.length - 1] === c.want && (c.want === 'win' || !names.includes('win'));
      check(placedOk, `${route} ${c.name}: the stake shows ${stake / 100}.00 (saw "${placed}")`);
      check(sfxOk, `${route} ${c.name}: the result plays "${c.want}" last (effects seen: ${names.join(', ') || 'none'})`);
      check(c.msg.test(msg), `${route} ${c.name}: the line reads the result ("${msg}")`);
      check(errors.length === 0, `${route} ${c.name}: no page errors${errors.length ? ' (' + errors[0] + ')' : ''}`);
      await page.close();
    }
  }
});
