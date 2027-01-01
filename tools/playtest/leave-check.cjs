// Leave-mid-round check: leaving a game while a round is running must never lose the player money.
// For each route, with the page's crypto RNG seeded, it (1) plays one round to the end with reduced motion, clicking through any
// decisions, and notes the balance the round ends on; it tries seeds until a round pays something back. (2) It plays the same seeded
// round again with motion on and leaves for the lobby at up to three points: just after the stake is taken, after the first decision and
// after the last decision. Leaving may refund the stake (balance back at the start) or settle the round (the finished balance). A balance
// below both is money the player lost by leaving.
// Verdicts: OK, LOST (money lost by leaving), NOBET (the route takes no stake), NOWIN (no paying round in the seeds tried),
// UNFINISHED (the round never finished, so only a refund would prove it safe and it did not refund), ERROR.
// Usage: node tools/playtest/leave-check.cjs [--ids a,b] [--jobs 4] [--seeds 16] [--boosts] [--close] [--report FILE]
//   --close      leave by reloading the tab instead of going to the lobby, as a closed or reloaded tab does
//   --money      instead of leaving, play up to 60 rounds in one page and check each result line against the wallet: "You win X" must be the
//                net gain, "Returned A of your B bet" must match both, "your stake comes back"/"push" must net 0, a loss line must net the
//                stake. Verdicts MATCH, WRONG, UNREAD (no line it can read; look by hand), SILENT (the result line is not in a live region, so a
//                screen reader never hears it), NOBET. Exit 1 on WRONG, SILENT or ERROR.
//   --break      instead of leaving, start a break with the game open: pressing its buttons must move no money (MOVED), and once the break is
//                over the game must take a stake again (STUCK when only a fresh page can). Verdicts HELD, MOVED, STUCK, NOBET. Exit 1 on MOVED,
//                STUCK or ERROR. Every route takes about 25 minutes.
//   --double     instead of leaving, press every button twice at once (a phone double tap) and compare with single presses of the same seeded
//                round: TWICE when it takes more stakes, OVERPAY when it ends richer for the same stake, DIFF (read by hand: a second Hit is a
//                second card) for any other difference, else SAME. Exit 1 on TWICE, OVERPAY or ERROR.
//   --rotate     instead of leaving, turn the phone sideways and back and switch away and back in the middle of the round (390x844), and
//                compare with the same seeded round left alone: DIFF when the stake or the end balance differs. Exit 1 on DIFF or ERROR.
//   --listed     instead of leaving, play until six rounds have paid (--rounds N) and check each one's multiple (all that came back over all that was staked)
//                appears on the game's screen or in its Paytable, as "N×" or "N to 1". LISTED, OVERSTATED (a shown multiple is more than was paid), UNSTATED (no pay on the screen or in the Paytable
//                before the first bet), else UNLISTED with the unexplained multiples: read
//                by hand (two bets or several lines add up to a multiple no table lists). NOBET, NOWIN. Exit 1 on OVERSTATED, UNSTATED or ERROR.
//   --table      with --listed: each paying round must be a value of the table this route and mode should pay: PAYS, BOOST_PAYS,
//                WILD_PAYS or BOOST_WILD_PAYS, else PAY, MULTIPLES, MULTIPLE, VALUES or PRIZES with the same prefixes (ONTABLE,
//                OFFTABLE, NOTABLE where the game has no such table, SUMS where a round adds several wins). Exit 1 on OFFTABLE.
//   --switch     instead of leaving, keep flipping the Calm/Wild switch while a round is open: the choice must not move (SWITCHED) and
//                the round must pay what it pays left alone (DIFF). Exit 1 on either. NOWILD where there is no switch.
//   --meddle     instead of leaving, keep pressing the chips, ½, 2×, Clear, the choices and any slider or number box while a round is
//                open: the round must stake and pay what it does left alone (DIFF, read by hand where a choice is a decision of the round).
//   --keys       instead of leaving, keep pressing Space, Enter, the digits, letters and arrows while a round is open: no second stake
//                (TWICE) and the same pay as left alone (DIFF, read by hand where a key is a decision of the round).
//   --narrow     instead of leaving, play one round on a 320px phone and check the screen it leaves: no sideways scroll, nothing in the
//                game off the side, no line of text cut off (OVERFLOW).
//   --sound      instead of leaving, leave a deal mid-animation (right after the stake) and check no sound follows on the next screen
//                (OK; SOUNDED when a sound is logged after leaving; QUIET when the deal makes no later sound to stop, so the route is not verified).
//   --announce   instead of leaving, play one round and check a screen reader hears the outcome: a live region that was on the screen
//                before the deal (so it is announced) holds new words about the result afterwards (HEARD; QUIET when none does; CHATTY when a region gets more than 12 changes in the round)
//   --focus      instead of leaving, start a round with Enter on the main button and check the keyboard is still in the game when the
//                round ends (KEPT; DROPPED when focus has fallen back to the page)
//   --space      where the screen's text promises a Space key ("Space deals"), play one round, then press Space from the page and check
//                the next one starts (DEALS; DEAF when it does not; NOCLAIM where no key is promised)
//   --grow       play 24 rounds and count the page's elements after the 8th and the 24th: a game must not keep adding them (STEADY;
//                GROWS with more than 40 new ones)
//   --count      leave a round right after its stake is taken, on a seed whose round pays nothing, once by the lobby and once by reloading
//                the tab: each must count exactly one round in stats.rounds (COUNTED; UNCOUNTED otherwise). NOLOSS when no losing
//                round turns up in 40 seeds. Exit 1 on UNCOUNTED or ERROR.
//   --slow       answer every picture, style sheet and late script 1.5 s late, deal the moment the button is there, and finish the
//                round: one stake, one round, no page error (SOLID)
//   --wild       with any of the above: switch the game to its Wild pay table first (NOWILD where there is none)
//   no --ids   every route in the lobby (a Boost route is skipped when its base route is listed: they share a screen; --boosts keeps them)
// Exit 1 when any route is LOST or ERROR. Physics games that draw with Math.random (pachinko, marbles, plinko) are not seeded: read a
// LOST line on them by hand.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
const JOBS = Math.max(1, Number(opt.jobs || 4));
const SEEDS = Math.max(1, Number(opt.seeds || 16));
const START = 100000000; // hundredths: a wallet large enough that no bet is refused, the long search included
// games whose rounds add several wins (cascades): --table cannot hold one round to one value of their table
const SUMS = new Set(['clusterpop', 'gumdropfalls', 'lucky5']);

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// Runs in the page before any script: a seeded crypto RNG (window.__seed(n) restarts it) and a full wallet.
const INIT = ({ seed, start }) => {
  let s = seed | 0;
  window.__seed = (n) => { s = n | 0; };
  const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
  Crypto.prototype.getRandomValues = function (arr) { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); for (let i = 0; i < b.length; i++) b[i] = next() & 255; return arr; };
  if (!sessionStorage.getItem('leave-check')) { localStorage.setItem('freeplay.v1', JSON.stringify({ balance: start })); sessionStorage.setItem('leave-check', '1'); }
};

// Page-side helpers, installed once per page: find the Deal button and the buttons that can be a decision.
const HELPERS = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const NAMES = /^(deal|roll|spin|flip|play|draw|walk|start race|start|race|bet|rip pack|rip|ride|launch|drop a coin|drop a ball|drop|climb|call|buy card|shoot|throw|reveal|pull|go)\b/i;
  const root = () => document.querySelector('main .game') || document.querySelector('main');
  // a lone +, − or - is a stepper; a signed number ("+3") is a choice, as on Random Walk
  const TOOL = /^(½|2×|clear|max|min|paytable|auto|turbo|add|\+(?!\d)|−(?!\d)|-(?!\d)|stop|repeat last|rules|binder|sound|mute)\b/i;
  window.__lc = {
    primary() {
      const bs = [...root().querySelectorAll('button')].filter(vis);
      return bs.find((b) => b.matches('.btn-primary.big, .btn-spin')) || bs.find((b) => b.classList.contains('btn-primary')) || bs.find((b) => NAMES.test(b.textContent.trim())) || null;
    },
    candidates(primaryEl) {
      const bs = [...root().querySelectorAll('button, [role="button"], .tile-pick')].filter((b) => vis(b) && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.classList.contains('chip') && !b.classList.contains('link') && !b.classList.contains('back') && b.getAttribute('role') !== 'radio' && b.getAttribute('role') !== 'tab' && !TOOL.test(b.textContent.trim()) && b !== primaryEl);
      return bs;
    },
    balance() { try { return JSON.parse(localStorage.getItem('freeplay.v1')).balance; } catch { return null; } },
    wagered() { try { return JSON.parse(localStorage.getItem('freeplay.v1')).stats.wagered || 0; } catch { return 0; } },
    rounds() { try { return JSON.parse(localStorage.getItem('freeplay.v1')).stats.rounds || 0; } catch { return 0; } },
    newRound(t) { return NAMES.test(t); },
    visible(e) { return vis(e); },
  };
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, base, id, seed, reduced) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(INIT, { seed, start: START });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/' + id, { waitUntil: 'load' });
  // a player deals a moment after arriving: by then the lazy 3D tables are up, and leaving must cope with their animations too
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(reduced ? 150 : 400);
  await page.evaluate(HELPERS);
  // --wild: many games have a second pay table behind a Calm/Wild switch; nothing else here ever plays it
  if (opt.wild) {
    const on = await page.evaluate(() => { const b = document.querySelector('main .game [data-risk="wild"]'); b?.click(); return b?.getAttribute('aria-checked') === 'true'; });
    if (!on) await page.evaluate(() => { window.__nowild = true; });
  }
  return { ctx, page, errors };
}

const bal = (page) => page.evaluate(() => window.__lc.balance());
async function until(page, fn, ms, step = 20) {
  const t = Date.now();
  for (;;) {
    const v = await page.evaluate(fn);
    if (v) return v;
    if (Date.now() - t > ms) return null;
    await sleep(step);
  }
}

/** Make the primary button usable and click it: true once the stake has left the wallet. */
async function placeStake(page, id, seed, twice = false) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const clicked = await page.evaluate(({ s, twice }) => {
      const p = window.__lc.primary();
      if (!p || p.disabled) return false;
      window.__seed(s * 7919 + 17); // not the page's load seed, or a Quick pick and its draw would replay each other
      window.__primary = p;
      window.__label = p.textContent.trim();
      p.click();
      if (twice) p.click();
      return true;
    }, { s: seed, twice });
    if (clicked && (await until(page, () => window.__lc.wagered() > (window.__w0 || 0), 1500, 10))) return true;
    // a game may need a choice or a number first: chips, Quick pick, a board spot or one of the choice buttons
    await page.evaluate(({ attempt, id }) => {
      const root = document.querySelector('main .game') || document.querySelector('main');
      const q = [...root.querySelectorAll('button')].filter((b) => !b.disabled);
      const quick = q.find((b) => /quick pick/i.test(b.textContent));
      if (quick) { quick.click(); return; }
      if (attempt === 0) { root.querySelector('.chip.c500:not([disabled])')?.click(); root.querySelector('[data-key="red"], .rl-spot, .rl-bet')?.click(); return; }
      const choices = window.__lc.candidates(window.__lc.primary()).filter((b) => !/quick pick/i.test(b.textContent));
      const radios = q.filter((b) => b.getAttribute('role') === 'radio' && b.getAttribute('aria-checked') !== 'true');
      const list = [...choices, ...radios];
      list[(attempt - 1) % Math.max(1, list.length)]?.click();
    }, { attempt, id });
    await sleep(120);
  }
  return false;
}

/** True once the round is over: every game records it with store.finishRound(). */
const rounds = (page) => page.evaluate(() => window.__lc.rounds());

/** The next decision the game offers: waits until the round is over (returns done) or, when nothing happens for a moment, clicks an offered choice (returns its index). */
async function step(page, want, ms, safe = false, twice = false) {
  const t = Date.now();
  for (;;) {
    if (await page.evaluate(() => window.__lc.rounds() > (window.__r0 || 0))) return { done: true };
    if (Date.now() - t > 900) {
      const r = await page.evaluate(({ want, safe, twice }) => {
        const L = window.__lc;
        const p = window.__primary && window.__primary.isConnected ? window.__primary : L.primary();
        const c = L.candidates(p);
        const list = p && !p.disabled && L.visible(p) && p.textContent.trim() !== window.__label ? [...c, p] : c;
        if (!list.length) return null;
        let i = want;
        if (i == null) { i = safe ? list.findIndex((b) => /^(stand|cash out|take|keep|collect|stay|hold|bank|stop here|reveal all)\b/i.test(b.textContent.trim())) : 0; if (i < 0) i = 0; }
        i = Math.min(i, list.length - 1);
        list[i].click();
        if (twice) list[i].click();
        return { i };
      }, { want, safe, twice });
      if (r) return r;
    }
    if (Date.now() - t > ms) return { timeout: true };
    await sleep(40);
  }
}

async function finishedRun(browser, base, id, seed, safe) {
  const { ctx, page, errors } = await open(browser, base, id, seed, true);
  try {
    if (!(await placeStake(page, id, seed))) return { nobet: true, errors };
    const decisions = [];
    let finished = false;
    for (let n = 0; n < 40; n++) {
      await sleep(30);
      const r = await step(page, null, 12000, safe);
      if (r.done) { finished = true; break; }
      if (r.timeout) break;
      decisions.push(r.i);
    }
    await sleep(250);
    const last = await bal(page);
    const stake = await page.evaluate(() => window.__lc.wagered()); // every stake of the round, doubles included
    return { stake, finished, end: last, decisions, errors };
  } finally { await ctx.close(); }
}

async function leftRun(browser, base, id, seed, decisions, k, wait) {
  const { ctx, page, errors } = await open(browser, base, id, seed, false);
  try {
    if (!(await placeStake(page, id, seed))) return { nobet: true, errors };
    for (let n = 0; n < k; n++) {
      await sleep(30);
      const r = await step(page, decisions[n], 12000);
      if (r.done || r.timeout) return { short: true, errors };
    }
    // leaving: to the lobby (the router unmounts the game), or with --close by reloading the tab (only pagehide runs)
    if (opt.close) await page.reload({ waitUntil: 'load' });
    else await page.evaluate(() => { location.hash = '#/'; });
    await sleep(wait);
    return { end: await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).balance), errors };
  } finally { await ctx.close(); }
}

async function leaveAll(browser, base, id, seed, d) {
  const floor = d.finished ? Math.min(d.end, START) : START;
  const points = [...new Set([0, Math.min(1, d.decisions.length), d.decisions.length])];
  const seen = [];
  for (const k of points) {
    let l = await leftRun(browser, base, id, seed, d.decisions, k, 1800);
    if (l.errors.length) return { verdict: 'ERROR', note: l.errors[0].slice(0, 160) };
    if (l.nobet || l.short) continue;
    if (l.end < floor) l = await leftRun(browser, base, id, seed, d.decisions, k, 9000); // a late settle counts
    if (l.short || l.nobet) continue;
    seen.push(`leave@${k}=${l.end - START}`);
    if (l.end < floor) return { verdict: d.finished ? 'LOST' : 'UNFINISHED', note: `seed ${seed} stake ${d.stake} finished ${d.finished ? d.end - START : 'n/a'} ${seen.join(' ')} decisions ${d.decisions.length}` };
  }
  return { verdict: 'OK', note: `seed ${seed} stake ${d.stake} finished ${d.finished ? d.end - START : 'n/a'} ${seen.join(' ')}` };
}

// Games this check cannot judge. Its model is one right outcome per round; in a hold-and-draw game leaving before the draw keeps the dealt hand, and in
// Shut the Box and Yacht leaving settles by a fixed rule, and a player who chooses can beat or lose to any of them. Each has its own playtest that leaves the game and checks what is paid.
const OWN_CHECK = { videopoker: 'tools/playtest/videopoker.cjs', videopokerboost: 'tools/playtest/videopoker.cjs', deuceswildboost: 'tools/playtest/deuceswild.cjs', shutbox: 'tools/playtest/shutbox.cjs', shutboxboost: 'tools/playtest/shutbox.cjs', yacht: 'tools/playtest/yacht.cjs', yachtboost: 'tools/playtest/yacht.cjs' };

// --money: what the result line says must be what the wallet did. Returns null for a line it cannot read.
function claimed(line, stake) {
  const money = (t) => Math.round(Number(t.replace(/,/g, '')) * 100);
  let m;
  if ((m = line.match(/Returned ₿([\d,.]+) of your ₿([\d,.]+) bet/))) return { net: money(m[1]) - money(m[2].replace(/\.$/, '')), stake: money(m[2].replace(/\.$/, '')) };
  if ((m = line.match(/You win ₿([\d,]+\.\d\d)/i))) return { net: money(m[1]) };
  if ((m = line.match(/You get ₿([\d,]+\.\d\d) back/i))) return { net: money(m[1]) - stake };
  if ((m = line.match(/\+₿([\d,]+\.\d\d)/))) return { net: money(m[1]) };
  if ((m = line.match(/^Paid ₿([\d,]+\.\d\d)/))) return { net: money(m[1]) - stake }; // a slot's win meter: the whole return
  if ((m = line.match(/You lose ₿([\d,]+\.\d\d)/i))) return { net: -money(m[1]) };
  if (/stake (comes )?back|\bpush\b/i.test(line)) return { net: 0 };
  if (/\bno (win|prize|match)\b|not this time|nothing this time|dealer wins|you bust|you lose\b|^crashed at/i.test(line)) return { net: -stake };
  return null;
}

// --break: during a break no press may move money, and the game must work again when the break ends.
async function breakCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  const wallet = () => page.evaluate(() => ({ bal: window.__lc.balance(), staked: window.__lc.wagered() }));
  const setBreak = (m) => page.evaluate(async (minutes) => { (await import('./js/store.js')).startBreak(minutes); }, m);
  // startBreak never shortens a break, so it is ended in the save, as another tab would, and the store is told
  const liftBreak = () => page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('freeplay.v1'));
    localStorage.setItem('freeplay.v1', JSON.stringify({ ...save, breakUntil: 0 }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'freeplay.v1' }));
  });
  try {
    await setBreak(30);
    await page.waitForTimeout(100);
    const before = await wallet();
    await placeStake(page, id, 1);
    const during = await wallet();
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (during.bal !== before.bal || during.staked !== before.staked) return { id, verdict: 'MOVED', note: `balance ${before.bal} to ${during.bal}, staked ${before.staked} to ${during.staked}` };
    await liftBreak();
    // the lock dialog only leads to the lobby, which would mount a fresh screen: taking it away instead keeps the same screen, the harder case
    await page.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((d) => d.remove()));
    await page.waitForTimeout(300);
    const took = await placeStake(page, id, 1);
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (took) return { id, verdict: 'HELD' };
  } finally { await ctx.close(); }
  const fresh = await open(browser, base, id, 1, true);
  try {
    return (await placeStake(fresh.page, id, 1)) ? { id, verdict: 'STUCK', note: 'takes a stake on a fresh page, not after the break' } : { id, verdict: 'NOBET' };
  } finally { await fresh.ctx.close(); }
}

// --rotate: the same seeded round left alone and disturbed (turned sideways, hidden, shown, turned back), both on a phone with motion on.
async function rotateCheck(browser, base, id) {
  const play = async (disturb) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    const hide = (state) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, state);
    const shake = async () => {
      await page.setViewportSize({ width: 844, height: 390 });
      await sleep(120);
      await hide('hidden');
      await sleep(200);
      await hide('visible');
      await page.setViewportSize({ width: 390, height: 844 });
    };
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      if (!(await placeStake(page, id, 1))) return { nobet: true, errors };
      if (disturb) await shake();
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) {
        await sleep(30);
        const r = await step(page, null, 15000);
        if (r.done) finished = true; else if (r.timeout) break;
        else if (disturb) await shake();
      }
      await sleep(600);
      return { finished, errors, ...(await page.evaluate(() => ({ end: window.__lc.balance(), staked: window.__lc.wagered() }))) };
    } finally { await ctx.close(); }
  };
  const still = await play(false);
  if (still.nobet) return { id, verdict: 'NOBET' };
  const moved = await play(true);
  const errors = [...still.errors, ...moved.errors];
  if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
  const note = `left alone: staked ${still.staked} ends ${still.end} finished ${still.finished}; disturbed: staked ${moved.staked} ends ${moved.end} finished ${moved.finished}`;
  if (still.staked !== moved.staked || still.end !== moved.end || still.finished !== moved.finished) return { id, verdict: 'DIFF', note };
  return { id, verdict: 'SAME' };
}

// --double: the same seeded round pressed once and pressed twice, both with motion on.
async function doubleCheck(browser, base, id) {
  const play = async (twice) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    try {
      if (!(await placeStake(page, id, 1, twice))) return { nobet: true, errors };
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) {
        await sleep(30);
        const r = await step(page, null, 15000, false, twice);
        if (r.done) finished = true; else if (r.timeout) break;
      }
      await sleep(2500); // a second round or a second payment would land by now
      return { finished, errors, ...(await page.evaluate(() => ({ end: window.__lc.balance(), staked: window.__lc.wagered(), rounds: window.__lc.rounds() }))) };
    } finally { await ctx.close(); }
  };
  const one = await play(false);
  if (one.nobet) return { id, verdict: 'NOBET' };
  const two = await play(true);
  const errors = [...one.errors, ...two.errors];
  if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
  const note = `once: staked ${one.staked} rounds ${one.rounds} ends ${one.end}; twice: staked ${two.staked} rounds ${two.rounds} ends ${two.end}`;
  if (two.staked > one.staked || two.rounds > one.rounds) return { id, verdict: 'TWICE', note };
  if (two.staked === one.staked && two.end > one.end) return { id, verdict: 'OVERPAY', note };
  if (two.staked !== one.staked || two.end !== one.end || two.finished !== one.finished) return { id, verdict: 'DIFF', note };
  return { id, verdict: 'SAME' };
}

// --switch: the same seeded round left alone, and with the player pressing the other pay table over and over until it ends.
async function switchCheck(browser, base, id) {
  const play = async (flip) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    try {
      if (!(await page.evaluate(() => !!document.querySelector('main .game [data-risk="wild"]')))) return { nowild: true };
      if (!(await placeStake(page, id, 1))) return { nobet: true, errors };
      if (flip) await page.evaluate(() => {
        window.__switched = 0;
        setInterval(() => {
          const other = document.querySelector('main .game [data-risk][aria-checked="false"]');
          if (!other) return;
          const open = window.__lc.rounds() === 0;
          other.click();
          if (open && other.getAttribute('aria-checked') === 'true') window.__switched++;
        }, 25);
      });
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) {
        await sleep(30);
        const r = await step(page, null, 15000, false);
        if (r.done) finished = true; else if (r.timeout) break;
      }
      await sleep(1500);
      return { finished, errors, ...(await page.evaluate(() => ({ end: window.__lc.balance(), staked: window.__lc.wagered(), switched: window.__switched || 0 }))) };
    } finally { await ctx.close(); }
  };
  const still = await play(false);
  if (still.nowild) return { id, verdict: 'NOWILD' };
  if (still.nobet) return { id, verdict: 'NOBET' };
  const moved = await play(true);
  const errors = [...still.errors, ...moved.errors];
  if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
  const note = `left alone: staked ${still.staked} ends ${still.end} finished ${still.finished}; switching: staked ${moved.staked} ends ${moved.end} finished ${moved.finished}, changed ${moved.switched} times mid-round`;
  if (moved.switched) return { id, verdict: 'SWITCHED', note };
  if (still.staked !== moved.staked || still.end !== moved.end || still.finished !== moved.finished) return { id, verdict: 'DIFF', note };
  return { id, verdict: 'SAME' };
}

// --meddle: the same seeded round left alone, and with the player changing the bet and the choices until it ends.
async function meddleCheck(browser, base, id) {
  const play = async (meddle) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    try {
      if (!(await placeStake(page, id, 1))) return { nobet: true, errors };
      if (meddle) await page.evaluate(() => {
        window.__meddled = 0;
        window.__touched = new Set();
        let n = 0;
        setInterval(() => {
          if (window.__lc.rounds() !== 0) return;
          const root = document.querySelector('main .game') || document.querySelector('main');
          const list = [...root.querySelectorAll('button, input, select')].filter((e) => !e.disabled && e !== window.__primary && window.__lc.visible(e)
            && (e.matches('input[type=range], input[type=number], select, .chip, [role=radio][aria-checked=false], [aria-pressed]')
              || /^(½|2×|clear|max)/i.test(e.textContent.trim()))
            && !/auto|turbo|sound|mute|paytable|rules|binder/i.test(e.textContent + ' ' + (e.getAttribute('aria-label') || '')));
          if (!list.length) return;
          const e = list[n++ % list.length];
          window.__meddled++;
          window.__touched.add((e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 20));
          if (e.tagName === 'INPUT') { e.value = String(e.value === e.max ? e.min : e.max || Number(e.value) + 1); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
          else if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); }
          else e.click();
        }, 25);
      });
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) {
        await sleep(30);
        const r = await step(page, null, 15000, false);
        if (r.done) finished = true; else if (r.timeout) break;
      }
      await sleep(1500);
      return { finished, errors, ...(await page.evaluate(() => ({ end: window.__lc.balance(), staked: window.__lc.wagered(), meddled: window.__meddled || 0, touched: [...(window.__touched || [])].slice(0, 8).join(' | ') }))) };
    } finally { await ctx.close(); }
  };
  const still = await play(false);
  if (still.nobet) return { id, verdict: 'NOBET' };
  const moved = await play(true);
  const errors = [...still.errors, ...moved.errors];
  if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
  const note = `left alone: staked ${still.staked} ends ${still.end} finished ${still.finished}; meddled: staked ${moved.staked} ends ${moved.end} finished ${moved.finished}, ${moved.meddled} presses (${moved.touched})`;
  if (still.staked !== moved.staked || still.end !== moved.end || still.finished !== moved.finished) return { id, verdict: 'DIFF', note };
  return { id, verdict: moved.meddled ? 'SAME' : 'LOCKED' };
}

// --keys: the same seeded round left alone, and with the keyboard mashed until it ends.
async function keysCheck(browser, base, id) {
  const play = async (mash) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    try {
      if (!(await placeStake(page, id, 1))) return { nobet: true, errors };
      if (mash) await page.evaluate(() => {
        window.__pressed = 0;
        const keys = [[' ', 'Space'], ['Enter', 'Enter'], ...[...'1234567890'].map((d) => [d, `Digit${d}`]), ...[...'abcdefghijklmnopqrstuvwxyz'].map((c) => [c, `Key${c.toUpperCase()}`]),
          ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace'].map((k) => [k, k])];
        let n = 0;
        setInterval(() => {
          if (window.__lc.rounds() !== 0) return;
          const [key, code] = keys[n++ % keys.length];
          const to = document.activeElement || document.body;
          for (const type of ['keydown', 'keyup']) to.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true }));
          window.__pressed++;
        }, 8);
      });
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) {
        await sleep(30);
        const r = await step(page, null, 15000, false);
        if (r.done) finished = true; else if (r.timeout) break;
      }
      await sleep(1500);
      return { finished, errors, ...(await page.evaluate(() => ({ end: window.__lc.balance(), staked: window.__lc.wagered(), rounds: window.__lc.rounds(), pressed: window.__pressed || 0 }))) };
    } finally { await ctx.close(); }
  };
  const still = await play(false);
  if (still.nobet) return { id, verdict: 'NOBET' };
  const moved = await play(true);
  const errors = [...still.errors, ...moved.errors];
  if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
  const note = `left alone: staked ${still.staked} rounds ${still.rounds} ends ${still.end}; keys: staked ${moved.staked} rounds ${moved.rounds} ends ${moved.end}, ${moved.pressed} presses`;
  // a game with decisions may not finish left alone and finish under the keys: one finished round is not a second one
  if (moved.staked > still.staked || moved.rounds > Math.max(1, still.rounds)) return { id, verdict: 'TWICE', note };
  if (still.staked !== moved.staked || still.end !== moved.end) return { id, verdict: 'DIFF', note };
  return { id, verdict: 'SAME' };
}

// --narrow: the screen a finished round leaves on a 320px phone (tools/ui/audit.cjs looks at screens before the deal).
async function narrowCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  try {
    await page.setViewportSize({ width: 320, height: 640 });
    await sleep(200);
    if (!(await placeStake(page, id, 1))) return { id, verdict: 'NOBET' };
    for (let n = 0; n < 40; n++) {
      await sleep(30);
      const r = await step(page, null, 12000, false);
      if (r.done || r.timeout) break;
    }
    await sleep(900); // banners and counters settle
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    const found = await page.evaluate(() => {
      const out = [];
      const W = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
      const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().split(/\s+/).join('.')}`;
      // an ancestor that clips or scrolls sideways keeps what is past its edge from being a fault of its own
      const held = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
      for (const e of document.querySelectorAll('main .game *, .modal-backdrop *, .toast')) {
        if (e.closest('[aria-hidden="true"]') || e.ownerSVGElement) continue;
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        const text = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
        if (!text && !e.matches('button, input, select')) continue;
        if ((r.right > W + 1 || r.left < -1) && !held(e)) out.push(`off the side: ${name(e)} "${e.textContent.trim().slice(0, 30)}"`);
        else if (text && cs.overflowX !== 'visible' && !/auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 4) out.push(`cut off: ${name(e)} "${e.textContent.trim().slice(0, 30)}"`);
      }
      return [...new Set(out)];
    });
    return found.length ? { id, verdict: 'OVERFLOW', note: found.slice(0, 3).join('; ') } : { id, verdict: 'FITS' };
  } finally { await ctx.close(); }
}

// --announce: is the outcome of a round put into a live region that was already on the screen? (One added with its text is not read out.)
async function announceCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  try {
    const LIVE = 'main .game [aria-live]:not([aria-live="off"]), main .game [role="status"], main .game [role="alert"], main .game output, .live-region';
    await page.evaluate((sel) => { window.__heard = new Map([...document.querySelectorAll(sel)].map((e) => [e, e.textContent.trim()]));
      // how often each region gets new words in the round: a screen reader queues every one
      window.__said = new Map();
      for (const e of window.__heard.keys()) {
        let last = e.textContent;
        new MutationObserver(() => { if (e.textContent !== last && !e.closest('[aria-busy="true"]')) { last = e.textContent; window.__said.set(e, (window.__said.get(e) || 0) + 1); } }).observe(e, { childList: true, characterData: true, subtree: true });
      }
    }, LIVE);
    if (!(await placeStake(page, id, 1))) return { id, verdict: 'NOBET' };
    let done = false;
    for (let n = 0; n < 40; n++) {
      await sleep(30);
      // after a few choices (holding cards, say) press the last one offered, which is the Draw button once there is one
      const r = await step(page, n < 3 ? null : 99, 12000, false);
      if (r.done) done = true;
      if (r.done || r.timeout) break;
    }
    await sleep(900);
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (!done) return { id, verdict: 'UNFINISHED' };
    const said = await page.evaluate(() => [...window.__heard].filter(([e, was]) => {
      if (!e.isConnected || e.closest('[aria-hidden="true"]')) return false;
      for (let a = e; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.display === 'none' || cs.visibility === 'hidden') return false; }
      return e.textContent.trim() && e.textContent.trim() !== was;
    }).map(([e]) => e.textContent.trim().replace(/\s+/g, ' ')));
    const outcome = said.find((t) => /\b(win|wins|won|lose|loses|lost|pays?|paid|returns?|returned|push|tie[sd]?|bust|busts|crash(ed)?|cashed|nothing|not this time|miss(ed)?|paying|luck)\b|₿|×\d|\d×/i.test(t));
    const chatty = await page.evaluate(() => [...window.__said].filter(([, n]) => n > 12).map(([e, n]) => `${String(e.className).split(' ')[0]} changed ${n} times`));
    if (chatty.length) return { id, verdict: 'CHATTY', note: chatty.join('; ') };
    return outcome ? { id, verdict: 'HEARD', note: outcome.slice(0, 90) } : { id, verdict: 'QUIET', note: said.join(' | ').slice(0, 160) || 'no live region changed' };
  } finally { await ctx.close(); }
}

// --sound: does a deal left mid-animation stay quiet on the next screen? The control stays on the route and must hear a sound (js/audio.js
// sfx) later than the point of leaving; the leave run goes to the lobby right after the stake is taken and must log no sound once the
// route has changed (SOUNDED when one does). Both runs listen for the same 4 s. QUIET when the control hears nothing past that point,
// so leaving proves nothing about the route. Free play, nothing is paid.
async function soundCheck(browser, base, id) {
  const sounds = async (leave) => {
    const { ctx, page, errors } = await open(browser, base, id, 1, false);
    try {
      // a round that settles on leaving can unlock an achievement, whose toast chimes on the next screen: the player's quiet-toasts
      // setting keeps that chime out, so only the deal's own sounds are counted
      await page.evaluate(async () => { const s = await import('/js/store.js'); s.setSetting('quietToasts', true); window.__sfxLog = []; });
      if (!(await placeStake(page, id, 1))) return { nobet: true, errors };
      await sleep(30);
      // the router's own hashchange listener was added first, so this one runs after the old route is unmounted: a deal timer that
      // fired before that, and whatever leaving itself plays, is not counted, and everything later is
      const t0 = await page.evaluate((go) => new Promise((done) => {
        if (!go) { done(performance.now()); return; }
        window.addEventListener('hashchange', () => done(performance.now()), { once: true });
        location.hash = '#/';
      }), leave);
      await sleep(4000);
      const names = await page.evaluate((t) => window.__sfxLog.filter((e) => e.t > t).map((e) => [e.name, Math.round(e.t - t)]), t0);
      return { names, errors };
    } finally { await ctx.close(); }
  };
  const stay = await sounds(false);
  if (stay.nobet) return { id, verdict: 'NOBET' };
  if (stay.errors.length) return { id, verdict: 'ERROR', note: stay.errors[0].slice(0, 160) };
  const left = await sounds(true);
  if (left.errors.length) return { id, verdict: 'ERROR', note: left.errors[0].slice(0, 160) };
  // a sound within 50 ms of the leave point could fall before the route changes, so it cannot show a missing guard
  if (!stay.names.some(([, ms]) => ms >= 50)) return { id, verdict: 'QUIET', note: 'the deal made no sound from 50 ms to 4 s, so leaving has none to stop' };
  if (left.names.length > 0) return { id, verdict: 'SOUNDED', note: `after leaving: ${left.names.map(([n, ms]) => `${n} +${ms}ms`).join(', ')}` };
  return { id, verdict: 'OK', note: `control: ${[...new Set(stay.names.map(([n]) => n))].join(', ')}` };
}

// --focus: a keyboard player presses Enter on Deal; the button is usually disabled for the round, and Chrome then drops focus to <body>.
async function focusCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  try {
    // get a stake onto the table the usual way first (chips, a pick, a choice), then play the second round by keyboard
    if (!(await placeStake(page, id, 1))) return { id, verdict: 'NOBET' };
    const finish = async () => {
      for (let n = 0; n < 40; n++) {
        await sleep(30);
        const r = await step(page, n < 3 ? null : 99, 12000, false);
        if (r.done) return true;
        if (r.timeout) return false;
      }
      return false;
    };
    if (!(await finish())) return { id, verdict: 'UNFINISHED' };
    await sleep(900);
    const focused = await page.evaluate(() => {
      window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered();
      const p = window.__lc.primary();
      if (!p || p.disabled) return false;
      window.__primary = p; window.__label = p.textContent.trim();
      p.focus();
      return document.activeElement === p;
    });
    if (!focused) return { id, verdict: 'NOBUTTON' };
    await page.keyboard.press('Enter');
    if (!(await until(page, () => window.__lc.wagered() > window.__w0, 1500, 10))) return { id, verdict: 'NOSTART' };
    const done = await finish();
    await sleep(900);
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (!done) return { id, verdict: 'UNFINISHED' };
    const at = await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? '' : `${a.tagName.toLowerCase()}.${String(a.className).split(' ')[0]}${a.closest('main, .modal-backdrop') ? '' : ' (outside the game)'}`; });
    return at ? { id, verdict: 'KEPT', note: at } : { id, verdict: 'DROPPED' };
  } finally { await ctx.close(); }
}

// --space: a hint that says "Space deals" has to be true.
async function spaceCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  try {
    const claim = await page.evaluate(() => (document.querySelector('main .game')?.innerText.match(/\bSpace( key)? (to )?(deals?|spins?|rolls?|flips?|rips?|launch\w*|plays?|draws?|walks?|drops?|starts?)\b|\bwith Space\b|\(Space\)/i) || [null])[0]);
    if (!claim && !opt.all) return { id, verdict: 'NOCLAIM' }; // --all: try the key on every game
    if (!(await placeStake(page, id, 1))) return { id, verdict: 'NOBET' };
    for (let n = 0; n < 40; n++) {
      await sleep(30);
      const r = await step(page, n < 3 ? null : 99, 12000, false);
      if (r.done) break;
      if (r.timeout) return { id, verdict: 'UNFINISHED' };
    }
    await sleep(900);
    await page.evaluate(() => { window.__w0 = window.__lc.wagered(); document.activeElement?.blur(); });
    await page.keyboard.press('Space');
    let started = await until(page, () => window.__lc.wagered() > window.__w0, 2000, 20);
    if (!started) { await page.keyboard.press('Space'); started = await until(page, () => window.__lc.wagered() > window.__w0, 2000, 20); } // "Rip another" first sets out the next pack
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    return started ? { id, verdict: 'DEALS' } : { id, verdict: 'DEAF', note: `says "${claim}"` };
  } finally { await ctx.close(); }
}

// --grow: history strips, chips and particles have to be capped or removed, or a long visit slows the page down.
async function growCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  try {
    const size = () => page.evaluate(() => document.getElementsByTagName('*').length);
    let early = 0, played = 0;
    for (let k = 0; k < 24; k++) {
      await page.evaluate(() => { document.querySelector('.modal-backdrop button')?.click(); window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered(); window.__primary = null; });
      if (!(await placeStake(page, id, k + 1))) break;
      let done = false;
      for (let n = 0; n < 40; n++) { await sleep(10); const r = await step(page, n < 3 ? null : 99, 8000, true); if (r.done) done = true; if (r.done || r.timeout) break; }
      if (!done) break;
      played++;
      await sleep(120);
      if (played === 8) { await sleep(3000); early = await size(); } // toasts and banners have gone
    }
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (played < 24) return { id, verdict: played ? 'SHORT' : 'NOBET', note: played ? `${played} rounds` : '' };
    await sleep(3000);
    const late = await size();
    return late - early > 40 ? { id, verdict: 'GROWS', note: `${early} -> ${late} elements between round 8 and round 24` } : { id, verdict: 'STEADY' };
  } finally { await ctx.close(); }
}

// --count: a round that is left with its stake taken and its show still running must still count as a round, even when it pays nothing.
async function countCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  const got = { lobby: null, reload: null }; // rounds added by each way of leaving a losing round
  // the baselines are set on the page (placeStake reads __w0) and kept here, since a reload clears the page's own globals
  const snap = () => page.evaluate(() => {
    window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered(); window.__b0 = window.__lc.balance();
    return { r: window.__r0, w: window.__w0, b: window.__b0 };
  });
  const now = () => page.evaluate(() => ({ r: window.__lc.rounds(), w: window.__lc.wagered(), b: window.__lc.balance() }));
  try {
    let tried = 0;
    for (let seed = 1; seed <= 40 && !(got.lobby !== null && got.reload !== null); seed++) {
      await page.evaluate(() => document.querySelector('.modal-backdrop button')?.click());
      const base0 = await snap();
      if (!(await placeStake(page, id, seed))) break;
      tried++;
      const method = got.lobby === null ? 'lobby' : 'reload';
      if (method === 'lobby') await page.evaluate(() => { location.hash = '#/'; });
      else { await page.reload({ waitUntil: 'load' }); await page.evaluate(HELPERS); }
      await sleep(300);
      const end = await now();
      // what leaving pays: the balance back, plus the stake taken, less the stake (0 on a losing round)
      const pay = end.b - base0.b + (end.w - base0.w);
      if (pay === 0) got[method] = end.r - base0.r;
      // back to the game for the next seed
      await page.evaluate((g) => { location.hash = '#/' + g; }, id);
      await sleep(300);
      await page.evaluate(HELPERS);
    }
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (!tried) return { id, verdict: 'NOBET' };
    const bad = Object.entries(got).filter(([, n]) => n !== null && n !== 1);
    if (bad.length) return { id, verdict: 'UNCOUNTED', note: `${bad.map(([m, n]) => `left by ${m}: ${n} rounds`).join(', ')} for a losing round` };
    if (got.lobby === null || got.reload === null) return { id, verdict: 'NOLOSS', note: `${tried} rounds, none lost` };
    return { id, verdict: 'COUNTED', note: 'a losing round counts once, left by the lobby and by a reload' };
  } finally { await ctx.close(); }
}

// --slow: on a poor connection a player deals before the screen has finished arriving.
async function slowCheck(browser, base, id) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(INIT, { seed: 1, start: START });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    let lazy = false; // the page itself arrives at full speed; what a game fetches once it opens is late
    await page.route('**/*', async (route) => { if (lazy && /\.(png|webp|jpg|svg|css|js|woff2|mp3|ogg)(\?|$)/.test(route.request().url())) await sleep(1500); await route.continue().catch(() => {}); });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    lazy = true;
    await page.evaluate((r) => { location.hash = '#/' + r; }, id);
    await page.waitForSelector('main .game, main .mg', { timeout: 15000 });
    await page.evaluate(HELPERS);
    if (!(await placeStake(page, id, 1))) return { id, verdict: 'NOBET' };
    let done = false;
    for (let n = 0; n < 40; n++) {
      await sleep(30);
      const r = await step(page, n < 3 ? null : 99, 20000, false);
      if (r.done) done = true;
      if (r.done || r.timeout) break;
    }
    await sleep(2500); // the late files land on a finished round
    if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
    if (!done) return { id, verdict: 'STUCK', note: 'the round did not finish' };
    const n = await page.evaluate(() => window.__lc.rounds());
    return n === 1 ? { id, verdict: 'SOLID' } : { id, verdict: 'TWICE', note: `${n} rounds` };
  } finally { await ctx.close(); }
}

async function moneyCheck(browser, base, id) {
  if (OWN_CHECK[id]) return { id, verdict: 'OWN', note: `multi-step: ${OWN_CHECK[id]} checks its payments` };
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  let read = 0, paying = 0, unread = 0, silent = 0, sample = '';
  const t0 = Date.now();
  try {
    for (let seed = 1; seed <= 60 && paying < 3 && Date.now() - t0 < 150000; seed++) {
      await page.evaluate(() => { window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered(); window.__b0 = window.__lc.balance(); });
      if (!(await placeStake(page, id, seed))) { if (seed === 1) return { id, verdict: 'NOBET' }; break; }
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) { await sleep(20); const r = await step(page, null, 8000, true); if (r.done) finished = true; else if (r.timeout) break; }
      if (!finished) return { id, verdict: 'ERROR', note: `seed ${seed}: the round did not finish` };
      await sleep(120);
      const d = await page.evaluate(() => ({ stake: window.__lc.wagered() - window.__w0, net: window.__lc.balance() - window.__b0, ...(() => { const el = [...document.querySelectorAll('main .game [class*="message"], main .game [class*="-msg"], main [role="status"]')].find((e) => e.textContent.trim()); return { line: el ? el.textContent.trim() : '', said: !!el?.closest('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]') }; })() }));
      if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
      if (d.net + d.stake > 0) paying++;
      if (!d.said) silent++; // the line a screen reader is never told about
      const c = claimed(d.line, d.stake);
      if (!c) { unread++; sample = d.line; continue; }
      read++;
      if (c.net !== d.net || (c.stake !== undefined && c.stake !== d.stake)) return { id, verdict: 'WRONG', note: `seed ${seed}: staked ${d.stake}, wallet ${d.net}, the line says ${c.net} ("${d.line.slice(0, 100)}")` };
    }
    return { id, verdict: silent ? 'SILENT' : read && unread <= read ? 'MATCH' : 'UNREAD', note: `${silent ? `${silent} result lines outside a live region; ` : ''}${read} read, ${paying} paying${unread ? `, ${unread} unread, e.g. "${sample.slice(0, 70)}"` : ''}` };
  } finally { await ctx.close(); }
}

// --listed: what a paying round returned, as a multiple of the stake, must be a number the game shows.
const shown = () => {
  const text = [document.querySelector('main .game'), ...document.querySelectorAll('.modal-backdrop')].map((e) => e?.innerText || '').join(' \n ');
  const out = [];
  const said = text.replace(/½\s*2×/g, ' '); // the bet bar's double button is not a pay
  for (const m of said.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*times (?:the|your) (?:stake|bet)/gi)) out.push(Number(m[1].replace(/,/g, '')));
  for (const m of said.matchAll(/₿1(?:\.00)? stake\)?\s*₿([\d,]+(?:\.\d+)?)/gi)) out.push(Number(m[1].replace(/,/g, '')));
  for (const m of said.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*×|×\s*(\d[\d,]*(?:\.\d+)?)/g)) out.push(Number((m[1] || m[2]).replace(/,/g, '')));
  for (const m of said.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:to|:)\s*([125])\b/g)) out.push(Number(m[1].replace(/,/g, '')) / Number(m[2]) + 1);
  return out;
};
async function listedCheck(browser, base, id) {
  const { ctx, page, errors } = await open(browser, base, id, 1, true);
  const seen = new Set();
  const paid = new Map(); // multiple -> the seed that paid it
  const rounds = []; // every paying round, in hundredths
  const collect = async () => { for (const n of await page.evaluate(shown)) seen.add(n); };
  const t0 = Date.now();
  try {
    await collect();
    if (await page.evaluate(() => { const b = [...document.querySelectorAll('main .game button, main .game a')].find((x) => /paytable|pay table/i.test(x.textContent)); b?.click(); return !!b; })) {
      await page.waitForTimeout(250);
      await collect();
      await page.evaluate(() => document.querySelectorAll('.modal-backdrop button').forEach((b) => /close|ok|got it/i.test(b.textContent) && b.click()));
      await page.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((d) => d.remove()));
    }
    const stated = seen.size; // what a player can read before the first bet
    let paying = 0;
    const want = Number(opt.rounds) || 6;
    for (let seed = 1; seed <= Math.max(80, want * 12) && paying < want && Date.now() - t0 < 120000; seed++) {
      await page.evaluate(() => { window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered(); window.__b0 = window.__lc.balance(); });
      if (!(await placeStake(page, id, seed))) { if (seed === 1) return { id, verdict: 'NOBET' }; break; }
      if (seed === 1 && !stated) return { id, verdict: 'UNSTATED', note: 'takes a stake and states no pay before it' };
      await collect();
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) { await sleep(20); const r = await step(page, null, 8000, true); if (r.done) finished = true; else if (r.timeout) break; else await collect(); }
      if (!finished) break;
      await sleep(80);
      await collect();
      const d = await page.evaluate(() => ({ stake: window.__lc.wagered() - window.__w0, net: window.__lc.balance() - window.__b0 }));
      const back = d.stake + d.net;
      if (errors.length) return { id, verdict: 'ERROR', note: errors[0].slice(0, 160) };
      if (back > 0 && d.stake > 0 && back !== d.stake) { paying++; const x = Math.round((back / d.stake) * 100) / 100; if (!paid.has(x)) paid.set(x, seed); rounds.push({ x, back, stake: d.stake, seed }); }
    }
    if (!paid.size) return { id, verdict: 'NOWIN' };
    // --table: every paying round must be a value of the one table this route and mode should use (BOOST_WILD_PAYS for a Boost in Wild)
    if (opt.table) {
      // a round of these adds several wins together, so no single value of the table can be asked of it
      if (SUMS.has(id.replace(/boost$/, ''))) return { id, verdict: 'SUMS' };
      const prefix = (id.endsWith('boost') ? 'BOOST_' : '') + (opt.wild ? 'WILD_' : '');
      const found = await page.evaluate(async ({ name, prefix, wild }) => {
        let m;
        try { m = await import(`./js/games/${name}-math.js`); } catch { return null; }
        const out = [];
        const walk = (x) => { if (typeof x === 'number') out.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
        // Multiplier Duo pays a prize times a multiplier; Ring Echo pays the landing slot plus half of each neighbor
        if (name === 'multiplierduo') {
          const t = wild ? m[prefix.slice(0, -1)] : { prizes: m[`${prefix}PRIZES`], mults: m.MULTS };
          for (const p of t.prizes) for (const x of t.mults) out.push(p * x);
          return { key: `${prefix}prizes × mults`, values: [...new Set(out)], toOne: false };
        }
        if (name === 'ringecho') {
          const t = m[`${prefix}VALUES`];
          return { key: `${prefix}VALUES with echoes`, values: t.map((_, i) => m.multipleAt(i, t)), toOne: false };
        }
        const key = (wild ? ['PAYS', 'VALUES'] : ['PAYS', 'PAY', 'MULTIPLES', 'MULTIPLE', 'VALUES', 'PRIZES']).map((n) => prefix + n).find((k) => m[k] !== undefined);
        if (!key) return null;
        walk(m[key]);
        // Nudge also pays pairs, a star in Star Double doubles the line, and a Dragon Tiger tie returns half
        if (name === 'nudge') walk(m[key.replace('PAY', 'PAIR')]);
        if (name === 'stardouble') out.push(...out.map((v) => v * 2));
        const also = name === 'dragontiger' ? [0.5] : [];
        // tables not named PAYS are written either as what comes back or as "N to 1": both readings count
        return out.length ? { key, values: out, toOne: !key.endsWith('PAYS'), also } : null;
      }, { name: id.replace(/boost$/, ''), prefix, wild: opt.wild });
      if (!found) return { id, verdict: 'NOTABLE' };
      const values = [...(found.toOne ? found.values.flatMap((v) => [v, v + 1]) : found.values), ...(found.also || [])];
      const off = rounds.find((r) => !values.some((v) => Math.abs(r.back - Math.round(r.stake * v)) <= 1));
      return off
        ? { id, verdict: 'OFFTABLE', note: `seed ${off.seed}: staked ${off.stake}, got ${off.back}; ${found.key} is ${found.values.join(' ')}` }
        : { id, verdict: 'ONTABLE', note: `${rounds.length} paying rounds in ${found.key}` };
    }
    // the number on screen must not be more than what was paid (a multiple rounded up)
    const near = (x) => [...seen].filter((n) => Math.abs(n - x) < 0.0051);
    const short = rounds.find((r) => near(r.x).length && near(r.x).every((n) => n * r.stake - r.back > 1.0001));
    if (short) return { id, verdict: 'OVERSTATED', note: `seed ${short.seed}: staked ${short.stake}, got ${short.back}, the screen says ${near(short.x).join(' or ')}×` };
    // a number shown rounded down is still listed: at least that much came back, and less than the next hundredth
    const is = (r, n) => Math.abs(n - r.x) < 0.0051 || (r.back >= n * r.stake - 1.0001 && r.back < (n + 0.01) * r.stake);
    const unlisted = [...paid].filter(([x]) => ![...seen].some((n) => is(rounds.find((r) => r.x === x), n)));
    return unlisted.length
      ? { id, verdict: 'UNLISTED', note: `paid ${unlisted.map(([x, seed]) => `${x}× (seed ${seed})`).join(', ')}; shows ${[...seen].sort((a, b) => a - b).slice(0, 14).join(' ')}` }
      : { id, verdict: 'LISTED', note: `${[...paid.keys()].join(' ')}` };
  } finally { await ctx.close(); }
}

async function check(browser, base, id) {
  if (opt.wild) {
    const { ctx, page } = await open(browser, base, id, 1, true);
    const none = await page.evaluate(() => !!window.__nowild);
    await ctx.close();
    if (none) return { id, verdict: 'NOWILD' };
  }
  if (opt.announce) return announceCheck(browser, base, id);
  if (opt.focus) return focusCheck(browser, base, id);
  if (opt.space) return spaceCheck(browser, base, id);
  if (opt.grow) return growCheck(browser, base, id);
  if (opt.slow) return slowCheck(browser, base, id);
  if (opt.money) return moneyCheck(browser, base, id);
  if (opt.listed) return listedCheck(browser, base, id);
  if (opt.break) return breakCheck(browser, base, id);
  if (opt.double) return doubleCheck(browser, base, id);
  if (opt.rotate) return rotateCheck(browser, base, id);
  if (opt.switch) return switchCheck(browser, base, id);
  if (opt.meddle) return meddleCheck(browser, base, id);
  if (opt.keys) return keysCheck(browser, base, id);
  if (opt.count) return countCheck(browser, base, id);
  if (opt.narrow) return narrowCheck(browser, base, id);
  if (opt.sound) return soundCheck(browser, base, id);
  if (OWN_CHECK[id]) return { id, verdict: 'OWN', note: `leaving is proved by ${OWN_CHECK[id]}` };
  let tried = 0;
  // the finished rounds of one seed that paid something, then leaving at each point of each; null when the seed never pays
  const attempt = async (seed) => {
    const rounds = [];
    for (const safe of [false, true]) {
      const d = await finishedRun(browser, base, id, seed, safe);
      if (opt.debug) console.log('debug', id, seed, safe, JSON.stringify(d));
      if (d.errors.length) return { id, verdict: 'ERROR', note: d.errors[0].slice(0, 160) };
      if (d.nobet) return { id, verdict: 'NOBET' };
      tried++;
      if (d.finished && d.end <= START - d.stake) { if (!d.decisions.length) break; continue; } // a losing round proves nothing
      if (!rounds.some((r) => r.decisions.join() === d.decisions.join())) rounds.push(d);
      if (!d.decisions.length) break; // nothing to choose: the two strategies are the same round
    }
    let ok = null;
    for (const d of rounds) {
      const r = await leaveAll(browser, base, id, seed, d);
      if (r.verdict !== 'OK') return { id, ...r };
      ok = r;
    }
    return ok && { id, ...ok };
  };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = await attempt(seed);
    if (r) return r;
  }
  // rare payers: play on in one page (each round reseeds, so a seed found here pays the same in a fresh one), then test that seed
  const seed = await findPayingSeed(browser, base, id);
  if (seed) { const r = await attempt(seed); if (r) return r; }
  return { id, verdict: 'NOWIN', note: `${tried} losing rounds and no paying seed up to 1500` };
}

async function findPayingSeed(browser, base, id) {
  const { ctx, page } = await open(browser, base, id, 1, true);
  const t0 = Date.now();
  try {
    for (let seed = SEEDS + 1; seed <= 1500 && Date.now() - t0 < 100000; seed++) {
      await page.evaluate(() => { window.__r0 = window.__lc.rounds(); window.__w0 = window.__lc.wagered(); window.__b0 = window.__lc.balance(); });
      if (!(await placeStake(page, id, seed))) return 0;
      let finished = false;
      for (let n = 0; n < 40 && !finished; n++) { await sleep(10); const r = await step(page, null, 8000, true); if (r.done) finished = true; else if (r.timeout) break; }
      if (!finished) return 0;
      if (await page.evaluate(() => window.__lc.balance() - window.__b0 + (window.__lc.wagered() - window.__w0) > 0)) return seed;
    }
    return 0;
  } finally { await ctx.close(); }
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  let ids = opt.ids ? String(opt.ids).split(',').filter(Boolean) : null;
  if (!ids) {
    const b = await chromium.launch();
    const page = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
    await b.close();
    if (!opt.boosts && !opt.money) ids = ids.filter((id) => !(id.endsWith('boost') && ids.includes(id.slice(0, -5))));
  }
  const queue = [...ids];
  const results = [];
  const log = (line) => { console.log(line); if (opt.report) fs.appendFileSync(String(opt.report), line + '\n'); };
  if (opt.report) fs.writeFileSync(String(opt.report), '');
  const worker = async () => {
    while (queue.length) {
      const id = queue.shift();
      const browser = await chromium.launch();
      let r;
      try {
        r = await Promise.race([check(browser, base, id), sleep(240000).then(() => ({ id, verdict: 'ERROR', note: 'timed out after 240 s' }))]);
      } catch (e) {
        r = { id, verdict: 'ERROR', note: e.message.split('\n')[0].slice(0, 160) };
      } finally { await browser.close().catch(() => {}); }
      results.push(r);
      log(`${r.verdict.padEnd(10)} ${r.id}${r.note ? '  ' + r.note : ''}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
  const tally = results.reduce((t, r) => ({ ...t, [r.verdict]: (t[r.verdict] || 0) + 1 }), {});
  log(`${results.length} routes: ${Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(', ')}`);
  log('DONE');
  server.close();
  server.closeAllConnections?.();
  process.exitCode = tally.SOUNDED || tally.LOST ||tally.ERROR || tally.WRONG || tally.SILENT || tally.OVERSTATED || tally.UNSTATED || tally.OFFTABLE || tally.MOVED || tally.STUCK || tally.TWICE || tally.OVERPAY || tally.SWITCHED || tally.OVERFLOW || tally.QUIET || tally.CHATTY || tally.DROPPED || tally.DEAF || tally.GROWS || tally.UNCOUNTED || ((opt.rotate || opt.switch || opt.meddle || opt.keys) && tally.DIFF) ? 1 : 0;
  setImmediate(() => process.exit());
});
