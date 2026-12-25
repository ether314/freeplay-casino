// The seats beside the tables (casino-cast-tables): js/seats.js and seatFor in js/cast.js. It serves the repo on a free port and checks:
//   - the seating plan: every game route has a host, neighbours down a family's list differ, a Boost differs from its base game,
//     all eight dealers and hosts are seated somewhere, and at most one in fifty pairs of neighbouring lobby tiles shares one;
//   - at 1440 and 1280 px, on a route of each family: the host is shown with a loaded picture, inside the window, over no control
//     and no part of the game's screen, and no control moved to make room;
//   - on those screens, scrolled in steps to the bottom, the host is never painted over a control of the sticky header;
//   - a won round shows the win pose, a lost one the lose pose, a push neither, and each goes back to rest;
//   - a next stake put down right after a round closes is not counted against that round, nor lost from its own;
//   - with two Plinko balls in flight each landing is judged by its own ball, and balls paid on leaving reach no later table;
//   - the win pose moves only when motion is allowed;
//   - at 320, 390 and 1024 px there is no room, so no host is shown, the page does not scroll sideways, and at 320 and 390 no
//     picture of the cast is fetched, before or after a stake;
//   - the lobby has no host.
// Usage: node tools/playtest/cast-seats.cjs      (needs Playwright with Chromium)
//   SEATS_GAMES=dice,slots | all   the routes for the desktop check (default: one or more of each family)
//   SEATS_SHARD=1/4                only that share of those routes, so that all of them fit in several shorter runs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const DEFAULT = 'blackjack,videopoker,dice,craps,roulette,wheel,slots,triple,plinko,mines,keno,whack';

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

async function plan() {
  const load = (f) => import(pathToFileURL(path.join(ROOT, 'js', f)).href);
  const { CAST, SEATS, seatFor, castById } = await load('cast.js');
  const { FAMILIES } = await load('families.js');
  const used = new Set();
  for (const [family, list] of Object.entries(FAMILIES)) {
    if (!SEATS[family]) { fail(`family ${family} has no seats`); continue; }
    if (castById(SEATS[family][0]).kind !== 'person') fail(`family ${family} is not led by a dealer or host`);
    list.forEach((id, i) => {
      const who = seatFor(id);
      if (!castById(who)) { fail(`${id}: no such host '${who}'`); return; }
      used.add(who);
      if (i && seatFor(list[i - 1]) === who) fail(`${list[i - 1]} and ${id} have the same host`);
      const boost = `${id}boost`;
      if (!id.endsWith('boost') && !list.includes(boost) && seatFor(boost) === who) fail(`${boost} has the same host as ${id}`);
    });
  }
  for (const c of CAST) if (c.kind === 'person' && !used.has(c.id)) fail(`${c.id} is never seated`);
  // the lobby's order, from the list js/main.js builds the tiles from
  const lobby = [...fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8').matchAll(/\{ id: '([a-z0-9]+)'/g)].map((m) => m[1]).filter(seatFor);
  const same = lobby.filter((id, i) => i && seatFor(id) === seatFor(lobby[i - 1])).length;
  console.log(`lobby order: ${same} of ${lobby.length - 1} neighbouring games share a host`);
  if (lobby.length < 400) fail(`only ${lobby.length} games read from js/main.js`);
  if (same > lobby.length / 50) fail(`${same} neighbouring lobby games share a host`);
  for (const route of ['', 'progress', 'arcade', 'nosuchgame']) if (seatFor(route) !== null) fail(`'${route}' has a host`);
  return seatFor;
}

// In the page: where the host is, and what it might be in the way of.
function look() {
  const card = document.querySelector('.cast-seat');
  if (!card || card.hidden || !card.offsetWidth) return null;
  const c = card.getBoundingClientRect();
  const img = card.querySelector('img');
  const over = [];
  const hit = (r) => r.width > 1 && r.height > 1 && r.left < c.right - 1 && r.right > c.left + 1 && r.top < c.bottom - 1 && r.bottom > c.top + 1;
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], canvas, main.view img, main.view svg')) {
    if (card.contains(el) || getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).pointerEvents === 'none') continue;
    if (hit(el.getBoundingClientRect())) over.push(name(el));
  }
  const screen = document.querySelector('main.view').firstElementChild.getBoundingClientRect();
  if (hit(screen)) over.push('the game screen');
  return {
    who: card.dataset.cast, pose: card.dataset.pose, src: img.getAttribute('src'), alt: img.alt, loaded: img.complete && img.naturalWidth > 0,
    left: c.left, right: c.right, page: document.documentElement.clientWidth, over, pointer: getComputedStyle(card).pointerEvents,
  };
}
const controls = () => [...document.querySelectorAll('main.view button, main.view input, main.view select, main.view a[href]')]
  .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round).join(','); }).join(';');

// Whether taking the host away moves a control. A screen can still be settling on a busy machine, so it is a move only when
// it happens on each of three tries.
async function movesControls(page) {
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(controls);
    const tag = await page.addStyleTag({ content: '.cast-seat { display: none !important }' });
    const without = await page.evaluate(controls);
    await tag.evaluate((el) => el.remove());
    if (without === before) return false;
    await page.waitForTimeout(500);
  }
  return true;
}

// In the page: scrolls in steps to the bottom and reports how often a header control and the host shared a spot, and which
// of those controls the host was painted over. The card takes no pointer, so it is given one while elementFromPoint looks.
async function underHeader() {
  const card = document.querySelector('.cast-seat');
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '.cast-seat, .cast-seat * { pointer-events: auto !important }';
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const max = document.documentElement.scrollHeight - innerHeight;
  let met = 0;
  const over = new Set();
  for (let y = 0; ; y = Math.min(y + 20, max)) {
    scrollTo({ top: y, behavior: 'instant' });
    await frame();
    const c = card.getBoundingClientRect();
    for (const el of document.querySelectorAll('.topbar button, .topbar a[href], .topbar input, .topbar select, .topbar [role="button"], .topbar .pill')) {
      const r = el.getBoundingClientRect();
      const left = Math.max(r.left, c.left);
      const right = Math.min(r.right, c.right);
      const top = Math.max(r.top, c.top);
      const bottom = Math.min(r.bottom, c.bottom);
      if (right - left <= 2 || bottom - top <= 2) continue;
      met++;
      if (card.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))) over.add(el.textContent.trim() || el.className);
    }
    if (y >= max) break;
  }
  style.remove();
  scrollTo({ top: 0, behavior: 'instant' });
  return { met, over: [...over] };
}

// js/seats.js places and poses the host on timers, which a busy machine runs many seconds late: wait for what is expected
// rather than a fixed time. When it never comes, the check after the wait says what was there instead.
const posed = (page, want) => page.waitForFunction((pose) => document.querySelector('.cast-seat')?.dataset.pose === pose, want,
  { polling: 50, timeout: 30000 }).catch(() => {});
const settles = (page, shown) => page.waitForFunction((want) => {
  const card = document.querySelector('.cast-seat');
  return !!card && !card.hidden === want;
}, shown, { polling: 100, timeout: 60000 }).then(() => true, () => false);

async function open(page, base, id) {
  await page.goto(`${base}#/${id}`);
  await page.waitForFunction(() => document.querySelector('main.view')?.firstElementChild?.querySelector('h1, button'), null, { timeout: 15000 });
  await page.waitForTimeout(700);
}

(async () => {
  const seatFor = await plan();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (width, height, motion = 'no-preference') => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: motion });
    page.on('pageerror', (e) => errors.push(e.message));
    return page;
  };
  let routes = (process.env.SEATS_GAMES || DEFAULT).split(',').filter(Boolean);
  const shown = [];
  const hidden = [];
  let met = 0; // times the scrolled host and a header control shared a spot

  for (const [width, height] of [[1440, 900], [1280, 800]]) {
    const page = await newPage(width, height);
    if (routes[0] === 'all') {
      await page.goto(base);
      await page.waitForSelector('a.tile');
      routes = await page.$$eval('a.tile', (all) => [...new Set(all.map((a) => a.getAttribute('href').slice(2)))]);
    }
    const [shard, shards] = (process.env.SEATS_SHARD || '1/1').split('/').map(Number);
    for (const id of routes.filter((_, i) => i % shards === shard - 1)) {
      await open(page, base, id);
      // a heavy screen may still be fetching its own pictures: wait for the host's before judging it
      await page.waitForFunction(() => { const i = document.querySelector('.cast-seat img'); return !i || (i.complete && i.naturalWidth > 0); }, null, { timeout: 10000 }).catch(() => {});
      const seat = await page.evaluate(look);
      if (!seat) { hidden.push(`${id}@${width}`); continue; }
      shown.push(`${id}@${width}`);
      const at = `${id} at ${width}`;
      if (seat.who !== seatFor(id)) fail(`${at}: seated ${seat.who}, the plan says ${seatFor(id)}`);
      if (!seat.loaded) fail(`${at}: the picture ${seat.src} did not load`);
      if (!seat.alt) fail(`${at}: no alt text`);
      if (seat.over.length) fail(`${at}: the host covers ${[...new Set(seat.over)].slice(0, 4).join(', ')}`);
      if (seat.left < 0 || seat.right > seat.page) fail(`${at}: the host leaves the window (${seat.left} to ${seat.right} of ${seat.page})`);
      if (seat.pointer !== 'none') fail(`${at}: the host takes the pointer`);
      if (await movesControls(page)) fail(`${at}: the host moved a control`);
      const header = await page.evaluate(underHeader);
      met += header.met;
      if (header.over.length) fail(`${at}: scrolled, the host is painted over the header's ${header.over.join(', ')}`);
    }
    await page.close();
  }
  if (!process.env.SEATS_GAMES && hidden.length) fail(`no host where there is room: ${hidden.join(' ')}`);
  if (!process.env.SEATS_GAMES && !process.env.SEATS_SHARD && !met) fail('scrolling never brought the host and a header control together');
  console.log(`header: the host and a header control shared a spot ${met} times while scrolling`);
  console.log(`desktop: a host on ${shown.length} screens, no room on ${hidden.length}${hidden.length ? `: ${hidden.slice(0, 40).join(' ')}` : ''}`);

  // the reaction, through the store every game settles its rounds with
  for (const motion of ['no-preference', 'reduce']) {
    const page = await newPage(1440, 900, motion);
    await open(page, base, 'dice');
    const round = (stake, back) => page.evaluate(async ([s, b]) => {
      const store = await import('./js/store.js');
      if (!store.placeBet(s)) throw new Error('bet refused');
      if (b) store.payout(b);
      store.finishRound();
    }, [stake, back]);
    for (const [label, back, want] of [['a won round', 300, 'win'], ['a lost round', 0, 'lose'], ['a push', 100, 'idle'], ['part of the stake back', 50, 'lose']]) {
      await round(100, back);
      if (want === 'idle') await page.waitForTimeout(1000); else await posed(page, want);
      const seat = await page.evaluate(look);
      if (!seat) { fail(`${label}: no host`); continue; }
      if (seat.pose !== want || !seat.src.includes(`-${want}-`)) fail(`${label}: pose ${seat.pose} (${seat.src}), expected ${want}`);
      const animation = await page.evaluate(() => getComputedStyle(document.querySelector('.cast-seat img')).animationName);
      if (motion === 'reduce' && animation !== 'none') fail(`${label}: the host moves under reduced motion (${animation})`);
      if (motion !== 'reduce' && want !== 'idle' && animation === 'none') fail(`${label}: the pose has no movement`);
      if (want !== 'idle') {
        await page.waitForTimeout(2900);
        await posed(page, 'idle');
        const after = await page.evaluate(look);
        if (after?.pose !== 'idle') fail(`${label}: still ${after?.pose} after 3 seconds`);
      }
    }
    await page.goto(`${base}#/`);
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(400);
    if (await page.locator('.cast-seat').count()) fail('the lobby has a host');
    await page.close();
  }

  // the next press comes quickly: the stake is down in the same turn as the close, or 20 ms after it
  for (const gap of [null, 20]) {
    const page = await newPage(1440, 900);
    await open(page, base, 'dice');
    const label = gap === null ? 'a stake in the same turn as the close' : `a stake ${gap} ms after the close`;
    // every pose the host takes is recorded, because the new stake may put it back to rest at once
    const record = async (play, want, never) => {
      await posed(page, 'idle');
      await page.evaluate(() => {
        const card = document.querySelector('.cast-seat');
        window.__poses = [];
        window.__watch?.disconnect();
        window.__watch = new MutationObserver(() => window.__poses.push(card.dataset.pose));
        window.__watch.observe(card, { attributeFilter: ['data-pose'] });
      });
      await page.evaluate(play, gap);
      await page.waitForFunction((pose) => window.__poses.includes(pose), want, { polling: 50, timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(300);
      const poses = await page.evaluate(() => window.__poses);
      if (!poses.includes(want) || poses.includes(never)) fail(`${label}: poses '${poses.join(' ')}', expected ${want} and never ${never}`);
    };
    // 100 staked, 150 back: a win, which the next stake of 100 must not turn into a loss
    await record(async (ms) => {
      const store = await import('./js/store.js');
      store.placeBet(100);
      store.payout(150);
      store.finishRound();
      if (ms === null) store.placeBet(100);
      else await new Promise((r) => setTimeout(() => r(store.placeBet(100)), ms));
    }, 'win', 'lose');
    // that stake is still down, and only 50 of it comes back: a loss
    await record(async () => {
      const store = await import('./js/store.js');
      store.payout(50);
      store.finishRound();
    }, 'lose', 'win');
    await page.close();
  }

  // two Plinko balls in flight: each bucket is chosen here, so the first ball wins (1.4x) and the second loses (0.3x)
  {
    const page = await newPage(1440, 900);
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      window.__draws = [];
      crypto.getRandomValues = (buf) => {
        if (buf instanceof Uint32Array && buf.length === 1 && window.__draws.length) { buf[0] = window.__draws.shift(); return buf; }
        return real(buf);
      };
    });
    await open(page, base, 'plinko');
    const drop = async (draw) => { // as many set bits as pegs to the right: the bucket
      await page.evaluate((d) => window.__draws.push(d), draw);
      await page.click('.plk-go');
    };
    await drop(0b11111);
    await page.waitForTimeout(1200);
    await drop(0b11111111);
    for (const [landed, want] of [[1, 'win'], [2, 'lose']]) {
      await page.waitForFunction((n) => document.querySelectorAll('.plk-chip').length >= n, landed, { timeout: 30000 });
      await posed(page, want);
      const chips = await page.locator('.plk-chip').allTextContents();
      const seat = await page.evaluate(look);
      if (chips.length !== landed) fail(`plinko: ${chips.length} balls landed where ${landed} was expected`);
      else if (seat?.pose !== want) fail(`plinko: pose ${seat?.pose} when ball ${landed} landed on ${chips[0]}, expected ${want}`);
    }
    // a ball paid because its screen is left says nothing about the next table's round
    await drop(0);
    await page.goto(`${base}#/dice`);
    await page.waitForFunction(() => document.querySelector('.cast-seat') && location.hash === '#/dice');
    await page.waitForTimeout(700);
    if ((await page.evaluate(look))?.pose !== 'idle') fail('the host reacts to a ball left behind on Plinko');
    await page.evaluate(async () => {
      const store = await import('./js/store.js');
      store.placeBet(100);
      store.finishRound();
    });
    await posed(page, 'lose');
    const seat = await page.evaluate(look);
    if (seat?.pose !== 'lose') fail(`a lost round after leaving Plinko shows ${seat?.pose}`);
    await page.close();
  }

  for (const width of [320, 390, 1024]) {
    const page = await newPage(width, 800);
    const fetched = [];
    page.on('request', (r) => { if (r.url().includes('/assets/cast/')) fetched.push(r.url().split('/').pop()); });
    for (const id of DEFAULT.split(',')) {
      await open(page, base, id);
      if (await page.evaluate(look)) fail(`${id} at ${width}: a host is shown where there is no room`);
      const wide = await page.evaluate(() => [...document.querySelectorAll('.cast-seat')].some((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth));
      if (wide) fail(`${id} at ${width}: the host widens the page`);
    }
    if (width < 700) {
      await open(page, base, 'dice');
      await page.evaluate(async () => {
        const store = await import('./js/store.js');
        store.placeBet(100);
        store.finishRound();
      });
      await page.waitForTimeout(1000);
      if (fetched.length) fail(`at ${width}: pictures fetched for a host nobody sees: ${[...new Set(fetched)].slice(0, 4).join(', ')}`);
    }
    await page.close();
  }

  // a window made narrow and wide again
  const page = await newPage(1440, 900);
  await open(page, base, 'blackjack');
  await page.setViewportSize({ width: 390, height: 800 });
  if (!(await settles(page, false))) fail('the host stays after the window is narrowed');
  await page.setViewportSize({ width: 1440, height: 900 });
  if (!(await settles(page, true))) fail('the host does not come back when the window is widened');
  await page.close();

  if (errors.length) fail(`page errors: ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  await browser.close();
  server.close();
  if (problems.length) {
    for (const p of problems) console.log(`FAIL ${p}`);
    console.log(`cast seats: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log('cast seats: OK');
})().catch((err) => {
  console.log(`FAIL ${err && err.stack ? err.stack.split('\n').slice(0, 4).join(' / ') : err}`);
  process.exit(1);
});
