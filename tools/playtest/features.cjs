// Plays the features lane for real in a headless browser: the five mini-games to the end, the Progress page, the daily
// bonus and challenge, achievements, level, settings, reset, touch input, blocked storage and phone width.
// Each scenario runs in its own browser context, several at once. The whole run takes about seven and a half minutes.
//
// Usage: node tools/playtest/features.cjs              run everything; exit 1 if any check fails
//        ONLY=whack,progress node tools/playtest/features.cjs    run only these scenarios
//        FEATURE_JOBS=6    scenarios at once (default 6)
//        FEATURE_PART=1/2  only the first of two halves (every second name); 2/2 is the other. For when the whole run no
//                          longer fits one command's time limit: the parts together run every scenario once.
//        BREAK=best        self-test: serve js/store.js with "save the best score" removed. The run must then FAIL,
//                          which proves these checks notice a broken store.
//        BREAK=layout      self-test: serve css/minigames.css without the landscape block and the board's own
//                          stacking layer. ONLY=landscape,cardontop must then FAIL.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const JOBS = Math.max(1, Number(process.env.FEATURE_JOBS) || 6);
const BREAK = process.env.BREAK || '';
const KEY = 'freeplay.v1';
const MINIGAMES = ['whack', 'stack', 'memory', 'reaction', 'catch'];
// XP per achievement id (kept in step with js/features/achievements.js; a mismatch fails the level check above).
const ACH_XP = { 'first-round': 10, 'first-win': 10, 'big-hit': 30, 'high-roller': 50, 'rounds-100': 25, 'rounds-1000': 100, 'time-1h': 25, 'time-10h': 100, 'daily-3': 15, 'daily-30': 75, 'level-5': 40, 'level-10': 100, 'arcade-10': 30, 'whack-30': 25, 'whack-100': 60, 'stack-10': 25, 'stack-25': 60, 'match-100': 40, 'reaction-500': 40, 'catch-150': 40, sampler: 50, 'variety-10': 50, 'chests-10': 50 };
const pad = (n) => String(n).padStart(2, '0');
// The app glues some words with no-break spaces and hyphens, so no line starts with a dot or ends on one word (the UI
// lane's widow fixes). These checks are about wording, so the text they read through a locator has them as plain ones.
const plain = (s) => (typeof s === 'string' ? s.replace(/\u00a0/g, ' ').replace(/\u2011/g, '-') : s);
function plainText(page) {
  const proto = Object.getPrototypeOf(page.locator('html'));
  if (proto.plainTextReads) return;
  proto.plainTextReads = true;
  for (const name of ['textContent', 'innerText']) {
    const read = proto[name];
    proto[name] = async function (...args) { return plain(await read.apply(this, args)); };
  }
  for (const name of ['allTextContents', 'allInnerTexts']) {
    const read = proto[name];
    proto[name] = async function (...args) { return (await read.apply(this, args)).map(plain); };
  }
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

// ---- helpers ------------------------------------------------------------------------------------
const weekly = () => import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'weekly.js')).href);
// Mini-games that are not today's pick. Today's pick pays 10 XP once a day on top, so a check that reads XP totals uses these.
async function plainGames(n) {
  const m = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pick = m.dailyPickId(today);
  return m.PICK_IDS.filter((id) => id !== pick).slice(0, n);
}
const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// The board ignores a pointer for 300 ms after Start (a double tap must not spend a turn), so these wait it out.
const START_GUARD = 320;
const start = async (page) => {
  await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
  await page.waitForTimeout(START_GUARD);
};
// The pad says "too early" for 700 ms only, which a busy machine can miss, so this records it from the start.
const watchEarly = (page) => page.evaluate(() => {
  window.__early = 0;
  const pad = document.querySelector('.qd-pad');
  new MutationObserver(() => { if (pad.classList.contains('early')) window.__early += 1; }).observe(pad, { attributes: true, attributeFilter: ['class'] });
});
const sawEarly = (page) => page.waitForFunction(() => window.__early > 0, null, { timeout: 4000 }).then(() => true, () => false);
const finished = (page, timeout) => page.waitForSelector('.mg-overlay:not([hidden]) h3', { timeout });
const overlayText = async (page) => (await page.locator('.mg-overlay p').first().textContent()) || '';
async function open(page, base, hash) { await page.goto(base + hash, { waitUntil: 'load' }); await page.waitForTimeout(400); }
async function rollDice(page, base) {
  await open(page, base, '#/dice');
  await page.locator('.chip.c500').first().click({ timeout: 5000 }).catch(() => {});
  await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
  await page.waitForTimeout(1500);
}
async function toastsFor(page, ms) {
  const seen = [];
  for (let waited = 0; waited < ms; waited += 200) {
    for (const t of await page.locator('.toast').allTextContents()) if (!seen.includes(t)) seen.push(t);
    await page.waitForTimeout(200);
  }
  return seen;
}
async function playQuickDraw(page) {
  for (let round = 0; round < 5; round++) {
    await page.waitForSelector('.qd-pad.go', { timeout: 8000 });
    await page.waitForTimeout(150); // a tap under 100 ms counts as early
    await page.locator('.qd-pad').click({ force: true });
    await page.waitForTimeout(950);
  }
  await finished(page, 5000);
}
async function solvePairs(page, tap) {
  const srcs = await page.locator('.gp-card .gp-front img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  const groups = {};
  srcs.forEach((s, i) => (groups[s] = groups[s] || []).push(i));
  const cards = page.locator('.gp-card');
  for (const [a, b] of Object.values(groups)) {
    await (tap ? cards.nth(a).tap({ force: true }) : cards.nth(a).click({ force: true }));
    await (tap ? cards.nth(b).tap({ force: true }) : cards.nth(b).click({ force: true }));
    await page.waitForTimeout(550);
  }
  await finished(page, 6000);
}

// Records every "+N XP" pop and toast from now on (both leave after a second or three, sooner than a loaded machine may look).
const watchRewards = (page) => page.evaluate(() => {
  window.__sfxLog = [];
  window.__pops = [];
  window.__toasts = [];
  window.__rewardWatch?.disconnect();
  window.__rewardWatch = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) {
      if (n.classList?.contains('pg-pop')) window.__pops.push(n.textContent);
      if (n.classList?.contains('toast')) window.__toasts.push(n.textContent.replace(/\u00a0/g, ' '));
    }
  });
  window.__rewardWatch.observe(document.body, { childList: true, subtree: true });
});
const rewardsSeen = (page) => page.evaluate(() => ({ pops: window.__pops, toasts: window.__toasts, sound: window.__sfxLog.some((e) => e.name === 'coin') }));
const toastBoxes = (page) => page.evaluate(() => [...document.querySelectorAll('.toast')].map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent.slice(0, 24), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; }));
const apart = (list) => list.every((a, i) => list.slice(i + 1).every((b) => a.y + a.h <= b.y || b.y + b.h <= a.y || a.x + a.w <= b.x || b.x + b.w <= a.x));
// Another tab of a context's browser: it shares the save. `init` runs in that tab only, before the app loads.
async function newTab(t, ctx, hash, errors, init) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  if (init) await p.addInitScript(init);
  await open(p, t.base, hash);
  return p;
}
// A tab the browser holds back: no storage event and no once-a-second tick reaches the app.
const HELD = () => {
  const add = window.addEventListener.bind(window);
  window.addEventListener = (type, ...rest) => { if (type !== 'storage') add(type, ...rest); };
  const every = window.setInterval.bind(window);
  window.setInterval = (fn, ms, ...rest) => (ms === 1000 ? 0 : every(fn, ms, ...rest));
};
// Writes fields over the save from a tab that does not run the app (a stylesheet is on the same origin).
const writeSave = (writer, fields) => writer.evaluate(([k, f]) => {
  const s = JSON.parse(localStorage.getItem(k) || '{}');
  for (const [key, v] of Object.entries(f)) s[key] = v && typeof v === 'object' && !Array.isArray(v) ? { ...s[key], ...v } : v;
  localStorage.setItem(k, JSON.stringify(s));
}, [KEY, fields]);

const ACH_NAME = { 'first-round': 'First round', 'first-win': 'Winner', 'big-hit': 'Big hit', 'high-roller': 'High roller', 'rounds-100': 'Regular' };
// ---- scenarios: each gets t = { base, page(opts), check(name, ok, detail) } ------------------------
async function cardsAt(t, size) {
  // A real finished round of every mini-game: the whole card shows without scrolling inside it, at 320 by 568 and held sideways.
  const sizes = process.env.CARD_SIZES ? JSON.parse(process.env.CARD_SIZES) : [size];
  // records on each, so the start cards carry their longest words
  const bests = { dig: 90, lockpick: 80, strike: 120, echo: 140, memory: 100, stack: 30, reaction: 400, catch: 500, whack: 300 };
  const enter = async (page, sel) => page.locator(sel).press('Enter');
  const play = {
    dig: async (p) => { for (let i = 0; i < 25 && !(await p.locator('.gd-cell').nth(i).isDisabled()); i++) await p.locator('.gd-cell').nth(i).press('Enter'); },
    lockpick: async (p) => { for (let i = 0; i < 10 && !(await p.locator('.lp-try').isDisabled()); i++) await enter(p, '.lp-try'); },
    strike: async (p) => { for (let i = 0; i < 5; i++) { await p.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 6000 }); await enter(p, '.hs-gauge'); } },
    echo: async (p) => { await p.waitForFunction(() => /your turn/.test(document.querySelector('.ge-status').textContent), null, { timeout: 8000 }); await p.locator('.ge-pad').nth(1).click(); },
    memory: async (p) => solvePairs(p, false),
    stack: async (p) => { for (let i = 0; i < 60 && !(await p.locator('.mg-overlay:not([hidden])').count()); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(500); } },
    reaction: async (p) => { for (let i = 0; i < 5; i++) { await p.waitForSelector('.qd-pad.go', { timeout: 12000 }); await p.waitForTimeout(120); await enter(p, '.qd-pad'); } },
    catch: async () => {},
    whack: async () => {},
  };
  for (const [w, ht] of sizes) for (const [id, go] of Object.entries(play)) {
    const page = await t.page({ seed: { arcade: { best: { [id]: bests[id] }, plays: 1, counts: { [id]: 1 }, recent: { [id]: [bests[id]] } }, stats: { digFull: 12, quickest: 150 } } });
    await page.setViewportSize({ width: w, height: ht });
    await page.addInitScript((id) => { if (id === 'echo') Math.random = () => 0; }, id);
    await open(page, t.base, '#/' + id);
    // the start card first, with the best it names
    const opening = await page.locator('.mg-overlay').evaluate((o) => o.scrollHeight - o.clientHeight);
    t.check(`${id} at ${w} by ${ht}: the whole start card shows`, opening <= 1, `${opening} px over`);
    await page.mouse.move(0, 0);
    // what the round asks the network for: a dropped connection mid-round would lose it
    await page.waitForLoadState('networkidle').catch(() => {});
    if (ht > w) {
      // only a perfect round or a new star throws the coins, so look for them rather than wait for such a round
      const have = await page.evaluate(() => ['coin-silver', 'bar', 'hoard'].filter((n) => performance.getEntriesByType('resource').some((e) => e.name.endsWith(`/bullion/${n}.webp`))));
      t.check(`${id}: the coins a great round throws are there before it starts`, have.length === 3, have.join(', '));
    }
    // the round begins at Start, which opens once the game's skin and pictures are in
    await page.waitForFunction(() => { const b = document.querySelector('.mg-overlay .btn-primary'); return b && !b.disabled; }, null, { timeout: 15000 });
    const asked = [];
    page.on('request', (r) => asked.push(new URL(r.url()).pathname));
    const began = await page.evaluate(() => Math.round(performance.now()));
    await start(page);
    await go(page);
    await finished(page, 45000);
    if (ht > w) {
      // on a failure: who asked for it and when, against the press of Start
      const why = asked.length ? await page.evaluate((paths) => JSON.stringify(performance.getEntriesByType('resource').filter((e) => paths.includes(new URL(e.name).pathname)).map((e) => [e.initiatorType, Math.round(e.startTime), Math.round(e.responseEnd), e.transferSize])), asked) : '';
      t.check(`${id}: the round asks the network for nothing`, asked.length === 0, `${[...new Set(asked)].slice(0, 6).join(', ')} started ${began} ${why}`);
    }
    const fit = await page.locator('.mg-overlay').evaluate((o) => {
      const shown = [...o.children].filter((c) => c.getClientRects().length);
      const used = shown.at(-1).getBoundingClientRect().bottom - shown[0].getBoundingClientRect().top;
      return { over: o.scrollHeight - o.clientHeight, wide: document.documentElement.scrollWidth - innerWidth, spare: Math.round(o.clientHeight - used) };
    });
    t.check(`${id} at ${w} by ${ht}: the whole result card shows`, fit.over <= 1 && fit.wide <= 0, JSON.stringify(fit));
    // today's pick adds a line to one game's card a day: there is room for it
    t.check(`${id} at ${w} by ${ht}: with room for the pick's line`, fit.spare >= 20, JSON.stringify(fit));
    if (process.env.SHOTS) await page.locator('.mg-stage').screenshot({ path: `${process.env.SHOTS}/card-${id}-${w}.png` });
    await page.context().close();
  }
}

// Words cut off by their own box, or past the screen's edge, on the open screen.
const clippedWords = (page) => page.evaluate(() => {
  const bad = [];
  const scroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const e of document.querySelectorAll('.view *')) {
    if (e.closest('.sr-only, .sr, [aria-hidden="true"]') || !e.getClientRects().length) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(e);
    const cut = (cs.overflowX !== 'visible' && !/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) || (cs.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 2);
    const range = document.createRange(); range.selectNodeContents(e);
    const out = !scroller(e) && [...range.getClientRects()].some((r) => r.right > innerWidth + 1 || r.left < -1);
    if (cut || out) bad.push(`${e.className || e.tagName}: ${e.textContent.trim().slice(0, 30)}`);
  }
  return { bad: [...new Set(bad)].slice(0, 8), wide: document.documentElement.scrollWidth - innerWidth };
});

const scenarios = {
  async lobby(t) {
    const page = await t.page();
    await open(page, t.base, '#/');
    t.check('progress card on the lobby', (await page.locator('.pg-card').count()) === 1);
    t.check('card shows level 1', ((await page.locator('.pg-level').textContent()) || '').includes('Level 1'));
    t.check('card names the next achievement', /^Next: First round\./.test((await page.locator('.pg-next').textContent()) || ''));
    for (const id of MINIGAMES) {
      const badge = await page.locator(`a.tile[href="#/${id}"] .badge`).first().textContent().catch(() => null);
      t.check(`${id} tile has the FREE PLAY badge`, badge === 'FREE PLAY', String(badge));
    }
  },

  async whack(t) {
    const page = await t.page();
    await open(page, t.base, '#/whack');
    await start(page);
    const began = Date.now();
    while (Date.now() - began < 34000) {
      const up = page.locator('.wg-hole.up');
      for (let i = 0, n = await up.count(); i < n; i++) await up.nth(i).click({ timeout: 300, force: true }).catch(() => {});
      await page.waitForTimeout(80);
      if (await page.locator('.mg-overlay:not([hidden]) h3', { hasText: /Time!|New best|First score/ }).count()) break;
    }
    const text = await overlayText(page);
    const score = Number((text.match(/scored (\d+)/) || [])[1] ?? -1);
    t.check('round ends with a score', score >= 0, text);
    const st = await state(page);
    t.check('best score saved', st.arcade.best.whack === score && score > 0, JSON.stringify(st.arcade.best));
    t.check('pays XP, not tokens', st.xp > 0 && st.balance === 10000, `xp=${st.xp} balance=${st.balance}`);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === String(score));
  },

  async stack(t) {
    const page = await t.page();
    await open(page, t.base, '#/stack');
    await start(page);
    let fell = false;
    for (let i = 0; i < 150 && !fell; i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(240);
      fell = (await page.locator('.mg-overlay:not([hidden]) h3').count()) > 0;
    }
    const text = await overlayText(page);
    const score = Number((text.match(/stacked (\d+)/) || [])[1] ?? -1);
    t.check('tower ends with a score', fell && score >= 0, text);
    const st = await state(page);
    t.check('best score saved', st.arcade.best.stack === score, JSON.stringify(st.arcade.best));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === `${st.arcade.best.stack} ${st.arcade.best.stack === 1 ? 'slab' : 'slabs'}`);
  },

  async memory(t) {
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    await page.waitForTimeout(200);
    t.check('sixteen cards dealt', (await page.locator('.gp-card').count()) === 16);
    await solvePairs(page, false);
    const text = await overlayText(page);
    t.check('perfect run: 8 attempts, 120 points', /in 8 attempts: 120 points/.test(text), text);
    const st = await state(page);
    t.check('best 120 saved', st.arcade.best.memory === 120, JSON.stringify(st.arcade.best));
    t.check('Sharp eyes unlocked', !!st.achievements['match-100']);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === '120 of 120');
  },

  async reaction(t) {
    const page = await t.page();
    await open(page, t.base, '#/reaction');
    await start(page);
    await page.waitForTimeout(150);
    await watchEarly(page);
    await page.locator('.qd-pad').click({ force: true });
    t.check('an early tap restarts the round', await sawEarly(page));
    // A tap the instant the light turns green was on its way before it: the round starts again and is not timed.
    await page.evaluate(() => {
      const pad = document.querySelector('.qd-pad');
      const seen = new MutationObserver(() => {
        if (!pad.classList.contains('go')) return;
        seen.disconnect();
        pad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        window.__anticipated = pad.className;
      });
      seen.observe(pad, { attributes: true, attributeFilter: ['class'] });
    });
    await page.waitForFunction(() => window.__anticipated, null, { polling: 100, timeout: 15000 });
    const early = { pad: await page.evaluate(() => window.__anticipated), taps: (await state(page))?.stats.taps || 0 };
    t.check('a tap the instant the light turns green counts as early, and is not timed', early.pad === 'qd-pad early' && early.taps === 0, JSON.stringify(early));
    await page.waitForTimeout(1000);
    await playQuickDraw(page);
    const text = await overlayText(page);
    t.check('five rounds give an average and points', /Average \d+ ms over 5 rounds: \d+ points/.test(text), text);
    const bars = await page.locator('.qd-bars span').evaluateAll((els) => els.map((e) => ({ ms: Number(e.textContent), h: e.querySelector('i').getBoundingClientRect().height, quick: e.classList.contains('quick') })));
    const least = Math.min(...bars.map((b) => b.ms));
    t.check('the card draws the five times, the quickest marked', bars.length === 5 && bars.every((b) => b.quick === (b.ms === least)) && bars.every((a) => bars.every((b) => a.ms <= b.ms ? a.h <= b.h + 0.5 : true)), JSON.stringify(bars));
    const st = await state(page);
    t.check('best saved and counted once', typeof st.arcade.best.reaction === 'number' && st.arcade.counts.reaction === 1, JSON.stringify(st.arcade));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    const best = st.arcade.best.reaction; // 0 on a machine too busy to tap within 600 ms
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === (best ? `${best} (about ${600 - best} ms)` : '0'));
  },

  async catch(t) {
    const page = await t.page();
    await open(page, t.base, '#/catch');
    await start(page);
    await page.waitForTimeout(150);
    t.check('starts with three lives in the Time stat', ((await page.locator('.mg-time').textContent()) || '').trim() === '3 lives', await page.locator('.mg-time').textContent());
    t.check('the board has no separate lives box', (await page.locator('.gc-lives-box').count()) === 0);
    const before = await page.locator('.gc-basket').evaluate((e) => e.style.transform);
    // Hold the key until the basket has moved (frames can be throttled when many pages run at once), up to three seconds.
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction((b) => document.querySelector('.gc-basket').style.transform !== b, before, { timeout: 3000 }).catch(() => {});
    await page.keyboard.up('ArrowLeft');
    t.check('arrow keys move the basket', before !== (await page.locator('.gc-basket').evaluate((e) => e.style.transform)));
    const box = await page.locator('.gc-field').boundingBox();
    for (let i = 0; i < 70; i++) { // follow the lowest gem with the pointer for a few seconds
      const target = await page.locator('.gc-item:not(.bomb)').evaluateAll((els) => {
        const v = els.map((e) => { const m = e.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/); return m ? { x: +m[1], y: +m[2] } : null; }).filter(Boolean);
        v.sort((a, b) => b.y - a.y);
        return v[0] || null;
      });
      if (target) await page.mouse.move(box.x + target.x + 14, box.y + box.height - 40);
      await page.waitForTimeout(60);
    }
    await page.mouse.move(box.x, box.y + box.height - 40); // park the basket; the lives drain and the round ends
    // Sample the Time stat while the lives drain: a missed gem steps it down through "2 lives" to "1 life".
    const seen = new Set();
    for (let k = 0; k < 400; k++) {
      seen.add(((await page.locator('.mg-time').textContent().catch(() => '')) || '').trim());
      if ((await page.locator('.mg-overlay:not([hidden]) h3').count()) > 0) break;
      await page.waitForTimeout(150);
    }
    // Sampling can skip a frame, so any step down from three lives (to two or one) is enough.
    // Sampling can start after the lives have already dropped (the parked basket loses them quickly), so only the format is
    // required here: every reading is a count of lives. The start count is checked elsewhere in this scenario.
    t.check('the Time stat reads a count of lives while they drain', [...seen].some((x) => /^\d+ li(fe|ves)$/.test(x)), JSON.stringify([...seen]));
    await finished(page, 60000);
    const text = await overlayText(page);
    const score = Number((text.match(/caught (\d+) points/) || [])[1] ?? -1);
    t.check('catching scores points', score > 0, text);
    const st = await state(page);
    t.check('best saved, XP not tokens', st.arcade.best.catch === score && st.balance === 10000 && st.xp > 0, JSON.stringify(st.arcade.best));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === String(score));
  },

  async progress(t) {
    const now = Date.now();
    const page = await t.page({ seed: {
      arcade: { best: { whack: 42 }, plays: 4, counts: { whack: 4 } },
      games: { dice: { rounds: 3, wagered: 1500, won: 990, biggest: 990 }, slots: { rounds: 9, wagered: 900, won: 0, biggest: 0 } },
      history: [{ t: now - 3000, k: 'claim', g: null, a: 500, b: 10000 }, { t: now - 2000, k: 'win', g: 'dice', a: 990, b: 10490 }, { t: now - 1000, k: 'bet', g: 'dice', a: 500, b: 9990 }],
    } });
    await open(page, t.base, '#/progress');
    t.check('page renders', (await page.locator('.pg-page').count()) === 1);
    t.check('achievement count shown', /of \d+/.test((await page.locator('.pg-h3', { hasText: 'Achievements' }).textContent()) || ''));
    const games = (await page.locator('.pg-games tbody tr').allTextContents()).map((r) => r.replace(/\s+/g, ' '));
    t.check('Your games lists the most played first', games.length === 2 && /^Gem Rush\s*9/.test(games[0]), JSON.stringify(games));
    // the currency sign is whatever the lobby uses (it has changed before), so match the numbers, not the symbol
    t.check('Your games shows net and biggest win', /Dice Roll\s*3\s*−\S*5\.10\s*\S*9\.90/.test(games[1] || ''), games[1]);
    const bests = await page.locator('.pg-bests tbody tr').allTextContents();
    t.check('arcade bests show the seeded best and plays', bests.some((r) => /Whack-a-Gem\s*42 points\s*4/.test(r.replace(/\s+/g, ' '))), JSON.stringify(bests));
    t.check('unplayed game says Not played', bests.some((r) => /Gem Pairs.*Not played/.test(r)));
    const rows = () => page.locator('.pg-history tbody tr td:nth-child(2)').allTextContents();
    t.check('history shows all three moves', (await rows()).length === 3);
    for (const [label, want] of [['Wins', 'Won'], ['Bets', 'Bet'], ['Tokens added', 'Tokens added']]) {
      await page.locator('.pg-filter', { hasText: label }).click();
      await page.waitForTimeout(100);
      const got = (await rows()).map((x) => x.trim());
      t.check(`filter ${label} keeps only its moves`, got.length === 1 && got[0] === want, JSON.stringify(got));
    }
  },

  async pergame(t) {
    const page = await t.page();
    await rollDice(page, t.base);
    await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
    await page.waitForTimeout(1500);
    const st = await state(page);
    const sum = (kind) => st.history.filter((e) => e.k === kind && e.g === 'dice').reduce((a, e) => a + e.a, 0);
    const g = (st.games && st.games.dice) || {};
    t.check('two Dice Roll rounds are counted', g.rounds === 2, JSON.stringify(g));
    t.check('wagered and won match the chip history', g.wagered === sum('bet') && g.won === sum('win') && g.wagered > 0, JSON.stringify({ g, bet: sum('bet'), win: sum('win') }));
    t.check('the lifetime totals agree', st.stats.rounds === 2 && st.stats.wagered === g.wagered, JSON.stringify(st.stats));
    await open(page, t.base, '#/progress');
    const row = () => page.locator('.pg-games tbody tr').allTextContents().then((rows) => (rows.find((r) => /Dice Roll/.test(r)) || '').replace(/\s+/g, ' '));
    t.check('Your games shows Dice Roll with 2 rounds', /Dice Roll\s*2\b/.test(await row()), await row());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('the row survives a reload', /Dice Roll\s*2\b/.test(await row()), await row());
    await open(page, t.base, '#/whack');
    await start(page);
    await page.waitForTimeout(300);
    t.check('mini-games are not tallied as table games', !('whack' in ((await state(page)).games || {})));
  },

  async plinkoballs(t) {
    // Plinko closes each ball's round with that ball's stake: three balls in the air that each pay 1.4x are three wins of
    // the 0.4x each one made, not two wins of the whole payout.
    const page = await t.page();
    await page.addInitScript(() => { // every draw is 31: five pegs to the right of 16, the 1.4x bucket at medium risk
      const real = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (buf instanceof Uint32Array && buf.length === 1) { buf[0] = 31; return buf; } return real(buf); };
    });
    await open(page, t.base, '#/plinko');
    const airborne = await page.evaluate(async (k) => {
      for (let i = 0; i < 3; i++) {
        document.querySelector('.plk-go').click();
        await new Promise((r) => setTimeout(r, 120));
      }
      return JSON.parse(localStorage.getItem(k)).stats.rounds;
    }, KEY);
    t.check('three balls are in the air at once', airborne === 0, `${airborne} already landed`);
    await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).stats.rounds === 3, KEY, { polling: 200, timeout: 40000 });
    const st = await state(page);
    t.check('each ball is a win of its own profit', st.stats.wins === 3 && st.stats.biggestWin === 200 && st.week.payouts === 3, JSON.stringify({ wins: st.stats.wins, biggest: st.stats.biggestWin, week: st.week.payouts, won: st.stats.won }));
  },

  async daydigest(t) {
    // Seeded history across two local days. Today: two bets and no win. Yesterday: a bet, a win and a daily top-up.
    const noon = (daysAgo) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - daysAgo); return d.getTime(); };
    const page = await t.page({ seed: { history: [
      { t: noon(1), k: 'claim', g: null, a: 500, b: 10500 },
      { t: noon(1), k: 'bet', g: 'dice', a: 500, b: 10000 },
      { t: noon(1) + 1000, k: 'win', g: 'dice', a: 990, b: 10990 },
      { t: noon(0), k: 'bet', g: 'dice', a: 1000, b: 9990 },
      { t: noon(0) + 1000, k: 'bet', g: 'dice', a: 500, b: 9490 },
    ] } });
    await open(page, t.base, '#/progress');
    const cents = (cell) => { const v = cell.replace(/[^\d.\u2212+-]/g, '').replace('\u2212', '-'); return Math.round(parseFloat(v || '0') * 100); };
    const rows = await page.locator('.pg-days tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent)));
    t.check('one row per day', rows.length === 2, JSON.stringify(rows));
    const [today, yesterday] = rows;
    t.check('today: 1500 wagered, nothing won, net -1500', today && cents(today[1]) === 1500 && cents(today[2]) === 0 && cents(today[3]) === -1500, JSON.stringify(today));
    t.check('yesterday: 500 wagered, 990 won, net +490, 500 added', yesterday && cents(yesterday[1]) === 500 && cents(yesterday[2]) === 990 && cents(yesterday[3]) === 490 && cents(yesterday[4]) === 500, JSON.stringify(yesterday));
    t.check('newest day first', rows[0] && rows[0][0] !== rows[1][0]);
  },

  async daypartial(t) {
    // A full ledger: 230 moves, 30 of them dropped by the 200-move cap, spread over about six days ending now. The oldest
    // day that is still kept may be missing its earlier moves, so its row hedges and a note sits under the table.
    const PARTIAL = /\(may be partial\)/;
    const now = Date.now();
    const full = Array.from({ length: 230 }, (_, i) => ({ t: now - (230 - i) * 40 * 60000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 10000 }));
    let page = await t.page({ seed: { history: full } });
    await open(page, t.base, '#/progress');
    let labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('full ledger: the oldest kept day is marked partial', labels.length > 1 && PARTIAL.test(labels[labels.length - 1]) && labels.slice(0, -1).every((l) => !PARTIAL.test(l)), JSON.stringify(labels));
    t.check('full ledger: a note says the oldest day is partly kept', /only the last 200 moves/.test((await page.locator('.pg-days-partial').textContent().catch(() => '')) || ''));
    // A short ledger drops nothing, so no day is marked.
    const short = Array.from({ length: 60 }, (_, i) => ({ t: now - (60 - i) * 40 * 60000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 10000 }));
    page = await t.page({ seed: { history: short } });
    await open(page, t.base, '#/progress');
    labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('short ledger: no day is marked partial', labels.length > 0 && labels.every((l) => !PARTIAL.test(l)), JSON.stringify(labels));
    t.check('short ledger: no partial note', (await page.locator('.pg-days-partial').count()) === 0);
    // Exactly 200 moves from a save that has the flag and dropped nothing: no day is marked.
    const exact = Array.from({ length: 200 }, (_, i) => ({ t: now - (200 - i) * 40 * 60000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 10000 }));
    page = await t.page({ seed: { history: exact, historyCut: false } });
    await open(page, t.base, '#/progress');
    labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('exact 200 moves, none dropped: no day is marked partial', labels.length > 0 && labels.every((l) => !PARTIAL.test(l)), JSON.stringify(labels));
    t.check('exact 200 moves, none dropped: no partial note', (await page.locator('.pg-days-partial').count()) === 0);
    // A save from before the flag was kept (no boolean): a full ledger may have dropped moves, so the oldest day is marked.
    page = await t.page({ seed: { history: exact } });
    await open(page, t.base, '#/progress');
    labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('legacy save with 200 moves and no flag: the oldest kept day is marked partial', labels.length > 1 && PARTIAL.test(labels[labels.length - 1]), JSON.stringify(labels));
    // The same 200 moves after the cap has dropped some (the saved flag says so): the oldest day is marked again.
    page = await t.page({ seed: { history: exact, historyCut: true } });
    await open(page, t.base, '#/progress');
    labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('200 moves after a drop: the oldest kept day is marked partial', labels.length > 1 && PARTIAL.test(labels[labels.length - 1]), JSON.stringify(labels));
    // The live path: a save at exactly 200 with the flag false, then one real dice round through the UI. The cap drops
    // moves in log(), which sets the flag; after a reload the oldest kept day must be marked.
    page = await t.page({ seed: { history: exact, historyCut: false } });
    await rollDice(page, t.base);
    await open(page, t.base, '#/progress');
    labels = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('one round past the cap (live path): the oldest kept day is marked partial', labels.length > 1 && PARTIAL.test(labels[labels.length - 1]), JSON.stringify(labels));
    t.check('one round past the cap (live path): the partial note shows', /only the last 200 moves/.test((await page.locator('.pg-days-partial').textContent().catch(() => '')) || ''));
  },

  async storehardening(t) {
    // 1. Truncated JSON: the lobby still renders, with a fresh wallet and no error.
    let page = await t.page({ rawSeed: true, seed: '{"balance":500,"xp":' });
    await open(page, t.base, '#/');
    await page.waitForFunction(() => (document.querySelector('.bal-num')?.textContent || '').includes('100.00'), null, { timeout: 4000 }).catch(() => {});
    t.check('truncated save: lobby renders with a fresh wallet', (await page.locator('.pg-card').count()) === 1 && (await page.locator('.bal-num').textContent()).includes('100.00'), await page.locator('.bal-num').textContent());

    // 2. Wrong types next to a valid field: the valid field is kept, the bad ones fall back to their defaults.
    page = await t.page({ seed: { balance: 'lots', xp: 40, roundCap: 5, stats: 'x', history: 'nope', settings: 5, achievements: [1, 2], arcade: null, games: 'no', day: 'Tuesday' } });
    await open(page, t.base, '#/');
    await page.waitForFunction(() => (document.querySelector('.bal-num')?.textContent || '').includes('100.00'), null, { timeout: 4000 }).catch(() => {});
    t.check('bad balance falls back to the default wallet', (await page.locator('.bal-num').textContent()).includes('100.00'), await page.locator('.bal-num').textContent());
    t.check('valid XP is kept (level 2 at 40 XP)', ((await page.locator('.pg-level').textContent()) || '').includes('Level 2'));
    await open(page, t.base, '#/progress');
    t.check('progress renders from a damaged save', (await page.locator('.pg-page').count()) === 1);

    // 3. An oversized history: only the newest 200 entries are kept and shown, and the page stays responsive.
    const now = Date.now();
    const big = Array.from({ length: 5000 }, (_, i) => ({ t: now - (5000 - i) * 1000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 10000 }));
    page = await t.page({ seed: { history: big } });
    const began = Date.now();
    await open(page, t.base, '#/progress');
    t.check('oversized history renders quickly', Date.now() - began < 8000, `${Date.now() - began}ms`);
    t.check('only the newest 200 moves are kept', (await page.locator('.pg-history tbody tr').count()) === 40 && /The last 200 moves/.test((await page.locator('.pg-page').textContent()) || ''));
  },

  async leveltitles(t) {
    // Each band's first and last levels, seeded directly by XP (25 × (L−1)² is the XP that starts level L).
    const cases = [[0, 'Level 1 · Newcomer'], [100, 'Level 3 · Regular'], [400, 'Level 5 · Floor hand'], [1225, 'Level 8 · Table veteran'], [2025, 'Level 10 · Floor boss'], [1600, 'Level 9 · Table veteran']];
    for (const [xp, want] of cases) {
      const page = await t.page({ seed: { xp } });
      await open(page, t.base, '#/');
      const got = ((await page.locator('.pg-level').textContent()) || '').trim();
      t.check(`${xp} XP shows "${want}" on the lobby card`, got === want, got);
      if (xp === 2025) {
        await open(page, t.base, '#/progress');
        t.check('the Progress page shows the same title', (await page.locator('.pg-title').textContent()) === 'Floor boss');
      }
    }
  },

  async weekly(t) {
    // 1. The selection is deterministic and always three different challenges, across many weeks.
    let page = await t.page();
    await open(page, t.base, '#/');
    const sel = await page.evaluate(async () => {
      const m = await import('/js/features/weekly.js');
      const weeks = [];
      for (let i = 0; i < 60; i++) {
        const monday = m.weekStart(new Date(2026, 0, 5 + i * 7));
        weeks.push({ monday, a: m.challengesFor(monday).map((c) => c.id), b: m.challengesFor(monday).map((c) => c.id) });
      }
      return {
        wedIsMonday: m.weekStart(new Date(2026, 0, 7)) === '2026-01-05',
        sundayIsPrevMonday: m.weekStart(new Date(2026, 0, 11)) === '2026-01-05',
        weeks,
      };
    });
    t.check('a Wednesday and a Sunday belong to the Monday before them', sel.wedIsMonday && sel.sundayIsPrevMonday);
    t.check('the same week always gives the same three', sel.weeks.every((w) => JSON.stringify(w.a) === JSON.stringify(w.b)));
    t.check('three different challenges every week, for 60 weeks', sel.weeks.every((w) => new Set(w.a).size === 3));
    const seen = new Set(sel.weeks.flatMap((w) => w.a));
    const poolSize = (await weekly()).WEEKLY_POOL.length;
    t.check('every challenge in the pool comes up within 60 weeks', seen.size === poolSize, `${seen.size} of ${poolSize}`);

    // 2. Reaching a goal lets you claim once: the XP is added once, the button stays claimed, and it survives a reload.
    const W = await weekly();
    page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 60, payouts: 0, wagered: 0, claimed: [] } } });
    await open(page, t.base, '#/progress');
    const rounds = W.challengesFor(W.weekStart()).filter((c) => c.key === 'rounds');
    t.check('this week has a rounds challenge to test with', rounds.length >= 1, JSON.stringify(rounds));
    const c = rounds[0];
    const row = page.locator(`.pg-weekly-row[data-id="${c.id}"]`);
    t.check('a met goal shows an enabled claim', !(await row.locator('button').isDisabled()), await row.textContent());
    const before = (await state(page)).xp ?? 0; // nothing is saved until the first change, so XP may be missing
    await row.locator('button').click();
    await page.waitForTimeout(200);
    const after = await state(page);
    t.check('claim adds exactly the challenge XP', after.xp === before + c.xp, `${before} -> ${after.xp}`);
    t.check('the claim is recorded for the week', after.week.claimed.includes(c.id));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('stays claimed after a reload', await page.locator(`.pg-weekly-row[data-id="${c.id}"] button`).isDisabled());
    t.check('a second claim adds nothing', (await state(page)).xp === after.xp);

    // 3. A new week starts from zero: progress and claims are cleared, and the old claims do not carry over.
    const lastWeek = W.weekStart(new Date(Date.now() - 8 * 864e5));
    page = await t.page({ seed: { week: { start: lastWeek, rounds: 60, payouts: 9, wagered: 90000, claimed: [c.id] } } });
    await open(page, t.base, '#/progress');
    const rows = await page.locator('.pg-weekly-row').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ')));
    const values = rows.map((r) => { const m = r.match(/([\d.,]+) of /); return m ? parseFloat(m[1].replace(/,/g, '')) : NaN; });
    t.check('a new week shows zero progress on every challenge', rows.length === 3 && values.every((v) => v === 0), JSON.stringify(values));
    t.check('a new week leaves nothing claimable or claimed', (await page.locator('.pg-weekly-claim:not([disabled])').count()) === 0 && (await page.locator('.pg-weekly-row.on').count()) === 0);
  },

  async arcadeweek(t) {
    // Arcade week: five different mini-games this week. A repeat play of a game does not count again.
    const W = await weekly();
    const start = W.weekStart();
    const challenge = { id: 'arcade5', key: 'games', goal: 5, xp: 40 };
    const page = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: ['whack', 'stack', 'memory', 'reaction'], claimed: [] } } });
    await open(page, t.base, '#/');
    const progress = () => page.evaluate(async (c) => { const m = await import('/js/store.js'); return m.weeklyProgress(c); }, challenge);
    const four = await progress();
    t.check('four different mini-games this week: 4 of 5, not done', four.value === 4 && !four.done, JSON.stringify(four));
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('whack', 5, 10); });
    const again = await progress();
    t.check('a repeat play of a game this week does not count again', again.value === 4, JSON.stringify(again));
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('catch', 5, 10); });
    const five = await progress();
    t.check('the fifth different mini-game completes it', five.value === 5 && five.done, JSON.stringify(five));
    if (W.challengesFor(start).some((c) => c.id === 'arcade5')) {
      await open(page, t.base, '#/progress');
      const text = (await page.locator('.pg-weekly-row[data-id="arcade5"]').textContent()) || '';
      t.check('this week the Progress page shows Arcade week at 5 of 5', text.includes('5 of 5 this week'), text);
    }
  },

  async arcadepage(t) {
    // Seeded plays: Gem Pairs and Quick Draw are unplayed (0), so Gem Pairs (first in the list) is the suggestion.
    const page = await t.page({ seed: { arcade: { best: { whack: 42, catch: 180 }, plays: 10, counts: { whack: 5, stack: 2, catch: 3 } } } });
    await open(page, t.base, '#/');
    t.check('the lobby card links to the Arcade page', (await page.locator('a[href="#/arcade"]').count()) >= 1);
    // Click the link through the DOM: a toast or card from earlier in the run can cover it, and the check is about the link.
    await page.locator('a[href="#/arcade"]').first().evaluate((el) => el.click());
    await page.waitForTimeout(300);
    t.check('the Arcade page renders at #/arcade', (await page.locator('.arcade-page').count()) === 1 && (await page.url()).endsWith('#/arcade'));
    t.check('suggests the least-played game', /Try next: Gem Pairs \(not played yet\)/.test((await page.locator('.arcade-next').textContent()) || ''), await page.locator('.arcade-next').textContent());
    const rows = await page.locator('.pg-arcade tbody tr').evaluateAll((trs) => trs.map((tr) => ({ id: tr.dataset.id, best: tr.children[1].textContent.trim(), plays: tr.children[2].textContent.trim() })));
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    t.check('whack shows its best and plays', byId.whack && byId.whack.best === '42 points' && byId.whack.plays === '5', JSON.stringify(byId.whack));
    t.check('an unplayed game says so, with 0 plays', byId.reaction && byId.reaction.best === 'Not played' && byId.reaction.plays.startsWith('0'), JSON.stringify(byId.reaction));
    t.check('every mini-game is listed', rows.length === 9);
    await page.locator('.arcade-next a').click();
    await page.waitForTimeout(400);
    t.check('the suggestion opens the game', (await page.locator('.mg-overlay button', { hasText: 'Start' }).count()) === 1);
  },

  async transfer(t) {
    const page = await t.page({ seed: { xp: 80, balance: 4200, roundCap: 150, realityMinutes: 30, achievements: { 'first-round': 1000 }, arcade: { best: { whack: 42 }, plays: 3, counts: { whack: 3 } }, games: { dice: { rounds: 7, wagered: 700, won: 300, biggest: 200 } } } });
    await open(page, t.base, '#/progress');
    // The seeded whack best unlocks Quick hands at load (+25 XP), so read the XP the page really has.
    const xpBefore = (await state(page)).xp;
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Export progress' }).click()]);
    const file = await dl.path();
    const exported = JSON.parse(fs.readFileSync(file, 'utf8'));
    t.check('export is a progress file with the XP the page had', exported.format === 'freeplay-progress' && exported.version === 1 && exported.xp === xpBefore && xpBefore >= 80);
    t.check('export never carries the balance, limits or breaks', !('balance' in exported) && !('roundCap' in exported) && !('breakUntil' in exported) && !('realityMinutes' in exported));

    // Reset, then import: XP, achievements and bests come back; the balance and limits are the ones on this browser.
    await page.locator('button', { hasText: 'Reset progress' }).first().click();
    await page.locator('.modal button', { hasText: 'Reset progress' }).click();
    await page.waitForTimeout(300);
    t.check('reset cleared the XP', (await state(page)).xp === 0);
    const tampered = { ...exported, balance: 999999, roundCap: 2000, breakUntil: Date.now() + 1e9, realityMinutes: 0, stats: { ...exported.stats, days: 6, picks: 4, chests: 3, chestXp: 96 } };
    fs.writeFileSync(path.join(t.scratch, 'progress-tampered.json'), JSON.stringify(tampered));
    await page.locator('input[type=file]').setInputFiles(path.join(t.scratch, 'progress-tampered.json'));
    await page.waitForTimeout(400);
    const st = await state(page);
    t.check('import restores XP, achievements and bests', st.xp === xpBefore && !!st.achievements['first-round'] && st.arcade.best.whack === 42 && st.games.dice.rounds === 7, JSON.stringify({ xp: st.xp, want: xpBefore, a: Object.keys(st.achievements), best: st.arcade.best }));
    t.check('the lifetime counters come back from the file: days on the floor, picks, chests', st.stats.days >= 6 && st.stats.picks >= 4 && st.stats.chests >= 3 && st.stats.chestXp >= 96, JSON.stringify({ days: st.stats.days, picks: st.stats.picks, chests: st.stats.chests, chestXp: st.stats.chestXp }));
    t.check('a file with a changed balance and limits changes none of them', st.balance === 4200 && st.breakUntil === 0 && st.realityMinutes === 30, JSON.stringify({ b: st.balance, brk: st.breakUntil, rc: st.realityMinutes }));

    // A second import never lowers anything, and a non-progress file is refused.
    fs.writeFileSync(path.join(t.scratch, 'progress-older.json'), JSON.stringify({ ...exported, xp: 5, achievements: {} }));
    await page.locator('input[type=file]').setInputFiles(path.join(t.scratch, 'progress-older.json'));
    await page.waitForTimeout(300);
    const kept = await state(page);
    t.check('an older file never lowers XP or drops achievements', kept.xp === xpBefore && !!kept.achievements['first-round']);
    fs.writeFileSync(path.join(t.scratch, 'not-progress.json'), JSON.stringify({ hello: 1 }));
    await page.locator('input[type=file]').setInputFiles(path.join(t.scratch, 'not-progress.json'));
    await page.waitForTimeout(300);
    t.check('a file that is not a progress export is refused, with a message', (await page.locator('.toast').allTextContents()).some((x) => /not a Freeplay progress export/.test(x)));
  },

  async dated(t) {
    // The export is named with the local date it was saved, e.g. freeplay-progress-2026-11-24.json.
    const page = await t.page({ seed: { xp: 40 } });
    await open(page, t.base, '#/progress');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Export progress' }).click()]);
    const name = dl.suggestedFilename();
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    t.check('export is named with today\'s date', name === `freeplay-progress-${today}.json`, name);
  },

  async multitab(t) {
    // Tabs of one browser share one save. A tab left open from before takes the newer copy and never writes its own over it.
    const errors = [];
    const tab = async (ctx, hash) => {
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      await open(p, t.base, hash);
      return p;
    };
    const shut = async (p) => { await p.goto('about:blank'); await p.close(); }; // leaving fires pagehide, as closing the tab does
    // Roll one round and wait for it to be counted; `refused` clicks Roll where the tables are closed and waits for the screen.
    const roll = async (p, refused = false) => {
      await p.bringToFront(); // a tab behind another gets few animation frames
      const before = (await state(p))?.stats.rounds || 0;
      await p.locator('.chip.c500').first().click({ timeout: 3000 }).catch(() => {});
      await p.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 3000 }).catch(() => {});
      if (refused) return p.waitForSelector('.modal.lock', { timeout: 5000 }).catch(() => {});
      await p.waitForFunction(([k, n]) => (JSON.parse(localStorage.getItem(k) || 'null')?.stats.rounds || 0) > n, [KEY, before], { polling: 100, timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(300); // the Roll button is ready again
    };
    const use = (p, fn) => p.evaluate(`import('/js/store.js').then((m) => { ${fn} })`);
    const load = async () => (await t.page()).context(); // a context of its own, so one case cannot leak into the next

    // 1. The newer tab plays, then closes first and the old tab second: the newer progress is still there.
    let ctx = await load();
    const old = await tab(ctx, '#/');
    let newer = await tab(ctx, '#/dice');
    for (let i = 0; i < 3; i++) await roll(newer);
    const made = await state(newer);
    t.check('the newer tab has rounds, XP and history to lose', made.stats.rounds === 3 && made.xp > 0 && made.history.length >= 3, JSON.stringify({ r: made.stats.rounds, xp: made.xp }));
    // the wallet counts up to its figure, so wait for it to arrive (on a timer: a tab behind another gets few animation frames)
    await old.bringToFront();
    const redrawn = await old.waitForFunction((want) => Math.round(parseFloat((document.querySelector('.bal-num')?.textContent || '').replace(/[^\d.]/g, '')) * 100) === want, made.balance, { polling: 200, timeout: 6000 }).then(() => true, () => false);
    t.check('the old tab redraws its balance without a click', redrawn, `${await old.locator('.bal-num').textContent()} vs ${made.balance}`);
    await shut(newer);
    await shut(old);
    let after = await state(await tab(ctx, '#/'));
    t.check('closing the newer tab, then the old one, keeps rounds, balance, XP, history and achievements',
      after.stats.rounds === 3 && after.balance === made.balance && after.xp === made.xp && after.history.length === made.history.length && !!after.achievements['first-round'],
      JSON.stringify({ rounds: after.stats.rounds, balance: after.balance, xp: after.xp, history: after.history.length, a: Object.keys(after.achievements) }));

    // 2. A break and the chest taken in one tab hold in the old one, which shows the lock screen when it rolls.
    ctx = await load();
    const b = await tab(ctx, '#/dice');
    const a = await tab(ctx, '#/');
    await use(a, 'm.openChest(); m.startBreak("day");');
    const taken = await state(a);
    await shut(a);
    await roll(b, true);
    t.check('the old tab shows the break screen instead of rolling', (await b.locator('.modal.lock').count()) === 1 && /on a break/.test((await b.locator('.modal.lock').textContent()) || ''));
    await shut(b);
    after = await state(await tab(ctx, '#/'));
    t.check('the break, the chest day and its XP are still saved', after.breakUntil === taken.breakUntil && after.breakUntil > Date.now() && after.chestDay === today() && after.xp === taken.xp && after.stats.rounds === 0,
      JSON.stringify({ brk: after.breakUntil, want: taken.breakUntil, chest: after.chestDay, xp: after.xp, wantXp: taken.xp, rounds: after.stats.rounds }));

    // 3. Turbo and Auto switched off in one tab stay off after a roll in the old one.
    ctx = await load();
    const c = await tab(ctx, '#/dice');
    const d = await tab(ctx, '#/');
    await use(d, 'm.setQuickAllowed(false);');
    await shut(d);
    await roll(c);
    const quick = await state(c);
    t.check('a roll in the old tab leaves Turbo and Auto off', quick.quickAllowed === false && quick.stats.rounds === 1, JSON.stringify({ q: quick.quickAllowed, rounds: quick.stats.rounds }));
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async staleoff(t) {
    // "Your numbers" left open in one tab: a press on "Turn off" never schedules Turbo and Auto back on, whatever another
    // tab saved since the dialog was painted.
    const errors = [];
    const numbers = async (p) => { await p.bringToFront(); await p.locator('.numbers-btn').click(); await p.locator('.modal .numbers').waitFor(); };
    const quick = (p) => p.locator('.modal button[aria-label$="Turbo and Auto spins"]');
    const saved = async (p) => { const s = await state(p); return JSON.stringify({ on: s?.quickAllowed, next: s?.nextQuickAllowed }); };
    const OFF = JSON.stringify({ on: false, next: null });

    // 1. The dialog open in the other tab is repainted.
    let ctx = (await t.page()).context();
    let a = await newTab(t, ctx, '#/dice', errors);
    let b = await newTab(t, ctx, '#/dice', errors);
    await numbers(b);
    await numbers(a);
    await quick(a).click();
    await b.bringToFront();
    await b.waitForFunction(() => /Turn on \(from tomorrow\)/.test(document.querySelector('.modal .numbers')?.textContent || ''), null, { polling: 200, timeout: 5000 }).catch(() => {});
    t.check('the dialog open in the other tab shows them off', (await quick(b).textContent()) === 'Turn on (from tomorrow)', await quick(b).textContent());

    // 2. A dialog that still reads "Turn off": a held-back tab took the newer save as it was hidden, and drew nothing.
    ctx = (await t.page()).context();
    a = await newTab(t, ctx, '#/dice', errors);
    b = await newTab(t, ctx, '#/dice', errors, HELD);
    await numbers(b);
    await numbers(a);
    await quick(a).click();
    await b.bringToFront();
    await b.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    t.check('the held-back dialog still reads Turn off, with them off in the save', (await quick(b).textContent()) === 'Turn off' && (await saved(b)) === OFF, `${await quick(b).textContent()} ${await saved(b)}`);
    await quick(b).click();
    const toasts = await b.locator('.toast').allTextContents();
    t.check('its Turn off leaves them off, with nothing scheduled for tomorrow', (await saved(b)) === OFF && toasts.includes('Turbo and Auto spins are off'), `${await saved(b)} ${JSON.stringify(toasts)}`);
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async heldtabs(t) {
    // A tab whose storage events are held back still catches up on its next tick and when it comes back from the
    // back/forward cache, and never writes its old copy over a newer save as it closes.
    const errors = [];
    const shows = (p, text) => p.waitForFunction((want) => document.querySelector('.bal-num')?.textContent === want, text, { polling: 200, timeout: 8000 }).then(() => true, () => false);
    const ctx = (await t.page()).context();
    const writer = await newTab(t, ctx, 'css/app.css', errors);
    const day = today();
    await writeSave(writer, { balance: 10000, day, claimedDay: day });

    const ticking = await newTab(t, ctx, '#/', errors, () => {
      const add = window.addEventListener.bind(window);
      window.addEventListener = (type, ...rest) => { if (type !== 'storage') add(type, ...rest); };
    });
    await writeSave(writer, { balance: 4200 });
    t.check('with no storage event, the next tick redraws the newer balance', await shows(ticking, '₿42.00'), await ticking.locator('.bal-num').textContent());
    await ticking.close();

    const cached = await newTab(t, ctx, '#/', errors, HELD);
    await writeSave(writer, { balance: 3100 });
    await cached.bringToFront();
    await cached.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    t.check('back from the back/forward cache, it redraws the newer balance', await shows(cached, '₿31.00'), await cached.locator('.bal-num').textContent());

    await writeSave(writer, { balance: 2000, stats: { rounds: 7 } });
    await cached.goto('about:blank'); // leaving fires pagehide, as closing the tab does
    const st = await state(writer);
    t.check('closing it leaves the newer save as it was', st.balance === 2000 && st.stats.rounds === 7, JSON.stringify({ balance: st.balance, rounds: st.stats.rounds }));
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async remotequiet(t) {
    // Progress made in another tab is drawn here, and nothing more: no unlock written from this tab, no toast, no sound.
    const errors = [];
    const page = await t.page();
    await open(page, t.base, '#/');
    const writer = await newTab(t, page.context(), 'css/app.css', errors);
    await page.bringToFront();
    // toasts and sounds are collected in the page, so a loaded machine cannot miss a short-lived toast
    await page.evaluate(() => {
      window.__sfxLog = [];
      window.__toasts = [];
      new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => n.classList?.contains('toast') && window.__toasts.push(n.textContent)))).observe(document.body, { subtree: true, childList: true });
    });
    const day = today();
    await writeSave(writer, { xp: 400, day, claimedDay: day, stats: { rounds: 100 } });
    await page.waitForTimeout(3600); // the level-up sound waits 2.6 s behind a win
    const seen = await page.evaluate(() => window.__toasts);
    t.check('the lobby card shows the level reached in the other tab', /^Level 5/.test((await page.locator('.pg-level').textContent()) || ''), await page.locator('.pg-level').textContent());
    const st = await state(page);
    t.check('this tab writes no unlock of its own', Object.keys(st.achievements || {}).length === 0, JSON.stringify(st.achievements));
    t.check('no toast for the other tab\'s level or unlocks', seen.length === 0, JSON.stringify(seen));
    const sounds = (await page.evaluate(() => window.__sfxLog)).map((e) => e.name);
    t.check('no level-up sound here', !sounds.includes('levelup'), JSON.stringify(sounds));
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async quietsave(t) {
    // Another window saves the time played every 15 seconds. That alone does not rebuild the Progress page here, and a
    // change that does rebuild it keeps the keyboard focus and the ticked filter.
    const errors = [];
    const page = await t.page();
    await open(page, t.base, '#/progress');
    await page.evaluate("import('/js/store.js').then((m) => m.setRealityMinutes(30))"); // makes the save
    const writer = await newTab(t, page.context(), 'css/app.css', errors);
    await page.bringToFront();
    const wins = page.locator('.pg-filter', { hasText: 'Wins' });
    const box = page.locator('.pg-locked-box');
    await box.check();
    await wins.focus();
    await page.evaluate(() => { window.__held = document.activeElement; });
    await writeSave(writer, { stats: { seconds: 900 } });
    await page.waitForTimeout(700);
    t.check('a save of time played alone rebuilds nothing', await page.evaluate(() => window.__held.isConnected && document.activeElement === window.__held), await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.className}`));
    t.check('and the filter stays ticked', await box.isChecked());

    await writeSave(writer, { xp: 400, achievements: { 'first-round': 1000 } });
    await page.waitForFunction(() => document.querySelector('.pg-big')?.textContent === '5', null, { polling: 200, timeout: 5000 }).catch(() => {});
    t.check('a real change from the other tab is drawn', (await page.locator('.pg-big').textContent()) === '5');
    const focused = () => page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.textContent.slice(0, 20)}`);
    t.check('the focused filter button keeps the focus through the rebuild', (await focused()) === 'BUTTON Wins', await focused());
    t.check('Locked only stays ticked and keeps hiding the unlocked rows', (await box.isChecked()) && (await page.locator('.pg-ach.on').count()) === 1 && (await page.locator('.pg-ach.on:visible').count()) === 0);
    await page.locator('.pg-filter', { hasText: 'Bets' }).press('Enter');
    t.check('a filter pressed with the keyboard keeps the focus', (await focused()) === 'BUTTON Bets', await focused());
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async midnight(t) {
    // A tab left open past midnight rolls over on its own: the claims open again and Monday starts a new week.
    const W = await weekly();
    const sunday = new Date('2026-03-01T23:59:00'); // a Sunday, so the midnight also starts a week
    const week = { start: W.weekStart(sunday), rounds: 200, payouts: 40, wagered: 500000, chests: 0, xpClaimed: 0, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], plays: {}, claimed: [] };
    const page = await t.page({ seed: { day: '2026-03-01', claimedDay: '2026-03-01', roundsToday: 12, stats: { days: 3 }, week } });
    await page.clock.install({ time: sunday });
    await open(page, t.base, '#/progress');
    await page.locator('.pg-chest-open').click();
    await page.locator('button', { hasText: 'Claim 25 XP' }).click();
    const claims = () => page.locator('.pg-weekly-claim:not([disabled])').count();
    t.check('before midnight the chest and bonus are taken and last week\'s challenges can be claimed', (await page.locator('.pg-chest-open').isDisabled()) && (await claims()) === 3, `${await claims()} open claims`);
    await page.clock.fastForward(2 * 60 * 1000); // one tick past midnight
    t.check('after midnight the chest and the daily bonus are open again', !(await page.locator('.pg-chest-open').isDisabled()) && (await page.locator('button', { hasText: 'Claim 25 XP' }).count()) === 1);
    t.check('after midnight the list shows the new week, with nothing to claim yet', (await claims()) === 0 && /0 table rounds/.test((await page.locator('.pg-week-line').textContent()) || ''), await page.locator('.pg-week-line').textContent());
    const st = await state(page);
    t.check('the new day is counted and saved', st.day === '2026-03-02' && st.stats.days === 4 && st.roundsToday === 0 && st.week.start === '2026-03-02', JSON.stringify({ day: st.day, days: st.stats.days, rounds: st.roundsToday, week: st.week.start }));

    // The lobby's claim card: collected on Sunday, it offers Monday's tokens without a reload.
    const lobby = await t.page({ seed: { day: '2026-03-01', claimedDay: '2026-03-01' } });
    await lobby.clock.install({ time: sunday });
    await open(lobby, t.base, '#/');
    const card = () => lobby.locator('.claim').textContent();
    t.check('before midnight the lobby says the daily tokens are collected', /Daily tokens collected/.test(await card()), await card());
    await lobby.clock.fastForward(2 * 60 * 1000); // one tick past midnight; running every animation frame of two minutes takes minutes
    t.check('after midnight the lobby offers the new day\'s tokens', (await lobby.locator('.claim button', { hasText: 'COLLECT' }).count()) === 1, await card());

    // The Arcade page's pick moves on to Monday's game.
    const P = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const [sun, mon] = [P.dailyPickId('2026-03-01'), P.dailyPickId('2026-03-02')];
    const arcade = await t.page({ seed: { day: '2026-03-01', claimedDay: '2026-03-01', pickDay: '2026-03-01' } });
    await arcade.clock.install({ time: sunday });
    await open(arcade, t.base, '#/arcade');
    const pick = () => arcade.evaluate(() => ({ href: document.querySelector('.arcade-play-pick').getAttribute('href'), tags: [...document.querySelectorAll('.arcade-pick-tag')].map((e) => e.closest('tr').dataset.id), line: document.querySelector('.arcade-pick').textContent }));
    const before = await pick();
    t.check('before midnight the Arcade page names Sunday\'s pick, claimed', before.href === '#/' + sun && before.tags.join() === sun && /Bonus claimed today/.test(before.line), JSON.stringify(before));
    await arcade.clock.fastForward(2 * 60 * 1000); // one tick past midnight; running every animation frame of two minutes takes minutes
    const after = await pick();
    t.check('after midnight it names Monday\'s pick, open again', sun !== mon && after.href === '#/' + mon && after.tags.join() === mon && /Play it today/.test(after.line), JSON.stringify(after));
  },

  async otherclaims(t) {
    // The lobby's claim card and the Arcade page's pick follow what another tab does, and the card is redrawn only when
    // what it offers changes, so a focused button keeps the focus.
    const errors = [];
    const ctx = (await t.page()).context();
    const writer = await newTab(t, ctx, 'css/app.css', errors);
    const day = today();
    await writeSave(writer, { balance: 10000, day, claimedDay: day });
    const lobby = await newTab(t, ctx, '#/', errors);
    const arcade = await newTab(t, ctx, '#/arcade', errors);
    await lobby.bringToFront();
    const add = lobby.locator('.claim button', { hasText: 'Add' });
    const collect = lobby.locator('.claim button', { hasText: 'COLLECT' });
    const shown = (locator, state = 'visible') => locator.waitFor({ state, timeout: 5000 }).then(() => true, () => false);
    await writeSave(writer, { balance: 5000 });
    const hasAdd = await shown(add);
    t.check('a purse spent under the daily amount elsewhere brings the Add button', hasAdd);
    if (hasAdd) {
      await add.focus();
      await writeSave(writer, { xp: 60 });
      await lobby.waitForFunction(() => /Level 2/.test(document.querySelector('.pg-level')?.textContent || ''), null, { polling: 200, timeout: 5000 }).catch(() => {});
      t.check('another change leaves the focused Add button alone', await lobby.evaluate(() => /^Add/.test(document.activeElement.textContent)), await lobby.evaluate(() => document.activeElement.tagName));
    }
    await writeSave(writer, { claimedDay: '2020-01-01' });
    t.check('an open claim brings the COLLECT button', await shown(collect));
    await arcade.evaluate("import('/js/store.js').then((m) => m.claimDaily())");
    t.check('a claim made in another tab takes the button away', (await shown(collect, 'detached')) && /Daily tokens collected/.test((await lobby.locator('.claim').textContent()) || ''), await lobby.locator('.claim').textContent());

    await arcade.bringToFront();
    const picks = () => arcade.locator('.arcade-picks').textContent();
    await writeSave(writer, { pickDay: day, stats: { picks: 4 } });
    await arcade.waitForFunction(() => /Bonus claimed today/.test(document.querySelector('.arcade-pick')?.textContent || ''), null, { polling: 200, timeout: 5000 }).catch(() => {});
    t.check('a pick claimed in another tab shows on the Arcade page', /Bonus claimed today/.test((await arcade.locator('.arcade-pick').textContent()) || '') && (await picks()) === '4 picks claimed.', `${await arcade.locator('.arcade-pick').textContent()} ${await picks()}`);
    t.check('no page errors in any tab', errors.length === 0, errors.slice(0, 3).join(' | '));
  },

  async recent(t) {
    // Five unlocks with different times: the page lists the newest three, newest first.
    const page = await t.page({ seed: { achievements: { 'first-round': 1000, 'first-win': 5000, 'big-hit': 3000, 'high-roller': 4000, 'rounds-100': 2000 } } });
    await open(page, t.base, '#/progress');
    const items = (await page.locator('.pg-recent-list li strong').allTextContents()).map((x) => x.trim());
    const want = ['first-win', 'high-roller', 'big-hit'].map((id) => ACH_NAME[id]);
    t.check('the three newest unlocks show, newest first', JSON.stringify(items) === JSON.stringify(want), JSON.stringify(items));
    const empty = await t.page({});
    await open(empty, t.base, '#/progress');
    t.check('with none, the line says so', (await empty.locator('.pg-recent').textContent()).includes('No achievements yet'));
  },

  async nexthint(t) {
    // The hint names the first locked achievement in list order.
    const page = await t.page({ seed: { achievements: { 'first-round': 1000 } } });
    await open(page, t.base, '#/progress');
    const hint = (await page.locator('.pg-next').textContent()).trim();
    t.check('with the first round unlocked, the hint names Winner', hint.startsWith('Next: Winner.'), hint);
    const fresh = await t.page({});
    await open(fresh, t.base, '#/progress');
    const first = (await fresh.locator('.pg-next').textContent()).trim();
    t.check('with nothing unlocked, the hint names the first achievement', first.startsWith('Next: First round.'), first);
  },

  async xptonext(t) {
    // The lobby card says how much XP the next level needs, at the level boundaries.
    const cases = [[0, '25 XP to level 2'], [24, '1 XP to level 2'], [25, '75 XP to level 3'], [100, '125 XP to level 4']];
    for (const [xp, want] of cases) {
      const page = await t.page({ seed: { xp } });
      await open(page, t.base, '#/');
      const got = (await page.locator('.pg-card').first().textContent()) || '';
      t.check(`at ${xp} XP the card says "${want}"`, got.includes(want), got.slice(0, 120));
    }
  },

  async daysleft(t) {
    // Pure check of the week's day count: Monday is 7, Wednesday 5, Sunday 1 (local dates, Nov 2026).
    const { pathToFileURL } = require('url');
    const mod = await import(pathToFileURL(path.join(ROOT, 'js/features/weekly.js')).href);
    const at = (d) => new Date(2026, 10, d, 12, 0, 0);
    const got = [23, 25, 29].map((d) => mod.daysLeftInWeek(at(d)));
    t.check('Monday gives 7, Wednesday 5, Sunday 1', JSON.stringify(got) === JSON.stringify([7, 5, 1]), JSON.stringify(got));
    const page = await t.page({});
    await open(page, t.base, '#/progress');
    t.check('the weekly section shows the days-left line', /days? left|Last day/.test(await page.locator('.pg-days-left').textContent()));
  },

  async quickstudy(t) {
    // Five different mini-games played unlock Quick study; four do not.
    const five = { whack: 1, stack: 1, memory: 1, echo: 1, strike: 1 };
    let page = await t.page({ seed: { arcade: { best: {}, plays: 5, counts: five } } });
    await open(page, t.base, '#/');
    t.check('five different mini-games unlock Quick study', !!(await state(page)).achievements['quick-study'], JSON.stringify(Object.keys((await state(page)).achievements || {})));
    page = await t.page({ seed: { arcade: { best: {}, plays: 4, counts: { whack: 1, stack: 1, memory: 1, echo: 1 } } } });
    await open(page, t.base, '#/');
    t.check('four different mini-games do not', !((await state(page))?.achievements || {})['quick-study']);
  },

  async chestsopened(t) {
    // The Progress page shows the lifetime chest count under the daily chest.
    const page = await t.page({ seed: { stats: { chests: 12 } } });
    await open(page, t.base, '#/progress');
    const line = (await page.locator('.pg-chests-opened').textContent()) || '';
    t.check('twelve chests show "12 chests opened so far"', line.trim() === '12 chests opened so far.', line);
  },

  async weeklyready(t) {
    // Met weekly challenges that are not claimed yet show on the lobby card; none shows nothing.
    const W = await weekly();
    // Every goal in the pool is met, including the mini-game one, so the three this week's calendar picks are all ready.
    const huge = { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], claimed: [] };
    const page = await t.page({ seed: { week: huge } });
    await open(page, t.base, '#/');
    const text = (await page.locator('.pg-ready').textContent()) || '';
    t.check('three met challenges show "3 weekly challenges ready to claim"', text.trim() === '3 weekly challenges ready to claim', text);
    const none = await t.page({});
    await open(none, t.base, '#/');
    t.check('with none ready, the line is hidden', await none.locator('.pg-ready').evaluate((e) => e.hidden));
  },

  async unplayed(t) {
    // Two games played: the filter leaves the other seven; with the filter off, all nine show.
    const page = await t.page({ seed: { arcade: { best: {}, plays: 3, counts: { whack: 2, stack: 1 }, recent: {} } } });
    await open(page, t.base, '#/arcade');
    const visible = () => page.locator('.pg-arcade tbody tr:not([hidden])').count();
    t.check('with the filter off, all nine games show', (await visible()) === 9, String(await visible()));
    await page.locator('.arcade-unplayed').check();
    t.check('with the filter on, only the unplayed seven show', (await visible()) === 7, String(await visible()));
    await page.locator('.arcade-unplayed').uncheck();
    t.check('turning the filter off shows all nine again', (await visible()) === 9, String(await visible()));
  },

  async sortarcade(t) {
    // 1. The sort order on known rows (the module is imported, so the check cannot drift from the page).
    const page = await t.page({ seed: { arcade: { best: { whack: 42, stack: 7, memory: 300 }, plays: 6, counts: { whack: 1, stack: 5 }, recent: {} } } });
    await open(page, t.base, '#/arcade');
    const order = await page.evaluate(async () => {
      const m = await import('/js/features/arcade.js');
      const e = [{ id: 'a', best: 5, plays: 1 }, { id: 'b', best: null, plays: 3 }, { id: 'c', best: 9, plays: 0 }];
      return { desc: m.sortOrder(e, 'best', 'desc'), asc: m.sortOrder(e, 'best', 'asc'), plays: m.sortOrder(e, 'plays', 'desc') };
    });
    t.check('best sorts highest first, then lowest first (unplayed counts as lowest)', JSON.stringify(order.desc) === '["c","a","b"]' && JSON.stringify(order.asc) === '["b","a","c"]', JSON.stringify(order));
    t.check('plays sorts most played first', JSON.stringify(order.plays) === '["b","a","c"]', JSON.stringify(order.plays));

    // 2. On the page: the first click sorts highest first, the second reverses, and the choice survives a reload.
    const firstId = () => page.locator('.pg-arcade tbody tr').first().getAttribute('data-id');
    await page.locator('button.arcade-sort[data-key="best"]').click();
    t.check('the first click on Best puts the highest first', (await firstId()) === 'memory', String(await firstId()));
    await page.locator('button.arcade-sort[data-key="best"]').click();
    t.check('a second click reverses it', (await firstId()) === 'reaction', String(await firstId()));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    t.check('the sort survives a reload', (await page.locator('th[data-sort="best"]').getAttribute('aria-sort')) === 'ascending');
  },

  async chestday(t) {
    // The chest block says when the chest was last opened; no chest yet shows nothing.
    const page = await t.page({ seed: { chestDay: '2026-11-20', stats: { chests: 3 } } });
    await open(page, t.base, '#/progress');
    t.check('a chest on Nov 20 shows "Last opened Nov 20."', (await page.locator('.pg-chest-last').textContent()).trim() === 'Last opened Nov 20.', await page.locator('.pg-chest-last').textContent());
    const none = await t.page({});
    await open(none, t.base, '#/progress');
    t.check('no chest yet shows nothing', (await none.locator('.pg-chest-last').textContent()).trim() === '');
  },

  async mostplayed(t) {
    // The lobby card names the mini-game played most often; with no plays the line is hidden.
    const page = await t.page({ seed: { arcade: { best: {}, plays: 11, counts: { whack: 9, stack: 2 }, recent: {} } } });
    await open(page, t.base, '#/');
    t.check('whack with 9 plays shows "Most played: Whack-a-Gem · 9 plays"', (await page.locator('.pg-most').textContent()).trim() === 'Most played: Whack-a-Gem · 9 plays', await page.locator('.pg-most').textContent());
    const none = await t.page({});
    await open(none, t.base, '#/');
    t.check('with no plays the line is hidden', await none.locator('.pg-most').evaluate((e) => e.hidden));
  },

  async achxp(t) {
    // The XP the unlocked achievements pay, from their definitions: first round and first win are 10 each.
    const page = await t.page({ seed: { achievements: { 'first-round': 1000, 'first-win': 2000 } } });
    await open(page, t.base, '#/progress');
    const text = (await page.locator('.pg-ach-xp').textContent()).trim();
    t.check('two 10 XP achievements show "20 XP from achievements"', text === '20 XP from achievements', text);
  },

  async topbests(t) {
    // The three highest bests, highest first; games not played are left out.
    const page = await t.page({ seed: { arcade: { best: { whack: 42, memory: 300, stack: 7 }, plays: 3, counts: { whack: 1, memory: 1, stack: 1 }, recent: {} } } });
    await open(page, t.base, '#/arcade');
    const names = (await page.locator('.arcade-top li strong').allTextContents()).map((x) => x.trim());
    t.check('the top bests run Gem Pairs (300), Whack-a-Gem (42), Stack Tower (7)', JSON.stringify(names) === '["Gem Pairs","Whack-a-Gem","Stack Tower"]', JSON.stringify(names));
  },

  async pickcard(t) {
    // The lobby card names today's arcade pick, the same one the Arcade page uses (dailyPickId for today).
    const page = await t.page();
    await open(page, t.base, '#/');
    const expect = await page.evaluate(async () => {
      const pick = await import('/js/features/pick.js');
      const st = await import('/js/store.js');
      const names = { whack: 'Whack-a-Gem', stack: 'Stack Tower', memory: 'Gem Pairs', reaction: 'Quick Draw', catch: 'Gem Catch', echo: 'Gem Echo', strike: 'High Striker', lockpick: 'Lockpick', dig: 'Gem Dig' };
      return `Today's pick: ${names[pick.dailyPickId(st.today())]}, +${pick.PICK_XP} XP once`;
    });
    const got = (await page.locator('.pg-pick').textContent()).trim();
    t.check('the lobby card names today\'s pick', got === expect, `${got} | expected ${expect}`);
  },

  async perfectrow(t) {
    // The games with a known top score say so on their row; the others show none.
    const page = await t.page({ seed: { arcade: { best: {}, plays: 0, counts: {}, recent: {} } } });
    await open(page, t.base, '#/arcade');
    const perfect = async (id) => (await page.locator(`tr[data-id="${id}"] .arcade-perfect`).count()) ? (await page.locator(`tr[data-id="${id}"] .arcade-perfect`).textContent()).trim() : '';
    t.check('High Striker shows its perfect score 150', (await perfect('strike')) === 'Perfect: 150', await perfect('strike'));
    t.check('Gem Dig shows its perfect score 90', (await perfect('dig')) === 'Perfect: 90', await perfect('dig'));
    t.check('Gem Echo shows its perfect score 204', (await perfect('echo')) === 'Perfect: 204', await perfect('echo'));
    t.check('a game without a known top score shows none', (await perfect('whack')) === '', await perfect('whack'));
  },

  async chestxp(t) {
    // Lifetime XP from daily chests: a seeded total shows, and opening a chest adds exactly what it paid.
    const seeded = await t.page({ seed: { stats: { chestXp: 240 } } });
    await open(seeded, t.base, '#/progress');
    t.check('a seeded total of 240 shows "Chests have paid 240 XP."', (await seeded.locator('.pg-chest-xp').textContent()).trim() === 'Chests have paid 240 XP.', await seeded.locator('.pg-chest-xp').textContent());
    const avg = await t.page({ seed: { stats: { chestXp: 96, chests: 3 } } });
    await open(avg, t.base, '#/progress');
    t.check('three chests that paid 96 XP show the average', (await avg.locator('.pg-chest-xp').textContent()).trim() === 'Chests have paid 96 XP, 32 a chest.', await avg.locator('.pg-chest-xp').textContent());
    const page = await t.page();
    await open(page, t.base, '#/progress');
    await page.locator('.pg-chest-open').click();
    await page.waitForTimeout(300);
    const st = await state(page);
    const paid = Number(((await page.locator('.toast').allTextContents()).join(' ').match(/chest held (\d+) XP/) || [])[1]);
    t.check('opening a chest adds what it paid to the total', paid >= 10 && st.stats.chestXp === paid, JSON.stringify({ paid, total: st.stats.chestXp }));
  },

  async chestwaiting(t) {
    // The lobby card says whether today's chest is still waiting or already opened.
    const page = await t.page();
    await open(page, t.base, '#/');
    t.check('with no chest opened today the card says "Chest waiting" and the range', (await page.locator('.pg-chest-card').textContent()).trim() === 'Chest waiting: 10 to 50 XP', await page.locator('.pg-chest-card').textContent());
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const opened = await t.page({ seed: { chestDay: today } });
    await open(opened, t.base, '#/');
    t.check('a chest opened today shows "Chest opened today" and the range', (await opened.locator('.pg-chest-card').textContent()).trim() === 'Chest opened today (10 to 50 XP)', await opened.locator('.pg-chest-card').textContent());
  },

  async lastfiveempty(t) {
    // A game with no recent scores says so in its Last five cell; a played game lists its scores.
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 1, counts: { whack: 1 }, recent: { whack: [9] } } } });
    await open(page, t.base, '#/arcade');
    const cell = (id) => page.locator(`tr[data-id="${id}"] td.pg-recent`).textContent();
    t.check('an unplayed game says "No scores yet"', ((await cell('catch')) || '').trim() === 'No scores yet', await cell('catch'));
    t.check('a played game lists its scores', ((await cell('whack')) || '').trim() === '9 (avg 9)', await cell('whack'));
  },

  async clearrecent(t) {
    // Clearing recent scores empties the Last five column only; bests and play counts stay, also after a reload.
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 2, counts: { whack: 2 }, recent: { whack: [9, 4] } } } });
    await open(page, t.base, '#/arcade');
    await page.locator('button.arcade-clear').click();
    t.check('the Last five cell is cleared', ((await page.locator('tr[data-id="whack"] td.pg-recent').textContent()) || '').trim() === 'No scores yet');
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    const row = await page.locator('tr[data-id="whack"]').evaluate((tr) => [...tr.children].map((td) => td.textContent.trim()));
    t.check('after a reload the best and plays are unchanged', row[1] === '9 points' && row[2] === '2', JSON.stringify(row));
  },

  async arcadexp(t) {
    // The Arcade page says how much XP the mini-games have paid in all: a seeded total shows, and a play adds what it paid.
    const page = await t.page({ seed: { arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 420 } } });
    await open(page, t.base, '#/arcade');
    t.check('a seeded total of 420 shows "Mini-games have paid 420 XP."', (await page.locator('.arcade-xp').textContent()).trim() === 'Mini-games have paid 420 XP.', await page.locator('.arcade-xp').textContent());
    const [g] = await plainGames(1);
    const paid = await page.evaluate(async (id) => { const m = await import('/js/store.js'); const r = m.recordArcade(id, 1, 10); return 10 + r.bonus + r.pick; }, g);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    t.check('a first play adds what it paid to the total', (await page.locator('.arcade-xp').textContent()).trim() === `Mini-games have paid ${420 + paid} XP.`, `paid ${paid}: ${await page.locator('.arcade-xp').textContent()}`);
  },

  async blurbfit(t) {
    // At phone width every arcade tile's text block is the same height as Whack-a-Gem's: no blurb wraps to an extra line.
    const page = await t.page({ phone: true });
    await open(page, t.base, '#/');
    const ids = ['whack', 'stack', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig', 'memory'];
    const heights = await page.evaluate((list) => Object.fromEntries(list.map((id) => [id, Math.round(document.querySelector(`a.tile[href="#/${id}"] .tile-info`).getBoundingClientRect().height)])), ids);
    const base = heights.whack;
    const off = Object.entries(heights).filter(([, h]) => h !== base);
    t.check('every arcade tile text block is the same height as Whack-a-Gem at 390 px', off.length === 0, JSON.stringify({ base, off }));
  },

  async bestsadd(t) {
    // The Arcade page adds up the points-scoring bests; Stack Tower's slabs are left out; no bests show nothing.
    const page = await t.page({ seed: { arcade: { best: { memory: 300, whack: 42, stack: 99 }, plays: 3, counts: { memory: 1, whack: 1, stack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const line = (await page.locator('.arcade-bests').textContent()).trim();
    t.check('the points bests add up, and the slabs are left out', line === 'Bests add up to 342 points.', line);
    const none = await t.page({});
    await open(none, t.base, '#/arcade');
    t.check('with no bests the line is empty', (await none.locator('.arcade-bests').textContent()).trim() === '');
  },

  async weekgames(t) {
    // The Progress page says how many different mini-games were played this week; a fresh week says nothing.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, games: ['whack', 'stack', 'memory'], claimed: [] } } });
    await open(page, t.base, '#/progress');
    const line = (await page.locator('.pg-week-games').textContent()).trim();
    t.check('three mini-games this week show "3 mini-games played this week."', line === '3 mini-games played this week.', line);
    const fresh = await t.page({});
    await open(fresh, t.base, '#/progress');
    t.check('a fresh week says nothing', (await fresh.locator('.pg-week-games').textContent()).trim() === '');
  },

  async weekreset(t) {
    // The next week starts on the Monday after the current one: Tuesday Nov 24 2026 gives Nov 30, and so does Monday Nov 23.
    const page = await t.page();
    await open(page, t.base, '#/progress');
    const got = await page.evaluate(async () => {
      const w = await import('/js/features/weekly.js');
      const p = await import('/js/features/progress.js');
      return { tue: w.nextWeekStart(new Date(2026, 10, 24, 12)), mon: w.nextWeekStart(new Date(2026, 10, 23, 12)), text: p.resetText('2026-11-30') };
    });
    t.check('the Monday after a Tuesday, and after a Monday, is Nov 30', got.tue === '2026-11-30' && got.mon === '2026-11-30', JSON.stringify(got));
    t.check('the reset line names the date', got.text === 'New challenges Monday, Nov 30.', got.text);
    t.check('the Progress page shows the reset line', /^New challenges /.test(((await page.locator('.pg-week-reset').textContent()) || '').trim()));
  },

  async achweek(t) {
    // Achievements unlocked this week: one unlocked now and one 30 days ago shows "1 unlocked this week."; none shows nothing.
    const page = await t.page({ seed: { achievements: { 'first-round': Date.now(), 'first-win': Date.now() - 30 * 86400000 } } });
    await open(page, t.base, '#/progress');
    t.check('one unlocked this week, and one from 30 days ago, shows "1 unlocked this week."', (await page.locator('.pg-ach-week').textContent()).trim() === '1 unlocked this week.', await page.locator('.pg-ach-week').textContent());
    const none = await t.page({ seed: { achievements: { 'first-win': Date.now() - 30 * 86400000 } } });
    await open(none, t.base, '#/progress');
    t.check('none this week shows nothing', (await none.locator('.pg-ach-week').textContent()).trim() === '');
  },

  async lastplayed(t) {
    // Each Arcade row says when its game was last played; an unplayed game shows nothing. A play sets today's day.
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 1, counts: { whack: 1 }, recent: { whack: [9] }, xp: 0, lastPlayed: { whack: '2026-11-20' } } } });
    await open(page, t.base, '#/arcade');
    t.check('a game last played on Nov 20 says so', (await page.locator('tr[data-id="whack"] .arcade-last').textContent()).trim() === 'Last played Nov 20', await page.locator('tr[data-id="whack"] .arcade-last').textContent());
    t.check('an unplayed game shows no last-played line', (await page.locator('tr[data-id="catch"] .arcade-last').count()) === 0);
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('catch', 1, 10); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const want = `Last played ${months[d.getMonth()]} ${d.getDate()}`;
    t.check('a play sets its game to today', (await page.locator('tr[data-id="catch"] .arcade-last').textContent()).trim() === want, `${want} (${today})`);
  },

  async weekplays(t) {
    // The Arcade table counts each game's plays this week; a play adds one, and a new week shows none.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, games: ['whack'], plays: { whack: 3 }, claimed: [] } } });
    await open(page, t.base, '#/arcade');
    t.check('three plays this week read "3" in the This week column', (await page.locator('tr[data-id="whack"] .arcade-week').textContent()).trim() === '3', await page.locator('tr[data-id="whack"] .arcade-week').textContent());
    t.check('a game not played this week shows a dash', (await page.locator('tr[data-id="catch"] .arcade-week').textContent()).trim() === '—');
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('whack', 1, 10); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    t.check('another play makes it 4', (await page.locator('tr[data-id="whack"] .arcade-week').textContent()).trim() === '4', await page.locator('tr[data-id="whack"] .arcade-week').textContent());
    const fresh = await t.page({});
    await open(fresh, t.base, '#/arcade');
    t.check('a new week shows no weekly counts', (await fresh.locator('.arcade-week').allTextContents()).every((x) => x.trim() === '—'));
  },

  async playpick(t) {
    // The Arcade page has a "Play today's pick" link to the game the pick names, on any day.
    const page = await t.page();
    await open(page, t.base, '#/arcade');
    const href = await page.locator('a.arcade-play-pick').getAttribute('href');
    const want = await page.evaluate(async () => { const p = await import('/js/features/pick.js'); const st = await import('/js/store.js'); return '#/' + p.dailyPickId(st.today()); });
    t.check("the link goes to today's pick", href === want, `${href} vs ${want}`);
  },

  async arcadelevel(t) {
    // The Arcade page's header line gives the level and its title, linking to the Progress page.
    const page = await t.page({ seed: { xp: 100 } });
    await open(page, t.base, '#/arcade');
    const link = page.locator('.arcade-level a');
    t.check('100 XP shows "Level 3 · Regular" on the Arcade page', (await link.textContent()).trim() === 'Level 3 · Regular', await link.textContent());
    t.check('the level line links to the Progress page', (await link.getAttribute('href')) === '#/progress');
  },

  async lockpillguess(t) {
    // The Lockpick tile's best pill names the guesses: "Best 80 · 3 guesses". Other tiles keep "Best N".
    const page = await t.page({ seed: { arcade: { best: { lockpick: 80, whack: 42 }, plays: 2, counts: { lockpick: 1, whack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const pill = (id) => page.locator(`a.tile[href="#/${id}"] .tile-best`).textContent();
    t.check('the Lockpick pill names the guesses', ((await pill('lockpick')) || '').trim() === 'Best 80 · 3 guesses', await pill('lockpick'));
    t.check('Whack-a-Gem still shows "Best 42"', ((await pill('whack')) || '').trim() === 'Best 42', await pill('whack'));
  },

  async latestarcade(t) {
    // The Arcade page names the newest unlocked arcade achievement; a new player has none to name.
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    t.check('a new player has no latest arcade achievement', ((await fresh.locator('.arcade-latest').textContent()) || '').trim() === '');
    const seeded = await t.page({ seed: { achievements: { 'whack-30': 1000 } } });
    await open(seeded, t.base, '#/arcade');
    t.check('the arcade unlock shows as Latest', ((await seeded.locator('.arcade-latest').textContent()) || '').trim() === 'Latest: Quick hands.', await seeded.locator('.arcade-latest').textContent());
  },

  async defaultorder(t) {
    // Two clicks on Best sort it; Default order puts the rows back in list order and clears the headings' aria-sort.
    const page = await t.page({ seed: { arcade: { best: { memory: 300, whack: 42 }, plays: 2, counts: { memory: 1, whack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    await page.locator('button.arcade-sort[data-key="best"]').click();
    await page.locator('button.arcade-sort[data-key="best"]').click();
    await page.locator('button.arcade-default').click();
    await page.waitForTimeout(200);
    const first = await page.locator('.pg-arcade tbody tr').first().getAttribute('data-id');
    t.check('Default order puts Whack-a-Gem back first', first === 'whack', String(first));
    t.check('the Best heading no longer says it is sorted', (await page.locator('th[data-sort="best"]').getAttribute('aria-sort')) === 'none');
  },

  async achweekxp(t) {
    // Achievement XP this week: two unlocked now (10 XP each) show "20 XP from achievements this week."; an old unlock adds nothing.
    const page = await t.page({ seed: { achievements: { 'first-round': Date.now(), 'first-win': Date.now(), 'big-hit': Date.now() - 30 * 86400000 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-ach-week-xp').textContent()) || '').trim();
    t.check('two this week at 10 XP each, and an old unlock adds nothing', line === '20 XP from achievements this week.', line);
  },

  async weekxp(t) {
    // The weekly section says how much XP the weekly challenges have paid this week; a new week says nothing.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, xpClaimed: 80, games: [], plays: {}, claimed: [] } } });
    await open(page, t.base, '#/progress');
    t.check('80 XP claimed this week shows on the weekly section', ((await page.locator('.pg-week-xp').textContent()) || '').trim() === '80 XP claimed from weekly challenges this week.', await page.locator('.pg-week-xp').textContent());
    const fresh = await t.page({});
    await open(fresh, t.base, '#/progress');
    t.check('a new week says nothing', ((await fresh.locator('.pg-week-xp').textContent()) || '').trim() === '');
    // Claiming a met weekly challenge adds its XP to this week's total.
    const met = await t.page({ seed: { week: { start: W.weekStart(), rounds: 1000, payouts: 0, wagered: 0, xpClaimed: 0, games: [], plays: {}, claimed: [] } } });
    await open(met, t.base, '#/progress');
    const paid = await met.evaluate(async () => {
      const w = await import('/js/features/weekly.js');
      const st = await import('/js/store.js');
      const c = w.challengesFor(st.getState().week.start).find((x) => x.key === 'rounds');
      return st.claimWeekly(c);
    });
    await met.reload({ waitUntil: 'load' });
    await met.waitForTimeout(300);
    t.check('claiming a met challenge adds its XP to the week', ((await met.locator('.pg-week-xp').textContent()) || '').trim() === `${paid} XP claimed from weekly challenges this week.` && paid > 0, `${paid}: ${await met.locator('.pg-week-xp').textContent()}`);
  },

  async rewardpreview(t) {
    // A weekly row names its claim's XP before the goal is met ("Claim 40 XP when met") and drops "when met" once it is.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, xpClaimed: 0, games: [], plays: {}, claimed: [] } } });
    await open(page, t.base, '#/progress');
    const btn = page.locator('.pg-weekly-claim').first();
    const before = ((await btn.textContent()) || '').trim();
    t.check('before the goal, the button says it pays on being met', /^Claim \d+ XP when met$/.test(before), before);
    const met = await t.page({ seed: { week: { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, xpClaimed: 0, games: [], plays: {}, claimed: [] } } });
    await open(met, t.base, '#/progress');
    const after = ((await met.locator('.pg-weekly-claim').first().textContent()) || '').trim();
    t.check('once met, the button says Claim N XP', /^Claim \d+ XP$/.test(after), after);
  },

  async namesort(t) {
    // The Game heading sorts the rows by name: first click A to Z (Gem Catch first), second click Z to A (Whack-a-Gem first).
    const page = await t.page({ seed: { arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const first = () => page.locator('.pg-arcade tbody tr').first().getAttribute('data-id');
    await page.locator('button.arcade-sort[data-key="name"]').click();
    t.check('the first click sorts A to Z, so Gem Catch comes first', (await first()) === 'catch', String(await first()));
    await page.locator('button.arcade-sort[data-key="name"]').click();
    t.check('a second click reverses it, so Whack-a-Gem comes first', (await first()) === 'whack', String(await first()));
  },

  async rowcount(t) {
    // The Arcade table's line says how many games it lists; with the unplayed filter on it says how many are shown.
    const page = await t.page({ seed: { arcade: { best: {}, plays: 2, counts: { whack: 1, stack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const line = () => page.locator('.arcade-count').textContent();
    t.check('with no filter the line says "9 mini-games"', ((await line()) || '').trim() === '9 mini-games', await line());
    await page.locator('.arcade-unplayed').check();
    t.check('with the unplayed filter on it says "7 of 9 mini-games"', ((await line()) || '').trim() === '7 of 9 mini-games', await line());
  },

  async lastfivenewest(t) {
    // The Last five cell lists the newest score first: seeded [9, 4] (9 the older) reads "4 · 9".
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 2, counts: { whack: 2 }, recent: { whack: [9, 4] }, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const cell = ((await page.locator('tr[data-id="whack"] td.pg-recent').textContent()) || '').trim();
    t.check('the newest score comes first, then the rounded average', cell === '4 · 9 (avg 7)', cell);
  },

  async firstplayrow(t) {
    // An unplayed game's row says what its first play pays; a played game's row does not.
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 1, counts: { whack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const first = (id) => page.locator(`tr[data-id="${id}"] .arcade-first`);
    t.check('an unplayed game says its first play pays 15 XP', ((await first('catch').textContent()) || '').trim() === 'First: +15 XP', await first('catch').textContent().catch(() => 'missing'));
    t.check('a played game says nothing about a first play', (await first('whack').count()) === 0);
  },

  async allplaysline(t) {
    // The Progress page's arcade table ends with a total of plays across every mini-game.
    const page = await t.page({ seed: { arcade: { best: { whack: 42 }, plays: 9, counts: { whack: 4, stack: 3, memory: 2 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/progress');
    t.check('nine plays across the games show "All games: 9 plays."', ((await page.locator('.pg-bests-total').textContent()) || '').trim() === 'All games: 9 plays.', await page.locator('.pg-bests-total').textContent());
    const none = await t.page({});
    await open(none, t.base, '#/progress');
    t.check('no plays shows "All games: 0 plays."', ((await none.locator('.pg-bests-total').textContent()) || '').trim() === 'All games: 0 plays.');
  },

  async weeksort(t) {
    // The This week heading sorts by this week's plays: Stack Tower (4) first, then the zero-play games in list order (Gem Pairs).
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, xpClaimed: 0, games: ['whack', 'stack'], plays: { whack: 1, stack: 4 }, claimed: [] } } });
    await open(page, t.base, '#/arcade');
    const first = () => page.locator('.pg-arcade tbody tr').first().getAttribute('data-id');
    await page.locator('button.arcade-sort[data-key="week"]').click();
    t.check('the first click puts this week\'s most played game first', (await first()) === 'stack', String(await first()));
    await page.locator('button.arcade-sort[data-key="week"]').click();
    t.check('a second click reverses it: the first game with no plays this week comes first', (await first()) === 'memory', String(await first()));
  },

  async arcadechest(t) {
    // The Arcade page's header names what a daily chest pays, read from the store's limits.
    const page = await t.page();
    await open(page, t.base, '#/arcade');
    const line = ((await page.locator('.arcade-chest').textContent()) || '').trim();
    t.check('the Arcade page says daily chests pay 10 to 50 XP', line === 'Daily chests pay 10 to 50 XP.', line);
  },

  async recentlink(t) {
    // A played game's Last five cell links to the game's own screen; an unplayed game's cell is plain text.
    const page = await t.page({ seed: { arcade: { best: { whack: 9 }, plays: 1, counts: { whack: 1 }, recent: { whack: [9, 4] }, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const link = page.locator('tr[data-id="whack"] td.pg-recent a');
    t.check('the played game\'s scores link to its screen', (await link.count()) === 1 && (await link.getAttribute('href')) === '#/whack', String(await link.count()));
    t.check('an unplayed game\'s cell has no link', (await page.locator('tr[data-id="catch"] td.pg-recent a').count()) === 0);
  },

  async gamestoday(t) {
    // The Arcade header counts the games played today, from each game's last play day.
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const page = await t.page({ seed: { arcade: { best: {}, plays: 3, counts: { whack: 1, stack: 1, memory: 1 }, recent: {}, xp: 0, lastPlayed: { whack: today, stack: today, memory: '2026-11-20' } } } });
    await open(page, t.base, '#/arcade');
    const line = ((await page.locator('.arcade-today').textContent()) || '').trim();
    t.check('two games on today\'s date show "2 games played today."', line === '2 games played today.', line);
    const none = await t.page({});
    await open(none, t.base, '#/arcade');
    t.check('none today shows nothing', ((await none.locator('.arcade-today').textContent()) || '').trim() === '');
  },

  async floorcardline(t) {
    // The lobby card's progress block says how many days the floor has been opened: seeded 12 shows "12 days on the floor."
    const page = await t.page({ seed: { stats: { days: 12 } } });
    await open(page, t.base, '#/');
    const line = ((await page.locator('.pg-floor').first().textContent()) || '').trim();
    t.check('the lobby card says "12 days on the floor."', line === '12 days on the floor.', line);
  },

  async weekheader(t) {
    // The This week heading carries the week's total plays: seeded week plays of 3 and 1 read "This week (4)"; a fresh week reads "This week (0)".
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, xpClaimed: 0, games: ['whack', 'stack'], plays: { whack: 3, stack: 1 }, claimed: [] } } });
    await open(page, t.base, '#/arcade');
    const head = async () => ((await page.locator('th[data-sort="week"] button').textContent()) || '').trim();
    t.check('the This week heading totals the week', (await head()) === 'This week (4)', await head());
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    t.check('a fresh week reads "This week (0)"', ((await fresh.locator('th[data-sort="week"] button').textContent()) || '').trim() === 'This week (0)');
  },

  async weekdash(t) {
    // A row's This week cell reads a dash when the game has no plays this week, and the count once it has.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, xpClaimed: 0, games: ['whack'], plays: { whack: 3 }, claimed: [] } } });
    await open(page, t.base, '#/arcade');
    const cell = (id) => page.locator(`tr[data-id="${id}"] td.num`).nth(2).textContent();
    t.check('a game with three plays this week reads "3"', ((await cell('whack')) || '').trim() === '3', await cell('whack'));
    t.check('an unplayed game this week reads a dash', ((await cell('catch')) || '').trim() === '—', await cell('catch'));
  },

  async pickoverlay(t) {
    // A result overlay names the pick bonus once: after a pick play it says "Today's pick: +10 XP.", and the next result does not repeat it.
    const page = await t.page();
    await open(page, t.base, '#/stack');
    const out = await page.evaluate(async () => {
      const f = await import('/js/minigames/frame.js');
      const st = await import('/js/store.js');
      const p = await import('/js/features/pick.js');
      const fr = f.frame({ title: 'T', rules: 'r' });
      document.body.append(fr.el);
      st.recordArcade(p.dailyPickId(st.today()), 1, 10);
      fr.show('Result', 'You scored 1.', []);
      const first = fr.el.querySelector('.mg-pick')?.textContent || '';
      fr.show('Again', 'You scored 1.', []);
      const second = fr.el.querySelector('.mg-pick')?.textContent || '';
      return { first, second };
    });
    t.check('a pick play names its bonus on the result', out.first === "Today's pick: +10 XP.", JSON.stringify(out));
    t.check('the next result does not repeat it', out.second === '', JSON.stringify(out));
  },

  async memorypill(t) {
    // Gem Pairs' pill names its attempts: a best of 120 is 8 attempts; a best of 100 is 13.
    const page = await t.page({ seed: { arcade: { best: { memory: 120 }, plays: 1, counts: { memory: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const pill = ((await page.locator('a.tile[href="#/memory"] .tile-best').textContent()) || '').trim();
    t.check('a 120 best on Gem Pairs names 8 attempts', pill === 'Best 120 · 8 attempts', pill);
  },

  async stackpill(t) {
    // Stack Tower's best pill names its unit: a best of 12 reads "Best 12 slabs"; Whack-a-Gem keeps "Best 42".
    const page = await t.page({ seed: { arcade: { best: { stack: 12, whack: 42 }, plays: 2, counts: { stack: 1, whack: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const pill = async (id) => ((await page.locator(`a.tile[href="#/${id}"] .tile-best`).textContent()) || '').trim();
    t.check('Stack Tower\'s pill names its slabs', (await pill('stack')) === 'Best 12 slabs', await pill('stack'));
    t.check('Whack-a-Gem still shows "Best 42"', (await pill('whack')) === 'Best 42', await pill('whack'));
  },

  async reactionpill(t) {
    // Quick Draw's pill names its average: a best of 515 is about 85 ms.
    const page = await t.page({ seed: { arcade: { best: { reaction: 515 }, plays: 1, counts: { reaction: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const pill = ((await page.locator('a.tile[href="#/reaction"] .tile-best').textContent()) || '').trim();
    t.check('a 515 best on Quick Draw names about 85 ms', pill === 'Best 515 · about 85 ms', pill);
  },

  async triedcount(t) {
    // The progress card says how many of the nine mini-games have a first play: three played reads "3 of 9 mini-games tried".
    const page = await t.page({ seed: { arcade: { best: {}, plays: 3, counts: { whack: 1, stack: 1, memory: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const line = ((await page.locator('.pg-tried').first().textContent()) || '').trim();
    t.check('three games tried reads "3 of 9 mini-games tried"', line === '3 of 9 mini-games tried', line);
  },

  async perfectshare(t) {
    // The table's perfect line adds the best's share: a best of 75 for High Striker (150 perfect) reads "75 of 150 (50%)".
    const page = await t.page({ seed: { arcade: { best: { strike: 75 }, plays: 1, counts: { strike: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/arcade');
    const share = ((await page.locator('tr[data-id="strike"] .arcade-share').textContent()) || '').trim();
    t.check('a best of 75 shows its share of the perfect 150', share === '50% of 150', share);
    t.check('a played row does not repeat the perfect score', (await page.locator('tr[data-id="strike"] .arcade-perfect').count()) === 0);
    t.check('a game with no best shows no share', (await page.locator('tr[data-id="catch"] .arcade-share').count()) === 0);
  },

  async trynextbonus(t) {
    // The Try next line names the first-play bonus while the suggested game is unplayed; a played one drops it.
    const page = await t.page();
    await open(page, t.base, '#/arcade');
    const line = ((await page.locator('.arcade-next').textContent()) || '').trim();
    t.check('a new player\'s Try next line names the 15 XP first play', line.endsWith('· first play +15 XP'), line);
  },

  async echopill(t) {
    // Gem Echo's pill names its rounds: a best of 30 is four rounds (1 + 4 + 9 + 16); the perfect 204 is all eight.
    const page = await t.page({ seed: { arcade: { best: { echo: 30 }, plays: 1, counts: { echo: 1 }, recent: {}, xp: 0 } } });
    await open(page, t.base, '#/');
    const pill = ((await page.locator('a.tile[href="#/echo"] .tile-best').textContent()) || '').trim();
    t.check('a 30 best on Gem Echo names four rounds', pill === 'Best 30 · 4 rounds', pill);
  },

  async diggems(t) {
    // The Progress page counts the gems Gem Dig has given over all rounds: seeded 12 shows "Gem Dig: 12 gems found."; none shows 0.
    const page = await t.page({ seed: { stats: { gems: 12 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-dig-gems').textContent()) || '').trim();
    t.check('twelve lifetime gems show on the Progress page', line === 'Gem Dig: 12 gems found.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has found none', ((await fresh.locator('.pg-dig-gems').textContent()) || '').trim() === 'Gem Dig: 0 gems found.');
  },

  async echoroundsline(t) {
    // The Progress page counts the Gem Echo rounds cleared over all games: seeded 12 shows "Gem Echo: 12 rounds cleared."; none shows 0.
    const page = await t.page({ seed: { stats: { echoRounds: 12 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-echo-rounds').textContent()) || '').trim();
    t.check('twelve Gem Echo rounds cleared show on the Progress page', line === 'Gem Echo: 12 rounds cleared.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has cleared none', ((await fresh.locator('.pg-echo-rounds').textContent()) || '').trim() === 'Gem Echo: 0 rounds cleared.');
  },

  async memorypairs(t) {
    // The Progress page counts the pairs Gem Pairs has matched over all rounds: seeded 40 shows "Gem Pairs: 40 pairs found."
    const page = await t.page({ seed: { stats: { pairs: 40 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-memory-pairs').textContent()) || '').trim();
    t.check('forty lifetime pairs show on the Progress page', line === 'Gem Pairs: 40 pairs found.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has matched none', ((await fresh.locator('.pg-memory-pairs').textContent()) || '').trim() === 'Gem Pairs: 0 pairs found.');
  },

  async reactiontaps(t) {
    // The Progress page counts Quick Draw's timed taps over all rounds: seeded 35 shows "Quick Draw: 35 taps."
    const page = await t.page({ seed: { stats: { taps: 35 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-reaction-taps').textContent()) || '').trim();
    t.check('thirty-five lifetime taps show on the Progress page', line === 'Quick Draw: 35 taps.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has tapped none', ((await fresh.locator('.pg-reaction-taps').textContent()) || '').trim() === 'Quick Draw: 0 taps.');
  },

  async lockpickcracks(t) {
    // The Progress page counts Lockpick codes cracked over all rounds: seeded 3 shows "Lockpick: 3 codes cracked."
    const page = await t.page({ seed: { stats: { cracks: 3 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-lockpick-cracks').textContent()) || '').trim();
    t.check('three lifetime cracks show on the Progress page', line === 'Lockpick: 3 codes cracked.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has cracked none', ((await fresh.locator('.pg-lockpick-cracks').textContent()) || '').trim() === 'Lockpick: 0 codes cracked.');
  },

  async catchcrowns(t) {
    // The Progress page counts the crowns Gem Catch has given over all rounds: seeded 9 shows "Gem Catch: 9 crowns caught."
    const page = await t.page({ seed: { stats: { crowns: 9 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-catch-crowns').textContent()) || '').trim();
    t.check('nine lifetime crowns show on the Progress page', line === 'Gem Catch: 9 crowns caught.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has caught none', ((await fresh.locator('.pg-catch-crowns').textContent()) || '').trim() === 'Gem Catch: 0 crowns caught.');
  },

  async stackslabs(t) {
    // The Progress page counts the slabs Stack Tower has stacked over all rounds: seeded 120 shows "Stack Tower: 120 slabs stacked."
    const page = await t.page({ seed: { stats: { slabs: 120 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-stack-slabs').textContent()) || '').trim();
    t.check('120 lifetime slabs show on the Progress page', line === 'Stack Tower: 120 slabs stacked.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has stacked none', ((await fresh.locator('.pg-stack-slabs').textContent()) || '').trim() === 'Stack Tower: 0 slabs stacked.');
  },

  async perfectgames(t) {
    // The Progress page counts the perfect games (a top score) over all mini-games: seeded 2 shows "Perfect games: 2."
    const page = await t.page({ seed: { stats: { perfects: 2 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-perfects').textContent()) || '').trim();
    t.check('two lifetime perfect games show on the Progress page', line === 'Perfect games: 2.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has none', ((await fresh.locator('.pg-perfects').textContent()) || '').trim() === 'Perfect games: 0.');
  },

  async lockpickguessesline(t) {
    // The Progress page counts Lockpick guesses over all rounds: seeded 40 shows "Lockpick: 40 guesses made."
    const page = await t.page({ seed: { stats: { guesses: 40 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-guesses').textContent()) || '').trim();
    t.check('forty lifetime guesses show on the Progress page', line === 'Lockpick: 40 guesses made.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has made none', ((await fresh.locator('.pg-guesses').textContent()) || '').trim() === 'Lockpick: 0 guesses made.');
  },

  async echorounds(t) {
    // The Progress page counts Gem Echo rounds cleared over all games: seeded 12 shows "Gem Echo: 12 rounds cleared."
    const page = await t.page({ seed: { stats: { echoRounds: 12 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-echo-rounds').textContent()) || '').trim();
    t.check('twelve lifetime rounds show on the Progress page', line === 'Gem Echo: 12 rounds cleared.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has cleared none', ((await fresh.locator('.pg-echo-rounds').textContent()) || '').trim() === 'Gem Echo: 0 rounds cleared.');
  },

  async memorygames(t) {
    // The Progress page counts Gem Pairs games finished over all rounds: seeded 15 shows "Gem Pairs: 15 games finished."
    const page = await t.page({ seed: { stats: { memoryGames: 15 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-memory-games').textContent()) || '').trim();
    t.check('fifteen lifetime games show on the Progress page', line === 'Gem Pairs: 15 games finished.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has finished none', ((await fresh.locator('.pg-memory-games').textContent()) || '').trim() === 'Gem Pairs: 0 games finished.');
  },

  async catchgames(t) {
    // The Progress page counts Gem Catch games finished over all rounds: seeded 20 shows "Gem Catch: 20 games finished."
    const page = await t.page({ seed: { stats: { catchGames: 20 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-catch-games').textContent()) || '').trim();
    t.check('twenty lifetime Gem Catch games show on the Progress page', line === 'Gem Catch: 20 games finished.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has finished none', ((await fresh.locator('.pg-catch-games').textContent()) || '').trim() === 'Gem Catch: 0 games finished.');
  },

  async reactiongames(t) {
    // The Progress page counts Quick Draw games finished over all rounds: seeded 9 shows "Quick Draw: 9 games finished."
    const page = await t.page({ seed: { stats: { reactionGames: 9 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-reaction-games').textContent()) || '').trim();
    t.check('nine lifetime Quick Draw games show on the Progress page', line === 'Quick Draw: 9 games finished.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has finished none', ((await fresh.locator('.pg-reaction-games').textContent()) || '').trim() === 'Quick Draw: 0 games finished.');
  },

  async lockpickgames(t) {
    // The Progress page counts Lockpick games finished over all rounds: seeded 12 shows "Lockpick: 12 games finished."
    const page = await t.page({ seed: { stats: { lockpickGames: 12 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-lockpick-games').textContent()) || '').trim();
    t.check('twelve lifetime Lockpick games show on the Progress page', line === 'Lockpick: 12 games finished.', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player has finished none', ((await fresh.locator('.pg-lockpick-games').textContent()) || '').trim() === 'Lockpick: 0 games finished.');
  },

  async variety(t) {
    // Ten different games (table games with a round, plus mini-games with a play) unlock the achievement at load.
    const tables = ['dice', 'blackjack', 'roulette', 'crash', 'hilo', 'scratch', 'plinko', 'mines', 'keno', 'chuckaluck'];
    let page = await t.page({ seed: { games: Object.fromEntries(tables.slice(0, 7).map((id) => [id, { rounds: 1, wagered: 100, won: 0, biggest: 0 }])), arcade: { best: {}, plays: 3, counts: { whack: 1, stack: 1, memory: 1 } } } });
    await open(page, t.base, '#/');
    t.check('ten different games unlock Well traveled', !!(await state(page)).achievements['variety-10'], JSON.stringify(Object.keys((await state(page)).achievements)));
    page = await t.page({ seed: { games: Object.fromEntries(tables.slice(0, 6).map((id) => [id, { rounds: 1, wagered: 100, won: 0, biggest: 0 }])), arcade: { best: {}, plays: 3, counts: { whack: 1, stack: 1, memory: 1 } } } });
    await open(page, t.base, '#/');
    // Nothing is saved when nothing unlocks, so a missing save means no achievement.
    t.check('nine different games do not', !((await state(page))?.achievements || {})['variety-10']);
  },

  async dighints(t) {
    // Every empty cell dug shows how many gems touch it, checked against where the gems turn out to be.
    const page = await t.page();
    await open(page, t.base, '#/dig');
    await start(page);
    // all three gems can be the first three cells dug (about 1 in 2,300), leaving nothing to read: then another round
    let cells = [];
    for (let round = 0; round < 3 && !cells.some((c) => c.empty); round++) {
      if (round) {
        await page.locator('.mg-overlay button', { hasText: 'Play again' }).click();
        await page.waitForTimeout(START_GUARD);
      }
      for (let i = 0; i < 25; i++) {
        if (await page.locator('.mg-overlay:not([hidden]) h3').count()) break;
        await page.locator('.gd-cell').nth(i).click({ force: true, timeout: 2000 }).catch(() => {});
      }
      await finished(page, 6000);
      cells = await page.locator('.gd-cell').evaluateAll((els) => els.map((e) => ({ gem: e.matches('.gd-found, .gd-missed'), empty: e.matches('.gd-empty'), hint: e.querySelector('.gd-hint')?.textContent ?? null, label: e.getAttribute('aria-label') })));
    }
    const near = (i) => cells.filter((c, j) => c.gem && j !== i && Math.abs(Math.floor(j / 5) - Math.floor(i / 5)) <= 1 && Math.abs((j % 5) - (i % 5)) <= 1).length;
    const empties = cells.map((c, i) => ({ ...c, i })).filter((c) => c.empty);
    t.check('each dug empty cell shows the gems that touch it, and says so', empties.length > 0 && empties.every((c) => c.hint === String(near(c.i)) && new RegExp(`empty, ${near(c.i)} gems? touch`).test(c.label)), JSON.stringify(empties.slice(0, 3)));
    await page.locator('.mg-overlay button', { hasText: 'Play again' }).click();
    await page.waitForTimeout(300);
    t.check('a new field starts with no numbers', (await page.locator('.gd-hint').count()) === 0 && (await page.locator('.gd-cell').first().getAttribute('aria-label')) === 'Cell 1, 1');
  },

  async balanceline(t) {
    // The line above the chip history has a point for each of the newest moves and says its ends and range.
    const now = Date.now();
    const history = [10000, 9500, 10490, 9990].map((b, i) => ({ t: now - 4000 + i * 1000, k: i % 2 ? 'bet' : 'win', g: 'dice', a: 500, b }));
    const page = await t.page({ seed: { history } });
    await open(page, t.base, '#/progress');
    const points = ((await page.locator('.pg-line polyline').getAttribute('points').catch(() => '')) || '').trim().split(' ').map((p) => p.split(',').map(Number));
    t.check('one point per move, oldest at the left, a higher balance higher up', points.length === 4 && points.every((p, i) => !i || p[0] > points[i - 1][0]) && points[2][1] < points[0][1] && points[1][1] > points[0][1], JSON.stringify(points));
    const words = (await page.locator('.pg-balance figcaption').textContent().catch(() => '')) || '';
    t.check('its words name the ends and the range', words === 'Balance over the last 4 moves: ₿100.00 to ₿99.90. Lowest ₿95.00, highest ₿104.90.', words);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('with no history there is no line', (await fresh.locator('.pg-balance').count()) === 0);
  },

  async nextstar(t) {
    // A result card says how many stars the best score has and what the next one takes.
    const page = await t.page({ seed: { arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    await open(page, t.base, '#/memory');
    t.check('the start card has no star line', (await page.locator('.mg-stars').count()) === 0);
    await start(page);
    await page.waitForTimeout(200);
    await solvePairs(page, false);
    const line = ((await page.locator('.mg-stars').textContent().catch(() => '')) || '').trim();
    t.check('a perfect run earns all three stars', /All 3 stars\./.test(line) && (await page.locator('.mg-star-row i.on').count()) === 3, line);
    const low = await t.page({ seed: { arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    await open(low, t.base, '#/memory');
    await start(low);
    await low.waitForTimeout(200);
    // one wrong pair first, so the run scores 116 and the old best's two stars stay two
    const faces = await low.locator('.gp-card img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    const other = faces.findIndex((f) => f !== faces[0]);
    await low.locator('.gp-card').nth(0).click();
    await low.locator('.gp-card').nth(other).click();
    await low.waitForTimeout(1000);
    await solvePairs(low, false);
    const two = ((await low.locator('.mg-stars').textContent().catch(() => '')) || '').trim();
    t.check('short of the top it names the next star', /2 of 3 stars\. Next at 120 points\./.test(two) && (await low.locator('.mg-star-row i.on').count()) === 2, two);
  },

  async strikemark(t) {
    // The gauge keeps a line where this game's best swing stopped.
    const page = await t.page();
    await open(page, t.base, '#/strike');
    t.check('no line before a swing', !(await page.locator('.hs-best').isVisible()));
    await start(page);
    const stops = [];
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(() => document.querySelector('.hs-gauge').dataset.live === '1', null, { timeout: 8000 });
      await page.waitForTimeout(150 + i * 130);
      await page.locator('.hs-gauge').dispatchEvent('pointerdown', { button: 0, isPrimary: true });
      await page.waitForFunction(() => document.querySelector('.hs-gauge').dataset.live === '0', null, { timeout: 4000 }).catch(() => {});
      stops.push(Number(await page.locator('.hs-gauge').getAttribute('data-pos')));
    }
    const closest = stops.reduce((a, b) => (Math.abs(b - 50) < Math.abs(a - 50) ? b : a));
    const at = await page.locator('.hs-best').evaluate((e) => parseFloat(e.style.bottom));
    t.check('the line is at the stop closest to the middle', (await page.locator('.hs-best').isVisible()) && at === closest, JSON.stringify({ stops, at }));
  },

  async echolongest(t) {
    // A broken round's card names the longest sequence repeated in full, read from the best score.
    const page = await t.page();
    await open(page, t.base, '#/echo');
    const runs = await page.evaluate(async () => { const m = await import('/js/minigames/echo.js'); return [0, 1, 4, 5, 13, 14, 60, 204].map(m.longestRun); });
    t.check('rounds cleared are read back from a score', JSON.stringify(runs) === JSON.stringify([0, 1, 1, 2, 2, 3, 5, 8]), JSON.stringify(runs));
    const seeded = await t.page({ seed: { arcade: { best: { echo: 60 }, plays: 1, counts: { echo: 1 } } } });
    await open(seeded, t.base, '#/echo');
    await start(seeded);
    await seeded.waitForFunction(() => /your turn/i.test(document.querySelector('.ge-status').textContent), null, { timeout: 15000 });
    // four pads cannot all be the first gem: tap until one is wrong
    for (let i = 0; i < 4 && !(await seeded.locator('.mg-overlay:not([hidden]) h3').count()); i++) {
      if (/your turn/i.test(await seeded.locator('.ge-status').textContent())) await seeded.locator('.ge-pad').nth(i).click({ force: true });
      await seeded.waitForTimeout(1900);
    }
    await finished(seeded, 8000);
    const text = await overlayText(seeded);
    t.check('the result names the longest run so far', /Longest run so far: 5 gems\./.test(text), text);
  },

  async weekbest(t) {
    // A card whose best was set this week says so; an older best does not. A new best records its day.
    const page = await t.page({ seed: { arcade: { best: { whack: 40, stack: 12 }, plays: 2, counts: { whack: 1, stack: 1 }, bestOn: { whack: today(), stack: '2020-01-06' } } } });
    await open(page, t.base, '#/arcade');
    const marked = () => page.locator('.arcade-card:has(.arcade-ribbon.record)').evaluateAll((els) => els.map((e) => e.dataset.id));
    t.check('only the best set this week is marked', JSON.stringify(await marked()) === JSON.stringify(['whack']), JSON.stringify(await marked()));
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('stack', 30, 5); m.recordArcade('memory', 0, 5); });
    const on = (await state(page)).arcade.bestOn;
    t.check('a new best records today, a score of nothing does not', on.stack === today() && !('memory' in on), JSON.stringify(on));
  },

  async goldgem(t) {
    // The rare golden gem: with the dice pinned to its band it shows, and a tap scores 50.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.62; });
    await open(page, t.base, '#/whack');
    await start(page);
    const gold = page.locator('.wg-hole.up:has(.wg-item.gold)').first();
    await gold.waitFor({ timeout: 5000 }).catch(() => {});
    t.check('a golden gem shows', (await gold.count()) === 1);
    await gold.dispatchEvent('pointerdown', { button: 0, isPrimary: true }).catch(() => {});
    t.check('and is worth 50', (await page.locator('.mg-score').textContent()) === '50', await page.locator('.mg-score').textContent());
  },

  async thirdstar(t) {
    // The round that earns a third star says so; the next perfect round does not say it again.
    const page = await t.page({ seed: { arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    await open(page, t.base, '#/memory');
    await start(page);
    await page.waitForTimeout(200);
    await solvePairs(page, false);
    const first = ((await page.locator('.mg-stars').textContent()) || '').trim();
    t.check('the card that earns it says so', /Third star! All 3 stars\./.test(first), first);
    await page.locator('.mg-overlay button', { hasText: 'Play again' }).click();
    await page.waitForTimeout(600);
    await solvePairs(page, false);
    const again = ((await page.locator('.mg-stars').textContent()) || '').trim();
    t.check('the next one only counts them', /All 3 stars\./.test(again) && !/Third star/.test(again), again);
  },

  async progstars(t) {
    // The Progress page's mini-game table shows each best's stars, and leaves its words as they were.
    const page = await t.page({ seed: { arcade: { best: { whack: 40, memory: 120 }, plays: 2, counts: { whack: 1, memory: 1 } } } });
    await open(page, t.base, '#/progress');
    const stars = await page.locator('.pg-bests .pg-stars').evaluateAll((els) => els.map((e) => [e.closest('tr').querySelector('a').getAttribute('href'), e.getAttribute('aria-label'), getComputedStyle(e, '::before').content]));
    t.check('each played game has its stars', JSON.stringify(stars) === JSON.stringify([['#/whack', '2 of 3 stars', '"★★"'], ['#/memory', '3 of 3 stars', '"★★★"']]), JSON.stringify(stars));
  },

  async stackrun(t) {
    // Two perfect drops one after another are named; the drop is pressed on the frame the slab lines up.
    const page = await t.page();
    await open(page, t.base, '#/stack');
    await start(page);
    const said = await page.evaluate(() => new Promise((done) => {
      const lines = [];
      new MutationObserver(() => { const e = document.querySelector('.st-run'); if (e && lines.at(-1) !== e.textContent) lines.push(e.textContent); }).observe(document.querySelector('.mg-board'), { childList: true, subtree: true });
      const began = performance.now();
      let wait = 0;
      const step = () => {
        const moving = document.querySelector('.st-moving');
        const under = moving?.previousElementSibling;
        if (wait > 0) wait -= 1;
        else if (moving && under && Math.abs(parseFloat(moving.style.left) - parseFloat(under.style.left)) < 2.4) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
          wait = 8;
        }
        if (lines.length >= 2 || performance.now() - began > 30000) done(lines);
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }));
    t.check('the second and third perfect drops are counted in a row', JSON.stringify(said.slice(0, 2)) === JSON.stringify(['2 in a row', '3 in a row']), JSON.stringify(said));
  },

  async catchtrail(t) {
    // A falling gem carries a trail that is longer the faster it falls.
    const trail = async (r) => {
      const page = await t.page();
      await page.addInitScript((v) => { Math.random = () => v; }, r);
      await open(page, t.base, '#/catch');
      await start(page);
      return page.locator('.gc-item').first().evaluate((e) => parseFloat(e.style.getPropertyValue('--trail')));
    };
    const [slow, fast] = [await trail(0.3), await trail(0.99)];
    t.check('a faster gem has a longer trail', fast > slow, JSON.stringify({ slow, fast }));
  },

  async firstguess(t) {
    // A code cracked with the first guess is named as such. With the dice at zero the code is 0 0 0.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0; });
    await open(page, t.base, '#/lockpick');
    await start(page);
    for (const d of await page.locator('.lp-digit').all()) await d.selectOption('0');
    await page.locator('.lp-try').click();
    await finished(page, 6000);
    const heading = (await page.locator('.mg-overlay h3').textContent()) || '';
    t.check('the card calls it a first-guess crack', heading === 'First-guess crack!', heading);
    const text = await overlayText(page);
    t.check('and says one guess, 100 points', /after 1 guess: 100 points/.test(text), text);
  },

  async pairsrecord(t) {
    // Gem Pairs' start card names the best run in attempts; with no best it says nothing of one.
    const page = await t.page({ seed: { arcade: { best: { memory: 112 }, plays: 1, counts: { memory: 1 } } } });
    await open(page, t.base, '#/memory');
    const text = await overlayText(page);
    t.check('a best of 112 reads as 10 attempts', / Your best: 10 attempts\.$/.test(text), text);
    const fresh = await t.page();
    await open(fresh, t.base, '#/memory');
    t.check('a new player is told of no best', !/Your best/.test(await overlayText(fresh)));
  },

  async nearstar(t) {
    // One press puts the games closest to their next star first; another puts the cards back.
    const page = await t.page({ seed: { arcade: { best: { whack: 95, stack: 6, memory: 120, dig: 30 }, plays: 4, counts: { whack: 1, stack: 1, memory: 1, dig: 1 } } } });
    await open(page, t.base, '#/arcade');
    const order = () => page.locator('.arcade-card').evaluateAll((els) => els.map((e) => e.dataset.id));
    const before = await order();
    await page.locator('.arcade-near').click();
    const after = await order();
    t.check('nearest first, a finished game last', JSON.stringify(after.slice(0, 3)) === JSON.stringify(['whack', 'stack', 'dig']) && after.at(-1) === 'memory', JSON.stringify(after));
    await page.locator('.arcade-near').click();
    t.check('a second press restores the order', JSON.stringify(await order()) === JSON.stringify(before), JSON.stringify(await order()));
  },

  async lockednear(t) {
    // With "Locked only" ticked, the goal nearest to done is listed first.
    const page = await t.page({ seed: { stats: { rounds: 90 } } });
    await open(page, t.base, '#/progress');
    await page.locator('.pg-locked-box').check();
    const first = () => page.locator('.pg-achs .pg-ach:visible strong').first().textContent();
    const shares = await page.locator('.pg-achs .pg-ach:visible').evaluateAll((els) => els.map((e) => { const i = e.querySelector('[role="progressbar"]'); return i ? Number(i.getAttribute('aria-valuenow')) / Number(i.getAttribute('aria-valuemax')) : 0; }));
    t.check('locked goals run from nearest to furthest', shares.length > 5 && shares.every((v, i) => !i || v <= shares[i - 1] + 1e-9) && shares[0] >= 0.89, JSON.stringify({ first: await first(), shares: shares.slice(0, 6) }));
    await page.locator('.pg-locked-box').uncheck();
    t.check('unticked, the list is in its own order again', (await first()) === 'First round', await first());
  },

  async lastweek(t) {
    // A week that ended with play is looked back on; a new player sees no such line.
    const page = await t.page({ seed: { week: { start: '2020-01-06', rounds: 42, payouts: 3, wagered: 100, games: ['whack', 'dig'], xpClaimed: 80, claimed: [] } } });
    await open(page, t.base, '#/progress');
    const line = (await page.locator('.pg-last-week').textContent().catch(() => '')) || '';
    t.check('the ended week is named with its counts', line.replace(/\u00a0/g, ' ') === 'Your last week here: 42 table rounds, 2 mini-games, 80 XP from challenges.', line);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('it is still there after a reload', (await page.locator('.pg-last-week').count()) === 1);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('a new player sees no last week', (await fresh.locator('.pg-last-week').count()) === 0);
  },

  async digspare(t) {
    // With every gem found early the card says how many digs were left. With the dice at zero and a counter the gems are
    // the first three cells.
    const page = await t.page();
    await page.addInitScript(() => { let i = 0; Math.random = () => (i++ % 3) / 25 + 0.001; });
    await open(page, t.base, '#/dig');
    await start(page);
    for (let i = 0; i < 3; i++) await page.locator('.gd-cell').nth(i).click();
    await finished(page, 6000);
    const text = await overlayText(page);
    t.check('three gems in three digs leaves nine', / in 3 digs: 90 points and \d+ XP\. 9 digs to spare\.$/.test(text), text);
  },

  async trophyshelf(t) {
    // The three unlocks that paid the most XP stand on a shelf; with fewer than three there is no shelf.
    const page = await t.page({ seed: { achievements: { 'first-round': 400, 'first-win': 300, 'rounds-1000': 100, 'time-10h': 200 } } });
    await open(page, t.base, '#/progress');
    const names = await page.locator('.pg-shelf strong').allTextContents();
    const xp = (await page.locator('.pg-shelf li span.small').allTextContents()).map((s) => parseInt(s.slice(1), 10));
    t.check('three trophies, the biggest first', names.length === 3 && xp.every((v, i) => !i || v <= xp[i - 1]) && names.includes('Night shift'), JSON.stringify({ names, xp }));
    const two = await t.page({ seed: { achievements: { 'first-round': 400, 'first-win': 300 } } });
    await open(two, t.base, '#/progress');
    t.check('two unlocks make no shelf', (await two.locator('.pg-shelf').count()) === 0);
    t.check('the table challenge says what counts', /Every round you bet on counts/.test((await two.locator('.pg-counts').textContent()) || ''));
  },

  async lockright(t) {
    // A digit a guess found right is marked; changing it takes the mark off. With the dice at zero the code is 0 0 0.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0; });
    await open(page, t.base, '#/lockpick');
    await start(page);
    const digits = page.locator('.lp-digit');
    await digits.nth(0).selectOption('0');
    await page.locator('.lp-try').click();
    const marked = () => digits.evaluateAll((els) => els.map((e) => e.classList.contains('right')));
    t.check('only the right digit is marked, and keeps its value', JSON.stringify(await marked()) === '[true,false,false]' && (await digits.nth(0).inputValue()) === '0' && (await digits.nth(0).getAttribute('aria-label')) === 'Digit 1, right', JSON.stringify(await marked()));
    await digits.nth(0).selectOption('3');
    t.check('changed, it loses the mark', JSON.stringify(await marked()) === '[false,false,false]');
    await digits.nth(0).selectOption('0');
    t.check('changed back, it has it again', JSON.stringify(await marked()) === '[true,false,false]');
  },

  async stackmarks(t) {
    // The tenth slab wears its height. Each drop is pressed on the frame the slab lines up.
    const page = await t.page();
    await open(page, t.base, '#/stack');
    await start(page);
    const marks = await page.evaluate(() => new Promise((done) => {
      const began = performance.now();
      let wait = 0;
      const step = () => {
        const moving = document.querySelector('.st-moving');
        const under = moving && [...document.querySelectorAll('.st-block:not(.st-moving)')].at(-1);
        if (wait > 0) wait -= 1;
        else if (moving && under && Math.abs(parseFloat(moving.style.left) - parseFloat(under.style.left)) < 4) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
          wait = 6;
        }
        const found = [...document.querySelectorAll('.st-mark')].map((e) => e.textContent);
        if (found.length || performance.now() - began > 40000 || !moving) done(found);
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }));
    t.check('the tenth slab is marked 10', JSON.stringify(marks) === '["10"]', JSON.stringify(marks));
  },

  async crownflash(t) {
    // A caught crown turns the basket gold. With the dice pinned every drop is a crown near the left.
    const run = async (seed) => {
      const page = await t.page(seed ? { seed } : {});
      await page.addInitScript(() => { Math.random = () => 0.2; });
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, t.base, '#/catch');
      await start(page);
      await page.evaluate(() => {
        window.__gold = 0;
        const basket = document.querySelector('.gc-basket');
        new MutationObserver(() => { if (basket.classList.contains('gold')) window.__gold += 1; }).observe(basket, { attributes: true, attributeFilter: ['class'] });
      });
      // The pointer puts the basket under the drops (every one falls at x = 54 of 300 with this dice), however slow the machine:
      // a key held for a set time moves it further when the release is late.
      const box = await page.locator('.gc-field').boundingBox();
      await page.mouse.move(box.x + (68 / 300) * box.width, box.y + box.height - 20);
      await page.waitForFunction(() => Number(document.querySelector('.mg-score').textContent) >= 30, null, { timeout: 12000 }).catch(() => {});
      return page.evaluate(() => ({ gold: window.__gold, score: Number(document.querySelector('.mg-score').textContent) }));
    };
    const plain = await run();
    t.check('a caught crown flashes the basket', plain.score >= 30 && plain.gold > 0, JSON.stringify(plain));
    const calm = await run({ settings: { reducedEffects: true } });
    t.check('not with fewer flashes', calm.score >= 30 && calm.gold === 0, JSON.stringify(calm));
  },

  async quickesttap(t) {
    // The start card names the quickest tap on record, and a quicker one replaces it.
    const page = await t.page({ seed: { stats: { quickest: 9000 } } });
    await open(page, t.base, '#/reaction');
    t.check('the start card names the quickest tap', /Quickest tap on record: 9000 ms\.$/.test(await overlayText(page)), await overlayText(page));
    await start(page);
    await page.waitForSelector('.qd-pad.go', { timeout: 10000 });
    await page.waitForTimeout(200);
    await page.locator('.qd-pad').dispatchEvent('pointerdown', { button: 0, isPrimary: true });
    const got = (await state(page)).stats.quickest;
    t.check('a quicker tap replaces it', got >= 100 && got < 9000, String(got));
    const moved = await page.evaluate(async () => { const m = await import('/js/store.js'); const file = m.exportProgress(); file.stats.quickest = 110; m.importProgress(file); return m.getState().stats.quickest; });
    t.check('an import keeps the quicker of the two', moved === 110, String(moved));
    const fresh = await t.page();
    await open(fresh, t.base, '#/reaction');
    t.check('with no tap yet nothing is claimed', !/quickest/i.test(await overlayText(fresh)));
  },

  async chesttoast(t) {
    // The second chest of a week says it is the second.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, chests: 1, games: [], claimed: [] } } });
    await open(page, t.base, '#/');
    await watchRewards(page);
    await page.locator('.pg-strip-chest').click();
    await page.waitForTimeout(200);
    const said = (await rewardsSeen(page)).toasts.join(' | ');
    t.check('the toast counts the week\'s chests', /The chest held \d+ XP · your 2nd this week/.test(said), said);
  },

  async newtoday(t) {
    // A best set today is marked on the Progress page's table; an older one is not.
    const page = await t.page({ seed: { arcade: { best: { whack: 40, stack: 12 }, plays: 2, counts: { whack: 1, stack: 1 }, bestOn: { whack: today(), stack: '2020-01-06' } } } });
    await open(page, t.base, '#/progress');
    const marked = await page.locator('.pg-bests tr:has(.pg-new-today) a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    t.check('only today\'s best is marked', JSON.stringify(marked) === '["#/whack"]', JSON.stringify(marked));
    const card = await page.locator('.pg-daily').evaluate((e) => getComputedStyle(e, '::after').content);
    t.check('the Today card carries no such mark', card === 'none' || card === 'normal', card);
  },

  async foundrow(t) {
    // Each pair found adds its symbol to the row under the grid; a new deal empties it.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    const faces = await page.locator('.gp-card img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    const pairs = [...new Set(faces)].slice(0, 2).map((src) => faces.flatMap((f, i) => (f === src ? [i] : [])));
    for (const [a, b] of pairs) {
      await page.locator('.gp-card').nth(a).click();
      await page.locator('.gp-card').nth(b).click();
      await page.waitForTimeout(600);
    }
    const row = await page.locator('.gp-found img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    const want = pairs.map(([a]) => faces[a]);
    t.check('two matches show their two symbols in order', JSON.stringify(row) === JSON.stringify(want) && (await page.locator('.gp-found').getAttribute('aria-label')) === 'Pairs found: 2 of 8', JSON.stringify({ row, want }));
  },

  async stripgoals(t) {
    // With nothing to claim, the lobby strip says how many of the week's challenges are done; with nothing done, nothing.
    const W = await weekly();
    const list = W.challengesFor(W.weekStart());
    const first = list[0];
    const week = { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, chests: 0, games: [], claimed: [first.id] };
    if (first.key === 'games') week.games = ['whack', 'stack', 'catch', 'memory', 'dig'];
    else week[first.key] = first.goal;
    const page = await t.page({ seed: { week } });
    await open(page, t.base, '#/');
    const goals = page.locator('.pg-strip-goals');
    t.check('the strip reads Weekly 1 of 3', (await goals.isVisible()) && (await goals.textContent()) === 'Weekly 1 of 3' && (await goals.getAttribute('aria-label')) === '1 of 3 weekly challenges done this week', await goals.textContent());
    const fresh = await t.page();
    await open(fresh, t.base, '#/');
    t.check('a week with nothing done says nothing', !(await fresh.locator('.pg-strip-goals').isVisible()));
  },

  async nearnext(t) {
    // The lobby card names the locked achievement closest to done once one is at least half way.
    const page = await t.page({ seed: { achievements: { 'first-round': 1, 'first-win': 2 }, stats: { rounds: 90 } } });
    await open(page, t.base, '#/');
    const line = ((await page.locator('.pg-next').textContent()) || '').replace(/\u00a0/g, ' ');
    t.check('the card names the goal 90 of 100 done', /^Next: .+90 of 100/.test(line), line);
  },

  async echoagain(t) {
    // A broken round offers to play the sequence once more; the card steps aside and comes back as it was.
    // with a best on record the card also names the longest run: the fullest this card gets
    const page = await t.page({ seed: { arcade: { best: { echo: 120 }, plays: 1, counts: { echo: 1 } } } });
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, t.base, '#/echo');
    await start(page);
    await page.waitForFunction(() => /your turn/.test(document.querySelector('.ge-status').textContent), null, { timeout: 8000 });
    await page.locator('.ge-pad').nth(1).click();
    await finished(page, 8000);
    const before = await overlayText(page);
    const room = await page.locator('.mg-overlay').evaluate((e) => ({ over: e.scrollHeight - e.clientHeight, buttons: [...e.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)) }));
    const spill = await page.locator('.mg-overlay button').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
    t.check('no label runs over its button', spill.length === 0, JSON.stringify(spill));
    t.check('at 320 px all three buttons are on the card, each 44 px or more', room.over <= 0 && room.buttons.length === 3 && room.buttons.every((v) => v >= 44), JSON.stringify(room));
    await page.evaluate(() => {
      window.__lit = [];
      document.querySelectorAll('.ge-pad').forEach((p, i) => new MutationObserver(() => { if (p.classList.contains('on')) window.__lit.push([i, document.querySelector('.mg-overlay').hidden]); }).observe(p, { attributes: true, attributeFilter: ['class'] }));
    });
    await page.evaluate(() => { window.__sfxLog = []; });
    await page.locator('.mg-overlay button', { hasText: 'Show again' }).click();
    await finished(page, 8000);
    const heard = (await page.evaluate(() => window.__sfxLog)).map((e) => e.name);
    t.check('no round-start sound: the card only stepped aside', !heard.includes('chip') && heard.includes('chime'), JSON.stringify(heard));
    const once = await page.locator('.mg-voice').textContent();
    await page.locator('.mg-overlay button', { hasText: 'Show again' }).click();
    const twice = await page.locator('.mg-voice').textContent();
    t.check('a second showing is said too, as new words to a screen reader', /^Round \d+: /.test(once) && twice !== once && twice.trim() === once, JSON.stringify([once, twice]));
    await finished(page, 8000);
    const lit = await page.evaluate(() => window.__lit);
    t.check('the missed gem lights with the card away', lit.some(([i, away]) => i === 0 && away), JSON.stringify(lit));
    const marks = await page.locator('.ge-pad').evaluateAll((els) => els.map((e) => ['answer', 'wrong'].filter((c) => e.classList.contains(c)).join('')));
    t.check('the card and the marks come back as they were', (await overlayText(page)) === before && JSON.stringify(marks) === '["answer","wrong","",""]', JSON.stringify(marks));
  },

  async crownresult(t) {
    // The result counts the crowns caught. With the dice pinned every drop is a crown near the left.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.2; });
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, t.base, '#/catch');
    await start(page);
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(400);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(110);
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(() => Number(document.querySelector('.mg-score').textContent) >= 30, null, { timeout: 12000 }).catch(() => {});
    await page.keyboard.down('ArrowRight');
    await finished(page, 30000);
    await page.keyboard.up('ArrowRight');
    const text = await overlayText(page);
    const m = text.match(/caught (\d+) points.* (\d+) crowns? among them\./);
    t.check('the crowns are counted', !!m && Number(m[2]) * 30 === Number(m[1]), text);
  },

  async stackbestrun(t) {
    // Two perfect drops, then drops well off until the tower falls: the card names the run of two.
    const page = await t.page();
    await open(page, t.base, '#/stack');
    await start(page);
    await page.evaluate(() => new Promise((done) => {
      const began = performance.now();
      let wait = 0;
      let drops = 0;
      const step = () => {
        const moving = document.querySelector('.st-moving');
        if (!moving || performance.now() - began > 40000) return done();
        const under = [...document.querySelectorAll('.st-block:not(.st-moving):not(.st-chip)')].at(-1);
        const off = Math.abs(parseFloat(moving.style.left) - parseFloat(under.style.left));
        if (wait > 0) wait -= 1;
        else if (drops < 2 ? off <= 2.4 : off > 55) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
          drops += 1;
          wait = 6;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }));
    await finished(page, 8000);
    const text = await overlayText(page);
    t.check('the card names the run of two', /Longest perfect run: 2 in a row\.$/.test(text), text);
  },

  async lockspare(t) {
    // A crack says how many guesses were left. With the dice at zero the code is 0 0 0.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0; });
    await open(page, t.base, '#/lockpick');
    await start(page);
    for (const d of await page.locator('.lp-digit').all()) await d.selectOption('0');
    await page.locator('.lp-try').click();
    await finished(page, 6000);
    const text = await overlayText(page);
    t.check('a first-guess crack leaves nine to spare', /after 1 guess: 100 points and \d+ XP\. 9 guesses to spare\./.test(text), text);
  },

  async lastround(t) {
    // Quick Draw names the change from the last round's points; a first round names none. Each tap waits 300 ms after green.
    const run = async (recent) => {
      const page = await t.page(recent ? { seed: { arcade: { best: { reaction: recent }, plays: 1, counts: { reaction: 1 }, recent: { reaction: [recent] } } } } : {});
      await open(page, t.base, '#/reaction');
      await start(page);
      // tapped from inside the page, 200 ms after each green: a round trip from here would count as reaction time
      await page.evaluate(() => {
        const pad = document.querySelector('.qd-pad');
        let green = false;
        new MutationObserver(() => {
          const now = pad.classList.contains('go');
          if (now && !green) setTimeout(() => pad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true })), 200);
          green = now;
        }).observe(pad, { attributes: true, attributeFilter: ['class'] });
      });
      await finished(page, 30000);
      return overlayText(page);
    };
    const after = await run(5);
    const m = after.match(/: (\d+) points and \d+ XP\. (\d+) points more than last time\./);
    t.check('the change from the last round is named', !!m && Number(m[1]) - 5 === Number(m[2]), after);
    const first = await run();
    t.check('a first round compares with nothing', !/last time/.test(first), first);
  },

  async whackgold(t) {
    // The result counts the golden gems. With the dice pinned in the golden band every pop is one.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.63; });
    await open(page, t.base, '#/whack');
    await start(page);
    await page.evaluate(() => new Promise((done) => {
      let hits = 0;
      const step = () => {
        const up = [...document.querySelectorAll('.wg-hole')].find((h) => h.querySelector('img') && !h.dataset.done);
        if (up) {
          up.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
          hits += 1;
        }
        if (hits >= 2 || !document.querySelector('.mg-overlay').hidden) return done();
        requestAnimationFrame(step);
      };
      step();
    }));
    const got = Number(await page.locator('.mg-score').textContent());
    await finished(page, 40000);
    const text = await overlayText(page);
    const m = text.match(/You scored (\d+).* (\d+) golden gems? among them\./);
    t.check('the golden gems are counted', got >= 50 && !!m && Number(m[2]) * 50 === Number(m[1]), text + ' | ' + got);
  },

  async cardwhen(t) {
    // A card says the day its best was set, when that is on record; the page counts the stars earned.
    const page = await t.page({ seed: { arcade: { best: { whack: 40, lockpick: 90, stack: 6 }, plays: 3, counts: { whack: 1, lockpick: 1, stack: 1 }, bestOn: { whack: today(), lockpick: '2020-03-09' } } } });
    await open(page, t.base, '#/arcade');
    const when = (id) => page.locator(`.arcade-card[data-id="${id}"] .arcade-card-when`).allTextContents();
    t.check('today and an older day read, a best with no day says nothing', (await when('whack'))[0] === 'Set today' && (await when('lockpick'))[0] === 'Set Mar 9' && (await when('stack')).length === 0, JSON.stringify([await when('whack'), await when('lockpick'), await when('stack')]));
    const total = await page.locator('.arcade-star-total').textContent();
    t.check('the stars are counted over all nine', total === '6 of 27 stars earned.', total);
  },

  async strikeclose(t) {
    // High Striker's card names the closest of the five swings. Each stop is read from the gauge itself.
    const page = await t.page();
    await open(page, t.base, '#/strike');
    await start(page);
    const stops = [];
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction(() => document.querySelector('.hs-gauge').dataset.live === '1', null, { timeout: 6000 });
      await page.waitForTimeout(150 + i * 90);
      await page.locator('.hs-gauge').dispatchEvent('pointerdown', { button: 0, isPrimary: true });
      stops.push(Number(await page.locator('.hs-gauge').getAttribute('data-pos')));
    }
    await finished(page, 8000);
    const off = Math.round(Math.min(...stops.map((s) => Math.abs(s - 50))));
    const text = await overlayText(page);
    t.check('the closest swing is named', text.endsWith(off === 0 ? 'Closest swing: dead middle.' : `Closest swing: ${off} from the middle.`), text + ' | ' + JSON.stringify(stops));
  },

  async tallest(t) {
    const page = await t.page({ seed: { arcade: { best: { stack: 12 }, plays: 1, counts: { stack: 1 } } } });
    await open(page, t.base, '#/stack');
    t.check('the start card names the tallest tower', /Your tallest tower: 12 slabs\.$/.test(await overlayText(page)), await overlayText(page));
    const fresh = await t.page();
    await open(fresh, t.base, '#/stack');
    t.check('a new player is told of no tower', !/tallest/.test(await overlayText(fresh)));
  },

  async perfectpairs(t) {
    // Eight attempts, all matching: the card says it was perfect.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    const faces = await page.locator('.gp-card img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    for (const src of new Set(faces)) {
      for (const i of faces.flatMap((f, i) => (f === src ? [i] : []))) await page.locator('.gp-card').nth(i).click();
      await page.waitForTimeout(500);
    }
    await finished(page, 8000);
    const heading = await page.locator('.mg-overlay h3').textContent();
    t.check('eight matching picks are a perfect game', heading === 'Perfect pairs' && /in 8 attempts/.test(await overlayText(page)), heading);
  },

  async biggestchest(t) {
    // The chest row names the biggest chest, kept as chests are opened.
    const page = await t.page({ seed: { stats: { chests: 3, chestXp: 60, chestBest: 200 } } });
    await open(page, t.base, '#/progress');
    const line = () => page.locator('.pg-chest-best').textContent();
    t.check('the biggest chest reads', (await line()) === 'Biggest on record: 200 XP.', await line());
    await page.locator('.pg-chest-open').click();
    t.check('a smaller chest leaves it', (await line()) === 'Biggest on record: 200 XP.', await line());
    const older = await t.page({ seed: { stats: { chests: 30, chestXp: 900, chestBest: 12 } } });
    await open(older, t.base, '#/progress');
    t.check('a record below the average is left out, as an older chest was bigger', (await older.locator('.pg-chest-best').count()) === 0);
    const fresh = await t.page();
    await open(fresh, t.base, '#/progress');
    t.check('before the first chest there is no such line', (await fresh.locator('.pg-chest-best').count()) === 0);
    await fresh.locator('.pg-chest-open').click();
    const xp = (await state(fresh)).stats.chestBest;
    t.check('the first chest is the biggest so far', xp > 0 && (await fresh.locator('.pg-chest-best').textContent()) === `Biggest on record: ${xp} XP.`, String(xp));
  },

  async startrecords(t) {
    // Gem Echo and Lockpick name the record to beat; a new player is told of none, and the Arcade page invites them.
    const page = await t.page({ seed: { arcade: { best: { echo: 55, lockpick: 80 }, plays: 2, counts: { echo: 1, lockpick: 1 } } } });
    await open(page, t.base, '#/echo');
    t.check('Gem Echo names the longest run', /Your longest run: 5 gems\.$/.test(await overlayText(page)), await overlayText(page));
    await open(page, t.base, '#/lockpick');
    t.check('Lockpick names the quickest crack', /Your quickest crack: 3 guesses\.$/.test(await overlayText(page)), await overlayText(page));
    const fresh = await t.page();
    for (const id of ['echo', 'lockpick']) {
      await open(fresh, t.base, '#/' + id);
      t.check(`${id}: a new player is told of no record`, !/Your (longest|quickest)/.test(await overlayText(fresh)));
    }
    await open(fresh, t.base, '#/arcade');
    t.check('the Arcade page invites a first game', (await fresh.locator('.arcade-totals').textContent()) === 'No plays yet. Pick any card and have a go.');
  },

  async newtitle(t) {
    // A level that changes the title says so; the chip's toast is read from the page.
    const page = await t.page({ seed: { xp: 99, arcade: { best: { whack: 70 }, plays: 1, counts: { whack: 1 } } } });
    await open(page, t.base, '#/whack');
    t.check('the start card names the best to beat', /Your best: 70 points\.$/.test(await overlayText(page)), await overlayText(page));
    // a save of its own: a best on record would unlock achievements on load and pass level 3 before anyone looked
    const near = await t.page({ seed: { xp: 99 } });
    await open(near, t.base, '#/');
    await watchRewards(near);
    await near.locator('.pg-strip-bonus').click();
    await near.waitForTimeout(400);
    const seen = (await rewardsSeen(near)).toasts.join(' | ');
    t.check('level 3 brings a new title and says so', /Level 3 · Regular, your new title\. /.test(seen), seen);
  },

  async bonuscount(t) {
    const page = await t.page({ seed: { stats: { bonuses: 4 } } });
    await open(page, t.base, '#/');
    await watchRewards(page);
    await page.locator('.pg-strip-bonus').click();
    await page.waitForTimeout(200);
    const said = (await rewardsSeen(page)).toasts.join(' | ');
    t.check('the toast counts the bonuses claimed', /\+25 XP daily bonus · 5 claimed on record/.test(said), said);
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.resetProgress(); m.claimDailyBonus(); });
    const counted = (await state(page)).stats.bonuses;
    t.check('a claim after a reset is not counted again the same day', counted === 5, String(counted));
  },

  async startbests(t) {
    // Gem Catch and High Striker name the best to beat, Gem Dig how often all three gems were found; new players none.
    const page = await t.page({ seed: { arcade: { best: { catch: 120, strike: 88 }, plays: 2, counts: { catch: 1, strike: 1 } }, stats: { digFull: 4 } } });
    for (const [id, want] of [['catch', /Your best: 120 points\.$/], ['strike', /Your best: 88 points\.$/], ['dig', /All three found 4 times on record\.$/]]) {
      await open(page, t.base, '#/' + id);
      t.check(`${id} names the record`, want.test(await overlayText(page)), await overlayText(page));
    }
    const fresh = await t.page();
    await fresh.addInitScript(() => { let i = 0; Math.random = () => (i++ % 3) / 25 + 0.001; });
    for (const id of ['catch', 'strike', 'dig']) {
      await open(fresh, t.base, '#/' + id);
      t.check(`${id}: a new player is told of no record`, !/Your best|All three found/.test(await overlayText(fresh)));
    }
    // the dice pinned above: the gems are the first three cells, and finding them counts once
    await start(fresh);
    for (let i = 0; i < 3; i++) await fresh.locator('.gd-cell').nth(i).click();
    await finished(fresh, 6000);
    t.check('a field cleared of gems is counted', (await state(fresh)).stats.digFull === 1, String((await state(fresh)).stats.digFull));
  },

  async numberkeys(t) {
    // Keys 1 to 4 play Gem Echo's gems, each with its own note; 1 to 9 tap Whack-a-Gem's holes. A dialog takes no key.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.3; }); // gem 2 (Echo); a plain gem in hole 3 (Whack)
    await open(page, t.base, '#/echo');
    await page.evaluate(() => { window.__sfxLog = []; });
    await start(page);
    const turn = (n) => page.waitForFunction((n) => new RegExp(`Round ${n}: your turn`).test(document.querySelector('.ge-status').textContent), n, { timeout: 12000 });
    await turn(1);
    await page.keyboard.press('Digit2');
    await turn(2);
    await page.keyboard.press('Numpad2');
    await page.keyboard.press('Digit2');
    await turn(3);
    t.check('two rounds are cleared from the number keys', (await page.locator('.mg-score').textContent()).startsWith('5 of'), await page.locator('.mg-score').textContent());
    const chimes = (await page.evaluate(() => window.__sfxLog)).filter((e) => e.name === 'chime').length;
    t.check('each gem shown and played sounds its note', chimes >= 9, String(chimes)); // 1+2+3 shown, 1+2 played
    await open(page, t.base, '#/whack');
    await start(page);
    const up = () => page.locator('.wg-hole').evaluateAll((els) => els.findIndex((e) => e.querySelector('img')));
    await page.waitForFunction(() => document.querySelector('.wg-hole img'), null, { timeout: 8000 });
    const hole = await up();
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'probe'; d.className = 'modal-backdrop'; document.body.append(d); }); // what ui.js's dialogs are made of
    await page.keyboard.press(`Digit${hole + 1}`);
    const held = await page.locator('.mg-score').textContent();
    await page.evaluate(() => document.getElementById('probe').remove());
    await page.waitForSelector('.mg-ready', { state: 'hidden' }); // the round holds a beat after the dialog goes
    await page.waitForFunction(() => document.querySelector('.wg-hole img'), null, { timeout: 8000 });
    await page.keyboard.press(`Digit${(await up()) + 1}`);
    t.check('the key of the hole with the gem scores it, but not while a dialog is open', held === '0' && Number(await page.locator('.mg-score').textContent()) >= 10, `${held} then ${await page.locator('.mg-score').textContent()}`);
  },

  async gridarrows(t) {
    // Arrows walk Gem Dig's cells and Gem Pairs' cards; a dug cell hands the focus on.
    const page = await t.page();
    await page.addInitScript(() => { let i = 0; Math.random = () => ((i++ % 25) + 0.5) / 25; }); // the gems are the first three cells
    const at = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].indexOf(document.activeElement), sel);
    await open(page, t.base, '#/dig');
    await start(page);
    await page.locator('.gd-cell').nth(6).focus();
    for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) await page.keyboard.press(k);
    t.check('a lap of the arrows comes back', (await at('.gd-cell')) === 6, String(await at('.gd-cell')));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    t.check('a dug cell hands the focus to the next one', (await at('.gd-cell')) === 8, String(await at('.gd-cell')));
    await page.keyboard.press('ArrowLeft');
    t.check('the dug cell is passed over', (await at('.gd-cell')) === 6, String(await at('.gd-cell')));
    await open(page, t.base, '#/memory');
    await start(page);
    await page.locator('.gp-card').nth(3).focus();
    await page.keyboard.press('ArrowRight');
    t.check('the end of a row stops the arrow', (await at('.gp-card')) === 3, String(await at('.gp-card')));
    await page.keyboard.press('ArrowDown');
    t.check('down goes a row', (await at('.gp-card')) === 7, String(await at('.gp-card')));
  },

  async middletick(t) {
    // High Striker ticks as the marker passes the middle; a whole swing passes it at least twice.
    const page = await t.page();
    await open(page, t.base, '#/strike');
    await page.evaluate(() => { window.__sfxLog = []; });
    const began = await page.evaluate(() => performance.now());
    await start(page);
    await page.waitForTimeout(2100);
    // the first swing takes 1.6 s there and back, so it passes the middle once every 0.8 s, however long the wait ran
    const seen = await page.evaluate((began) => ({ ticks: window.__sfxLog.filter((e) => e.name === 'tick').length, ms: performance.now() - began }), began);
    t.check('the middle is ticked, once a pass', seen.ticks >= 2 && seen.ticks <= Math.floor(seen.ms / 800) + 1, JSON.stringify(seen));
  },

  async bombbuzz(t) {
    // A wrong gem shakes the phone, unless fewer shakes were asked for.
    const run = async (seed) => {
      const page = await t.page(seed ? { seed } : {});
      await page.addInitScript(() => { Math.random = () => 0; window.__buzz = []; navigator.vibrate = (n) => window.__buzz.push(n); });
      await open(page, t.base, '#/echo');
      await start(page);
      await page.waitForFunction(() => /your turn/.test(document.querySelector('.ge-status').textContent), null, { timeout: 8000 });
      await page.locator('.ge-pad').nth(1).click();
      return page.evaluate(() => window.__buzz);
    };
    t.check('a wrong gem buzzes once', JSON.stringify(await run()) === '[60]');
    t.check('not with fewer flashes and shakes', JSON.stringify(await run({ settings: { reducedEffects: true } })) === '[]');
  },

  async catchad(t) {
    // Holding D moves the basket right and A moves it left; a chord with Ctrl does not.
    const page = await t.page();
    await open(page, t.base, '#/catch');
    await start(page);
    const x = () => page.locator('.gc-basket').evaluate((e) => Math.round(e.getBoundingClientRect().left));
    const hold = async (key) => { await page.keyboard.down(key); await page.waitForTimeout(250); await page.keyboard.up(key); await page.waitForTimeout(60); };
    const a = await x();
    await hold('KeyD');
    const b = await x();
    await hold('KeyA');
    const c = await x();
    t.check('D steers right and A left', b > a + 20 && c < b - 20, JSON.stringify([a, b, c]));
    await page.keyboard.down('Control');
    await hold('KeyD');
    await page.keyboard.up('Control');
    t.check('Ctrl+D is left to the browser', Math.abs((await x()) - c) <= 2, JSON.stringify([c, await x()]));
  },

  async resultvoice(t) {
    // A screen reader is told the result, and a lost life; nothing is said on the start card or once a round starts.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.5; }); // every drop is a gem, in the middle
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, t.base, '#/catch');
    const voice = () => page.locator('.mg-voice').textContent();
    t.check('the start card says nothing of its own', (await voice()) === '');
    await start(page);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => /Lost a life/.test(document.querySelector('.mg-voice').textContent), null, { timeout: 15000 });
    t.check('a lost life is said, with the lives left', (await voice()) === 'Lost a life. 2 lives left.', await voice());
    await finished(page, 30000);
    await page.keyboard.up('ArrowLeft');
    const said = await voice();
    t.check('the result is said: the heading and the words', /^(First score|Out of lives|New best, \+\d+)\. You caught \d+ points and earned \d+ XP\./.test(said), said);
    const card = await page.locator('.mg-overlay').getAttribute('aria-label');
    t.check('and the card, which takes the focus, does not say the heading again', card === 'Round result' && !said.includes(card), card);
    // one announcement, from one place: no other live region on the page holds the same sentence
    const others = await page.evaluate((x) => [...document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')].filter((e) => !e.classList.contains('mg-voice') && e.textContent.trim() && x.includes(e.textContent.trim())).map((e) => e.className + ': ' + e.textContent), said);
    t.check('and no other live region repeats it', others.length === 0, JSON.stringify(others));
    await page.locator('.mg-overlay button', { hasText: 'Play again' }).click();
    t.check('a new round starts with silence', (await voice()) === '');
  },

  async nextpick(t) {
    // Once today's pick bonus is claimed, the Arcade page says when the next pick comes.
    const page = await t.page({ seed: { pickDay: today() } });
    await open(page, t.base, '#/arcade');
    const line = await page.locator('p.arcade-pick').textContent();
    t.check('a claimed pick names midnight', /Bonus claimed today\. A new pick comes at midnight\./.test(line), line);
  },

  async pairsvoice(t) {
    // A turned card is named, a miss and a match are said, and a card turned back is hidden again.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    const faces = await page.locator('.gp-card img').evaluateAll((els) => els.map((e) => e.getAttribute('src').split('/').pop()));
    // the symbol in a picture's file name: "coin-128.webp", "gem-diamond.webp", "sym-vegas-bell.webp", "bars-128.webp"
    const sym = (f) => f.replace(/\.\w+$/, '').replace(/-128$/, '').replace(/^(gem|sym-vegas)-/, '').replace(/^bars$/, 'bar');
    const name = (i) => sym(faces[i])[0].toUpperCase() + sym(faces[i]).slice(1);
    const other = faces.findIndex((f) => f !== faces[0]);
    const twin = faces.findIndex((f, i) => i && f === faces[0]);
    const card = (i) => page.locator('.gp-card').nth(i);
    await card(0).click();
    t.check('a turned card is named', (await card(0).getAttribute('aria-label')) === name(0), await card(0).getAttribute('aria-label'));
    await card(other).click();
    await page.waitForTimeout(950);
    const miss = await page.locator('.mg-voice').textContent();
    t.check('a miss is said and both are hidden again', miss === `No match: ${name(0)} and ${name(other)}.` && (await card(0).getAttribute('aria-label')) === 'Hidden card', miss);
    await card(0).click();
    await card(twin).click();
    await page.waitForTimeout(600);
    const hit = await page.locator('.mg-voice').textContent();
    t.check('a match is said and the cards say so', hit === `${name(0)}: a pair.` && (await card(twin).getAttribute('aria-label')) === `${name(0)}, matched`, hit);
  },

  async whackvoice(t) {
    // A bomb and the last ten seconds are said. With the dice pinned high every pop is a bomb.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.9; });
    await open(page, t.base, '#/whack');
    await start(page);
    await page.waitForFunction(() => document.querySelector('.wg-hole .wg-bomb'), null, { timeout: 8000 });
    await page.evaluate(() => [...document.querySelectorAll('.wg-hole')].find((h) => h.querySelector('.wg-bomb')).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
    const bomb = await page.locator('.mg-voice').textContent();
    t.check('a bomb is said with the score', bomb === 'Bomb. Score 0.', bomb);
    await page.waitForFunction(() => document.querySelector('.mg-voice').textContent === 'Ten seconds left.', null, { timeout: 30000 }).catch(() => {});
    const left = parseFloat(await page.locator('.mg-time').textContent());
    t.check('the last ten seconds are said', (await page.locator('.mg-voice').textContent()) === 'Ten seconds left.' && left <= 10.1 && left > 7, String(left));
  },

  async playvoice(t) {
    // Gem Echo says the sequence in words; Quick Draw says when to wait and when to tap.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.3; }); // gem 2 every round
    await open(page, t.base, '#/echo');
    await start(page);
    const voice = () => page.locator('.mg-voice').textContent();
    t.check('the first gem is named', (await voice()) === 'Round 1: emerald.', await voice());
    await page.waitForFunction(() => /your turn/.test(document.querySelector('.ge-status').textContent), null, { timeout: 8000 });
    await page.locator('.ge-pad').nth(1).click();
    await page.waitForFunction(() => /^Round 2:/.test(document.querySelector('.mg-voice').textContent), null, { timeout: 8000 });
    t.check('the next round names both', (await voice()) === 'Round 2: emerald, emerald.', await voice());
    await open(page, t.base, '#/reaction');
    await page.evaluate(() => {
      window.__said = [];
      const v = document.querySelector('.mg-voice');
      new MutationObserver(() => window.__said.push(v.textContent)).observe(v, { childList: true, characterData: true, subtree: true });
    });
    await start(page);
    await page.waitForSelector('.qd-pad.go', { timeout: 10000 });
    await page.waitForTimeout(150);
    const said = await page.evaluate(() => window.__said.filter(Boolean));
    t.check('it says wait, then the word to tap', /^Round 1 of 5\. Wait for green/.test(said[0] || '') && said.at(-1) === (await page.locator('.qd-label').textContent()), JSON.stringify(said));
  },

  async digvoice(t) {
    // A found gem is said and named, and at the end so is each gem that was missed. The gems are the first three cells.
    const page = await t.page();
    await page.addInitScript(() => { let i = 0; Math.random = () => (i++ % 3) / 25 + 0.001; });
    await open(page, t.base, '#/dig');
    await start(page);
    const cell = (i) => page.locator('.gd-cell').nth(i);
    await cell(0).click();
    t.check('a found gem is said', /^A gem\. 11 digs left\./.test(await page.locator('.gd-status').textContent()), await page.locator('.gd-status').textContent());
    t.check('its cell says so', / a gem$/.test(await cell(0).getAttribute('aria-label')), await cell(0).getAttribute('aria-label'));
    for (let i = 3; i < 14; i++) await cell(i).click();
    await finished(page, 6000);
    t.check('a missed gem is named at the end', / a gem was here$/.test(await cell(1).getAttribute('aria-label')), await cell(1).getAttribute('aria-label'));
  },

  async levelwords(t) {
    const page = await t.page({ seed: { xp: 130 } });
    await open(page, t.base, '#/');
    const words = await page.locator('.pg-strip-bar').getAttribute('aria-valuetext');
    t.check('the lobby bar says the XP to the next level', words === '95 XP to level 4', words);
  },

  async tableheads(t) {
    // Every column header says it is one, and a sorted column's button is named by the column alone.
    const page = await t.page({ seed: { arcade: { best: { whack: 40 }, plays: 1, counts: { whack: 1 } }, history: [{ t: 1, k: 'claim', g: null, a: 100, b: 100 }] } });
    for (const route of ['#/arcade', '#/progress']) {
      await open(page, t.base, route);
      const heads = await page.locator('.pg-table th').evaluateAll((els) => [els.length, els.filter((e) => e.scope !== 'col').length]);
      t.check(`${route}: every header is a column header`, heads[0] > 3 && heads[1] === 0, JSON.stringify(heads));
    }
    await open(page, t.base, '#/arcade');
    const best = page.locator('button.arcade-sort[data-key="best"]');
    await best.click();
    const shown = await best.textContent();
    t.check('the sorted column shows an arrow and is named without it', /^Best [▲▼]$/.test(shown) && (await page.getByRole('button', { name: 'Best', exact: true }).count()) === 1, shown);
  },

  async lockmarks(t) {
    // A past guess shows each digit with a mark, a key says what the marks mean, and the hints are said. The code is 2 5 8.
    const page = await t.page();
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/lockpick');
    await page.evaluate(() => { const code = [0.25, 0.55, 0.85]; let i = 0; Math.random = () => code[i++ % 3]; });
    await start(page);
    t.check('no key before a guess', !(await page.locator('.lp-key').isVisible()));
    await page.locator('.lp-try').click();
    await page.locator('.lp-try').click();
    const rows = await page.locator('.lp-history li .lp-marks').evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.textContent.replace(/\s/g, ''))));
    t.check('each guess shows three digits with their marks', JSON.stringify(rows) === JSON.stringify([['5▼', '5✓', '5▲'], ['5▼', '5✓', '5▲']]), JSON.stringify(rows));
    const key = await page.locator('.lp-key').textContent();
    const keyRows = await page.locator('.lp-key > span').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
    t.check('the key is one line at 320 px', keyRows === 1, String(keyRows));
    t.check('a key names the marks', (await page.locator('.lp-key').isVisible()) && /▲ higher.*▼ lower.*✓ right/.test(key), key);
    const voice = await page.locator('.mg-voice').textContent();
    t.check('the hints are said', voice.trim() === '5 5 5: first lower, second right, third higher.', voice);
    const fits = await page.evaluate(() => {
      const list = document.querySelector('.lp-history').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.lp-mark')].every((m) => { const r = m.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height < 36 && list.width > 0; });
    });
    t.check('the tiles fit at 320 px, one line each', fits);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lockmarks.png`, fullPage: true });
  },

  async echobest(t) {
    // The best names the longest run it holds: 30 points is four rounds cleared.
    const page = await t.page({ seed: { arcade: { best: { echo: 30 }, plays: 1, counts: { echo: 1 } } } });
    await open(page, t.base, '#/echo');
    const best = (await page.locator('.mg-best').textContent()).trim();
    t.check('the best names its run', best === '30 of 204 (4 gems)', best);
    const none = await t.page();
    await open(none, t.base, '#/echo');
    t.check('no run is named with no best', (await none.locator('.mg-best').textContent()).trim() === '0 of 204');
  },

  async todayleft(t) {
    // The Today card names what is still open, and the list shrinks with each claim.
    const page = await t.page();
    await open(page, t.base, '#/progress');
    const left = () => page.locator('.pg-today-left').textContent();
    t.check('everything is named at first', (await left()) === 'Still open: the chest, the bonus, the table challenge, the arcade pick.', await left());
    await page.locator('button[data-k="chest"]').click();
    await page.locator('button[data-k="bonus"]').click();
    t.check('what is claimed drops off', (await left()) === 'Still open: the table challenge, the arcade pick.', await left());
    const done = await t.page({ seed: { chestDay: today(), dailyBonusDay: today(), challengeDay: today(), pickDay: today() } });
    await open(done, t.base, '#/progress');
    t.check('with all claimed it says so', /^All done for today\./.test(await done.locator('.pg-today-left').textContent()), await done.locator('.pg-today-left').textContent());
  },

  async tablenotes(t) {
    // At 320 px each note in the Arcade table's stacked rows stays on one line.
    const page = await t.page({ seed: { arcade: { best: { echo: 204, strike: 150 }, plays: 2, counts: { echo: 1, strike: 1 } } } });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/arcade');
    const tall = await page.locator('.arcade-first, .arcade-perfect, .arcade-share').evaluateAll((els) => els.filter((e) => e.offsetParent && e.getClientRects().length && e.getBoundingClientRect().height > 1.7 * parseFloat(getComputedStyle(e).fontSize) * 1.2).map((e) => e.textContent));
    t.check('every note is one line', (await page.locator('.arcade-first').count()) > 0 && tall.length === 0, JSON.stringify(tall));
  },

  async historygaps(t) {
    // At 320 px the chip history's columns stay apart and the table needs no sideways scroll, with large amounts.
    const rows = [['win', 'blackjack', 9999900, 12345600], ['bet', 'slots', 250000, 2345700], ['claim', null, 100000, 2595700]].map(([k, g, a, b], i) => ({ t: Date.now() - i * 1000, k, g, a, b }));
    const page = await t.page({ seed: { history: rows } });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/progress');
    const measure = (sel) => page.locator(sel).evaluate((w) => {
      // the text itself: a link's padded box reaches into the cell's padding without moving a letter
      const ink = (cell) => {
        const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        const boxes = [];
        for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); boxes.push(...r.getClientRects()); }
        return boxes.length ? { left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)) } : cell.getBoundingClientRect();
      };
      let least = 999;
      for (const tr of w.querySelectorAll('tr')) {
        const boxes = [...tr.children].map(ink);
        for (let i = 1; i < boxes.length; i++) least = Math.min(least, boxes[i].left - boxes[i - 1].right);
      }
      return { least: Math.round(least), over: w.scrollWidth - w.clientWidth, rows: w.querySelectorAll('tbody tr').length };
    });
    const got = await measure('.pg-history');
    t.check('chip history: columns stay 5 px apart or more, with no sideways scroll', got.rows === 3 && got.least >= 5 && got.over <= 0, JSON.stringify(got));
    const days = await measure('.pg-days:has(tbody tr) >> nth=0');
    if (process.env.SHOTS) await page.locator('.pg-days:has(tbody tr)').first().screenshot({ path: `${process.env.SHOTS}/days.png` });
    t.check('daily totals: columns stay 4 px apart or more, with no sideways scroll', days.rows >= 1 && days.least >= 4 && days.over <= 0, JSON.stringify(days));
  },

  async resumebeat(t) {
    // Back from a dialog, a round with something moving holds still for a beat; a turn-based board does not wait.
    const cover = (page) => page.evaluate(() => { const d = document.createElement('div'); d.className = 'modal-backdrop'; document.body.append(d); });
    const uncover = (page) => page.evaluate(() => document.querySelector('.modal-backdrop').remove());
    const page = await t.page();
    await open(page, t.base, '#/whack');
    await start(page);
    await page.waitForTimeout(500);
    await cover(page);
    await page.waitForTimeout(100);
    const held = await page.locator('.mg-time').textContent();
    await uncover(page);
    await page.waitForTimeout(500);
    const beat = { shown: await page.locator('.mg-ready').isVisible(), time: await page.locator('.mg-time').textContent(), said: await page.locator('.mg-voice').textContent() };
    t.check('a moving round waits a beat and says so', beat.shown && beat.time === held && beat.said === 'Get ready.', JSON.stringify([held, beat]));
    await page.waitForFunction((was) => document.querySelector('.mg-time').textContent !== was, held, { timeout: 5000 });
    t.check('then it runs on and the badge leaves', !(await page.locator('.mg-ready').isVisible()));
    const pairs = await t.page();
    await open(pairs, t.base, '#/memory');
    await start(pairs);
    await cover(pairs);
    await uncover(pairs);
    await pairs.waitForTimeout(100);
    t.check('a still board does not wait', !(await pairs.locator('.mg-ready').isVisible()));
  },

  async lastweekfile(t) {
    // The progress file carries last week's summary to another browser.
    const past = { start: '2026-01-05', rounds: 12, games: 3, xp: 40 };
    const from = await t.page({ seed: { lastWeek: past } });
    await open(from, t.base, '#/progress');
    const file = await from.evaluate(async () => (await import('/js/store.js')).exportProgress());
    const to = await t.page();
    await open(to, t.base, '#/progress');
    await to.evaluate(async (f) => (await import('/js/store.js')).importProgress(f), file);
    const got = (await state(to)).lastWeek;
    t.check('the summary arrives with the file', JSON.stringify(got) === JSON.stringify(past), JSON.stringify(got));
  },

  async waitsrule(t) {
    // Each timed game's rules say what happens when you switch away.
    const page = await t.page();
    for (const id of ['whack', 'catch', 'stack', 'strike', 'reaction']) {
      await open(page, t.base, '#/' + id);
      const rules = await page.locator('.mg-rules').textContent();
      t.check(`${id}: the rules say what switching away does`, /Switch away and /.test(rules), rules.slice(-60));
    }
  },

  async topslab(t) {
    // The tower's result says how wide its top slab was. The first drop lands near the middle, the rest run out.
    const page = await t.page();
    await open(page, t.base, '#/stack');
    await start(page);
    for (let i = 0; i < 40 && !(await page.locator('.mg-overlay:not([hidden]) h3').count()); i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(650);
    }
    await finished(page, 5000);
    const words = await overlayText(page);
    const score = Number(/You stacked (\d+)/.exec(words)?.[1]);
    const width = Number(/top slab was (\d+)% as wide as the base\./.exec(words)?.[1]);
    t.check('the result names the top slab\'s width, or none for an empty tower', score ? width >= 1 && width <= 100 : Number.isNaN(width), words);
  },

  async strikeframe(t) {
    // A first frame stamped before the swing was set up must not step the marker back over the middle and tick twice.
    const page = await t.page();
    await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (fn) => raf((now) => fn(window.__late ? now - 40 : now)); });
    await open(page, t.base, '#/strike');
    // the start is pinned just past the middle, on the way up
    await page.evaluate(() => { window.__sfxLog = []; window.__late = true; Math.random = () => 0.005; });
    await start(page);
    await page.waitForTimeout(200);
    const ticks = await page.evaluate(() => window.__sfxLog.filter((e) => e.name === 'tick').length);
    t.check('no tick before the marker comes back to the middle', ticks === 0, String(ticks));
  },

  async catchbombs(t) {
    // The result counts the bombs that landed in the basket. With the dice pinned to 0.1 every drop is a bomb on the left.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.1; });
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, t.base, '#/catch');
    await start(page);
    const box = await page.locator('.gc-field').boundingBox();
    await page.mouse.move(box.x + (40 / 300) * box.width, box.y + box.height - 20);
    await finished(page, 30000);
    const words = await overlayText(page);
    t.check('three bombs are counted', /You caught 0 points and earned 10 XP\. 3 bombs hit the basket\./.test(words), words);
  },

  async whackhits(t) {
    // The result says how many of the gems that came up were tapped: here the first two, then none.
    const page = await t.page();
    await page.addInitScript(() => { Math.random = () => 0.4; });
    await open(page, t.base, '#/whack');
    await start(page);
    for (let i = 0; i < 2; i++) {
      await page.waitForSelector('.wg-hole.up', { timeout: 6000 });
      await page.locator('.wg-hole.up').first().dispatchEvent('pointerdown', { button: 0, isPrimary: true });
      await page.waitForTimeout(100);
    }
    await finished(page, 45000);
    const words = await overlayText(page);
    const m = /You tapped (\d+) of the (\d+) gems and crowns that came up\./.exec(words);
    t.check('the tapped gems are counted out of those that rose', !!m && m[1] === '2' && Number(m[2]) > 20, words);
  },

  async resulttab(t) {
    // From a result card, Tab goes to Play again and then to Lobby.
    for (const id of ['dig', 'lockpick', 'strike']) {
      const page = await t.page();
      await open(page, t.base, '#/' + id);
      await start(page);
      if (id === 'dig') for (let i = 0; i < 25 && !(await page.locator('.gd-cell').nth(i).isDisabled()); i++) await page.locator('.gd-cell').nth(i).press('Enter');
      if (id === 'lockpick') for (let i = 0; i < 10 && !(await page.locator('.lp-try').isDisabled()); i++) await page.locator('.lp-try').press('Enter');
      if (id === 'strike') for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 6000 }); await page.locator('.hs-gauge').press('Enter'); }
      await finished(page, 8000);
      const at = () => page.evaluate(() => document.activeElement?.classList.contains('mg-overlay') ? 'card' : (document.activeElement?.textContent || '').trim());
      const first = await at();
      await page.keyboard.press('Tab');
      const second = await at();
      await page.keyboard.press('Tab');
      const third = await at();
      t.check(`${id}: the card, then Play again, then Lobby`, first === 'card' && second === 'Play again' && third === 'Lobby', JSON.stringify([first, second, third]));
    }
  },

  async cardsfit(t) { await cardsAt(t, [320, 568]); },
  async cardsfitside(t) { await cardsAt(t, [667, 375]); },


  async recentsaid(t) {
    const page = await t.page({ seed: { arcade: { best: { catch: 90 }, plays: 3, counts: { catch: 3 }, recent: { catch: [40, 90, 50] } } } });
    await open(page, t.base, '#/arcade');
    const link = page.locator('tr[data-id="catch"] .pg-recent a');
    const said = await link.getAttribute('aria-label');
    t.check('the last five are said with their order', said === 'Newest first: 50, 90, 40. Average 60.' && (await link.textContent()) === '50 · 90 · 40 (avg 60)', said);
  },

  async ribbonline(t) {
    // At 320 px every card ribbon is one line inside its card.
    const page = await t.page({ seed: { arcade: { best: { catch: 120, echo: 40 }, plays: 2, counts: { catch: 1, echo: 1 }, bestOn: { catch: today(), echo: today() } } } });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/arcade');
    const got = await page.locator('.arcade-ribbon').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); const c = e.closest('.arcade-card, tr').getBoundingClientRect(); return { text: e.textContent, one: r.height < 2 * parseFloat(getComputedStyle(e).fontSize) + 6, inside: r.left >= c.left - 0.5 && r.right <= c.right + 0.5 }; }));
    const bad = got.filter((g) => !g.one || !g.inside);
    t.check('every ribbon is one line inside its card', got.length >= 4 && bad.length === 0, JSON.stringify(bad.slice(0, 3)));
  },

  async unsaved(t) {
    // A browser that refuses to write says so on the lobby strip and the Progress page; a normal one says nothing.
    const plain = await t.page();
    await open(plain, t.base, '#/');
    t.check('a browser that saves shows no notice', (await plain.locator('.pg-unsaved:visible').count()) === 0);
    await plain.context().close();
    const page = await t.page();
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem;
      window.allowSaving = () => { Storage.prototype.setItem = set; };
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/');
    const strip = page.locator('.pg-strip .pg-unsaved');
    t.check('the lobby strip says progress is not being saved', await strip.isVisible() && /not saving/.test(await strip.textContent()));
    t.check('with no sideways scroll at 320', (await overflow(page)) <= 0);
    if (process.env.SHOTS) await page.locator('.pg-strip').screenshot({ path: `${process.env.SHOTS}/unsaved-strip.png` });
    await open(page, t.base, '#/progress');
    t.check('the Progress page says it too', /not saving your progress/.test(await page.locator('.pg-page .pg-unsaved').textContent()));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/unsaved-page.png` });
    // once a write goes through, the notice goes
    await page.evaluate(() => window.allowSaving());
    await open(page, t.base, '#/');
    await page.locator('.pg-strip-bonus').click();
    await page.waitForFunction(() => document.querySelector('.pg-strip .pg-unsaved').hidden, null, { timeout: 3000 }).catch(() => {});
    t.check('after a write succeeds the notice is gone', await strip.isHidden());
  },

  async touchboards(t) {
    // On a touch phone no mini-game stage zooms on a double tap, no board selects text on a long press, and no picture on
    // one can be dragged off.
    for (const id of ['dig', 'lockpick', 'strike', 'echo', 'memory', 'stack', 'reaction', 'catch', 'whack']) {
      const page = await t.page({ width: 390 });
      await open(page, t.base, '#/' + id);
      await page.waitForSelector('.mg-board');
      const bad = await page.evaluate(() => {
        const calm = (el) => { for (let e = el; e; e = e.parentElement) if (['none', 'manipulation'].includes(getComputedStyle(e).touchAction)) return true; return false; };
        const stage = document.querySelector('.mg-stage');
        const out = [];
        for (const el of [stage, ...stage.querySelectorAll('*')]) {
          if (!calm(el)) out.push('zooms: ' + el.className);
          if (el.closest('.mg-board') && !el.closest('select') && getComputedStyle(el).userSelect !== 'none') /* a dropdown's text cannot be selected */ out.push('selects: ' + el.className);
          if (el.tagName === 'IMG' && el.draggable && getComputedStyle(el).pointerEvents !== 'none') out.push('drags: ' + el.getAttribute('src'));
        }
        return out;
      });
      t.check(`${id}: a finger on the stage only plays`, bad.length === 0, bad.slice(0, 4).join(', '));
      await page.context().close();
    }
  },

  async reachable(t) {
    // Every star and every arcade achievement can be earned: each game's top score comes from its own code, so a change to
    // the scoring that put a goal out of reach fails here. Whack, Stack and Catch have no top score.
    const page = await t.page();
    await open(page, t.base, '#/');
    const got = await page.evaluate(async () => {
      const of = async (id) => import(`/js/minigames/${id}.js`);
      const [memory, reaction, strike, echo, dig, lockpick] = await Promise.all(['memory', 'reaction', 'strike', 'echo', 'dig', 'lockpick'].map(of));
      const { STARS } = await import('/js/features/medals.js');
      const { ACHIEVEMENTS, groupOf, achievementProgress } = await import('/js/features/achievements.js');
      // Quick Draw is bounded by the player: a 200 ms average is a fast human one
      const top = { memory: memory.scoreFor(0), reaction: reaction.scoreFor(200), strike: strike.PERFECT, echo: echo.PERFECT, dig: dig.PERFECT, lockpick: lockpick.crackScore(1), whack: 1e9, stack: 1e9, catch: 1e9 };
      const stars = Object.entries(STARS).filter(([id, s]) => !(s.length === 3 && s[0] < s[1] && s[1] < s[2] && s[2] <= top[id])).map(([id, s]) => `${id} ${s} over ${top[id]}`);
      const ids = Object.keys(top);
      const st = { stats: { dailyClaims: 0, chests: 0 }, games: {}, week: {}, xp: 0, arcade: { plays: 10, best: top, counts: Object.fromEntries(ids.map((id) => [id, 1])) } };
      const arcade = ACHIEVEMENTS.filter((a) => groupOf(a.id) === 'Arcade');
      const unmet = arcade.filter((a) => !a.test(st)).map((a) => a.id);
      const short = arcade.filter((a) => { const p = achievementProgress(a.id, st); return p && p.value < p.goal; }).map((a) => a.id);
      return { games: Object.keys(STARS).length, arcade: arcade.length, stars, unmet, short };
    });
    t.check('every game’s three stars are within its top score', got.games === 9 && got.stars.length === 0, got.stars.join('; '));
    t.check('a save with every top score has earned every arcade achievement', got.arcade >= 15 && !got.unmet.length && !got.short.length, JSON.stringify(got));
  },

  async pastbest(t) {
    // While a round's score is above the saved best the Score box says "New best", said once; it steps back when the score
    // falls under again, and a first play (or a game whose score is not a running total) never shows it.
    const run = async (id, best, scores) => {
      const page = await t.page({ seed: { arcade: { best: best ? { [id]: best } : {}, plays: 1, counts: { [id]: 1 } } }, width: 320 });
      await open(page, t.base, '#/' + id);
      const got = await page.evaluate(async (scores) => {
        const f = await import('/js/minigames/frame.js');
        const fr = f.frame({ title: 'Probe', rules: 'r' });
        document.querySelector('.mg').after(fr.el);
        fr.hide();
        const box = fr.el.querySelector('.mg-stat');
        const out = [];
        for (const s of scores) {
          fr.score.textContent = s;
          await new Promise((r) => setTimeout(r, 0));
          out.push([box.querySelector('span').textContent, box.classList.contains('mg-ahead'), fr.el.querySelector('.mg-passed').textContent]);
        }
        // read while ahead: one line, inside its box
        fr.score.textContent = '999';
        await new Promise((r) => setTimeout(r, 0));
        const label = box.querySelector('span');
        const fits = label.getBoundingClientRect().height < 1.8 * parseFloat(getComputedStyle(label).fontSize) && label.scrollWidth <= box.clientWidth;
        fr.hide();
        out.push([box.querySelector('span').textContent, box.classList.contains('mg-ahead'), fr.el.querySelector('.mg-passed').textContent]);
        return { out, fits };
      }, scores);
      if (process.env.SHOTS && id === 'whack' && best) await page.locator('.mg-hud').last().screenshot({ path: `${process.env.SHOTS}/past.png` });
      await page.context().close();
      return got;
    };
    const whack = await run('whack', 30, ['20', '30', '40', '25', '45']);
    t.check('the box says New best only above the best, and says so aloud', JSON.stringify(whack.out) === JSON.stringify([['Score', false, ''], ['Score', false, ''], ['New best', true, 'Past your best.'], ['Score', false, 'Past your best.'], ['New best', true, 'Past your best.'], ['Score', false, '']]), JSON.stringify(whack.out));
    t.check('the words fit the box at 320', whack.fits);
    const echo = await run('echo', 14, ['14 of 204', '30 of 204']);
    t.check('a score written "30 of 204" counts', echo.out[0][1] === false && echo.out[1][1] === true, JSON.stringify(echo.out));
    const first = await run('whack', 0, ['500']);
    t.check('a first play has no best to pass', first.out[0][1] === false, JSON.stringify(first.out));
    const pairs = await run('memory', 60, ['100']);
    t.check('Gem Pairs, whose score counts down, never shows it', pairs.out[0][1] === false, JSON.stringify(pairs.out));
  },

  async daynames(t) {
    // Chip history and the daily totals say Today and Yesterday; older days keep their date. Noon on a fixed day, so no
    // row can fall across midnight; the first of a month, so yesterday is in another month.
    const now = new Date('2026-03-01T12:00:00');
    const at = (d) => new Date(d).getTime();
    const history = [['2026-02-20T09:00:00'], ['2026-02-28T23:50:00'], ['2026-03-01T00:05:00']].map(([d]) => ({ t: at(d), k: 'bet', g: 'dice', a: 500, b: 9500 }));
    const page = await t.page({ seed: { history }, width: 320 });
    await page.clock.install({ time: now });
    await open(page, t.base, '#/progress');
    const rows = await page.locator('.pg-history tbody tr td:first-child').allTextContents();
    t.check('the history rows read Today, Yesterday and a date', rows.length === 3 && rows[0].startsWith('Today, ') && rows[1].startsWith('Yesterday, ') && rows[2].startsWith('Feb 20, '), JSON.stringify(rows));
    const days = await page.locator('.pg-days tbody tr td:first-child').allTextContents();
    t.check('the daily totals name the days the same way', JSON.stringify(days) === JSON.stringify(['Today', 'Yesterday', 'Feb 20']), JSON.stringify(days));
    t.check('with no sideways scroll at 320', (await overflow(page)) <= 0);
    if (process.env.SHOTS) await page.locator('.pg-history').screenshot({ path: `${process.env.SHOTS}/days.png` });
  },

  async bestwhen(t) {
    // The bests table says under an older best when it was set; today's keeps its own mark, and an undated or unplayed one says nothing.
    const page = await t.page({ seed: { arcade: { best: { whack: 40, catch: 90, stack: 7, memory: 60 }, plays: 4, counts: { whack: 1, catch: 1, stack: 1, memory: 1 }, bestOn: { whack: '2026-03-01', catch: '2026-02-28', stack: '2026-02-20' } } }, width: 320 });
    await page.clock.install({ time: new Date('2026-03-01T12:00:00') });
    await open(page, t.base, '#/progress');
    const got = await page.locator('.pg-bests tbody tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.querySelector('a').getAttribute('href').slice(2), r.cells[1].dataset.set || ''])));
    t.check('older bests are dated, today’s and the undated are not', got.catch === 'yesterday' && got.stack === 'Feb 20' && got.whack === '' && got.memory === '' && got.dig === '', JSON.stringify(got));
    t.check('it is drawn under the best', /set /.test(await page.locator('.pg-bests tbody td[data-set]').first().evaluate((e) => getComputedStyle(e, '::after').content)));
    t.check('with no sideways scroll at 320', (await overflow(page)) <= 0);
    if (process.env.SHOTS) await page.locator('.pg-bests').screenshot({ path: `${process.env.SHOTS}/bestwhen.png` });
  },

  async stackline(t) {
    // Stack Tower draws a line at the top of the best tower: on the 4th slab's top for a best of 3, none on a first play.
    for (const best of [3, 0]) {
      const page = await t.page({ seed: { arcade: { best: best ? { stack: best } : {}, plays: 1, counts: { stack: 1 } } }, width: 320 });
      await open(page, t.base, '#/stack');
      await start(page);
      const got = await page.evaluate(() => {
        const line = document.querySelector('.st-best');
        if (!line) return null;
        const stage = document.querySelector('.mg-stage').getBoundingClientRect();
        const base = document.querySelector('.st-block').getBoundingClientRect();
        const r = line.getBoundingClientRect();
        const label = line.querySelector('b').getBoundingClientRect();
        return { text: line.textContent, above: Math.round((base.bottom - r.top) / base.height), inside: label.right <= stage.right && label.left >= stage.left && label.top >= stage.top };
      });
      if (best) t.check('the line sits on top of the best tower, labeled, inside the stage', !!got && got.text === 'Best 3' && got.above === 4 && got.inside, JSON.stringify(got));
      else t.check('a first play has no line', got === null, JSON.stringify(got));
      if (best && process.env.SHOTS) await page.locator('.mg-stage').screenshot({ path: `${process.env.SHOTS}/stackline.png` });
      await page.context().close();
    }
  },

  async stripLater(t) {
    // Once the chest and the bonus are both taken the lobby strip says when they come back; while either is open it does not.
    const day = today();
    for (const [seed, shown] of [[{}, false], [{ chestDay: day }, false], [{ chestDay: day, dailyBonusDay: day }, true]]) {
      const page = await t.page({ seed, width: 320 });
      await open(page, t.base, '#/');
      const line = page.locator('.pg-strip-later');
      t.check(`${Object.keys(seed).join(' and ') || 'nothing'} taken: the midnight line is ${shown ? 'shown' : 'hidden'}`, (await line.isVisible()) === shown && (await overflow(page)) <= 0);
      if (shown && process.env.SHOTS) await page.locator('.pg-strip').screenshot({ path: `${process.env.SHOTS}/later.png` });
      await page.context().close();
    }
  },

  async exportsaid(t) {
    // The export's toast says what went into the file.
    const page = await t.page({ seed: { xp: 1200, achievements: { 'first-round': 1 }, arcade: { best: { whack: 40, stack: 3 }, plays: 2, counts: { whack: 1, stack: 1 } }, settings: { quietToasts: true } } });
    await open(page, t.base, '#/progress');
    const download = page.waitForEvent('download');
    await page.locator('button', { hasText: 'Export progress' }).click();
    const file = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
    const want = `Progress saved to a file: ${file.xp.toLocaleString('en-US')} XP, ${Object.keys(file.achievements).length} achievements, 2 mini-game bests`;
    const said = await page.locator('.toast').allTextContents();
    t.check('the toast says what the file holds', said.includes(want), JSON.stringify(said) + ' want ' + want);
  },

  async beatline(t) {
    // A round that beats a best from an earlier day says which and since when; a best set today, no beat, or a first score
    // says nothing. The store is written as a game writes it, on the real frame.
    for (const [on, score, want] of [['2026-02-20', 95, 'That beats 90, your best since Feb 20.'], ['2026-02-28', 95, 'That beats 90, your best since yesterday.'], ['2026-03-01', 95, null], ['2026-02-20', 40, null]]) {
      const page = await t.page({ seed: { arcade: { best: { whack: 90 }, plays: 1, counts: { whack: 1 }, bestOn: { whack: on } } }, width: 390 });
      await page.clock.install({ time: new Date('2026-03-01T12:00:00') });
      await open(page, t.base, '#/whack');
      const got = await page.evaluate(async (score) => {
        const f = await import('/js/minigames/frame.js');
        const s = await import('/js/store.js');
        const fr = f.frame({ title: 'Probe', rules: 'r' });
        document.querySelector('.mg').after(fr.el);
        fr.hide();
        s.recordArcade('whack', score, 1);
        fr.show('Done', 'Text.', [{ label: 'Play again', onClick() {} }]);
        return { line: fr.el.querySelector('.mg-beat')?.textContent ?? null, said: fr.el.querySelector('.mg-voice').textContent };
      }, score);
      t.check(`best of ${on}, scored ${score}: ${want ?? 'no line'}`, got.line === want && (!want || got.said.endsWith(want)), JSON.stringify(got));
      await page.context().close();
    }
  },

  async weekleft(t) {
    // The five-games week challenge names the games still untried, only while it is unmet and some are played; unlocks
    // from today and yesterday say so in words.
    const now = await t.page();
    await open(now, t.base, '#/progress');
    const day = await now.evaluate(async () => {
      const W = await import('/js/features/weekly.js');
      for (let i = 0; i < 20; i++) {
        const d = new Date(2026, 2, 4 + 7 * i, 12);
        if (W.challengesFor(W.weekStart(d)).some((c) => c.id === 'arcade5')) return { time: d.getTime(), start: W.weekStart(d) };
      }
      return null;
    });
    await now.context().close();
    const all = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    for (const [games, shown] of [[['whack', 'stack'], true], [[], false], [all.slice(0, 5), false]]) {
      const page = await t.page({ seed: { week: { start: day.start, rounds: 0, payouts: 0, wagered: 0, games, claimed: [] }, achievements: { 'first-round': day.time - 1000, 'first-win': day.time - 864e5, 'arcade-10': day.time - 30 * 864e5 }, settings: { quietToasts: true } }, width: 320 });
      await page.clock.install({ time: day.time });
      await open(page, t.base, '#/progress');
      const left = page.locator('.pg-week-left');
      const text = (await left.count()) ? await left.textContent() : null;
      t.check(`${games.length} played: ${shown ? 'the other seven are named' : 'no list'}`, shown ? text === 'Still to try: Gem Pairs, Quick Draw, Gem Catch, Gem Echo, High Striker, Lockpick, Gem Dig' : text === null, String(text));
      if (shown) {
        const dates = await page.locator('.pg-ach-meta').allTextContents();
        t.check('unlocks say today and yesterday, older ones their date', dates.some((x) => x.startsWith('Unlocked today')) && dates.some((x) => x.startsWith('Unlocked yesterday')) && dates.some((x) => /^Unlocked \d/.test(x)), JSON.stringify(dates.filter((x) => x.startsWith('Unlocked'))));
        t.check('with no sideways scroll at 320', (await overflow(page)) <= 0);
      }
      await page.context().close();
    }
  },

  async gamesort(t) {
    // "Your games" lists the ten highest by rounds, net or biggest win, keeping the keyboard on the heading pressed.
    const games = Object.fromEntries(['dice', 'slots', 'roulette', 'keno', 'wheel', 'mines', 'plinko', 'blackjack', 'baccarat', 'sicbo', 'coinflip'].map((id, i) => [id, { rounds: 20 - i, wagered: 10000, won: 5000 + i * 1000, biggest: id === 'coinflip' ? 90000 : 1000 + i }]));
    const page = await t.page({ seed: { games }, width: 320 });
    await open(page, t.base, '#/progress');
    const names = () => page.locator('.pg-games tbody a').evaluateAll((els) => els.map((e) => e.getAttribute('href').slice(2)));
    const first = await names();
    t.check('by rounds to start: ten rows, the least played left out', first.length === 10 && first[0] === 'dice' && !first.includes('coinflip'), first.join(','));
    await page.locator('[data-k="games-biggest"]').focus();
    await page.keyboard.press('Enter');
    const big = await names();
    const focused = await page.evaluate(() => document.activeElement?.dataset.k);
    t.check('by biggest win: the big one comes first and focus stays on the heading', big[0] === 'coinflip' && focused === 'games-biggest', `${big.join(',')} ${focused}`);
    t.check('the sorted column says so', (await page.locator('.pg-games th[aria-sort="descending"]').textContent()).startsWith('Biggest win'));
    await page.locator('[data-k="games-net"]').click();
    t.check('by net: the best net first', (await names())[0] === 'coinflip' && (await names())[1] === 'sicbo', (await names()).join(','));
    t.check('with no sideways scroll at 320', (await overflow(page)) <= 0 && (await page.locator('.pg-games').evaluate((w) => w.scrollWidth - w.clientWidth)) <= 0);
    if (process.env.SHOTS) await page.locator('.pg-games').screenshot({ path: `${process.env.SHOTS}/gamesort.png` });
  },

  async achsummary(t) {
    // When every achievement XP came this week the number is said once; the recent list says today; the play link looks like one.
    const page = await t.page({ seed: { achievements: { 'first-round': Date.now() - 1000, 'first-win': Date.now() - 900 }, stats: { rounds: 1, wins: 1 }, arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } }, settings: { quietToasts: true } } });
    await open(page, t.base, '#/progress');
    const facts = ((await page.locator('.pg-ach-facts').textContent()) || '').trim();
    t.check('the XP from achievements is said once', (facts.match(/ XP from achievements/g) || []).length === 1, facts);
    const recent = await page.locator('.pg-recent-list li span').allTextContents();
    t.check('recent unlocks say today', recent.length >= 2 && recent.every((x) => /today$/.test(x)), JSON.stringify(recent));
    const link = page.locator('.pg-next-play a');
    t.check('the next achievement’s game is an underlined link', (await link.count()) === 1 && (await link.evaluate((e) => getComputedStyle(e).textDecorationLine)) === 'underline');
  },

  async arcadetiles(t) {
    // The arcade numbers sit as cards that keep their words inside them, at a phone and a desktop width.
    for (const width of [320, 1280]) {
      const page = await t.page({ seed: { arcade: { best: { catch: 130, whack: 40 }, plays: 8, counts: { catch: 4, whack: 4 }, xp: 170 }, stats: { picks: 3 } }, width });
      await open(page, t.base, '#/arcade');
      const got = await page.locator('.arcade-stats').evaluate((s) => {
        const cards = [...s.querySelectorAll('p')].filter((p) => p.getClientRects().length);
        const out = cards.filter((p) => p.scrollWidth > p.clientWidth + 1).map((p) => p.textContent.slice(0, 30));
        return { cards: cards.length, carded: cards.every((p) => parseFloat(getComputedStyle(p).borderTopLeftRadius) >= 10), out, wide: document.documentElement.scrollWidth - innerWidth };
      });
      t.check(`at ${width}: each number is a card with its words inside`, got.cards >= 9 && got.carded && !got.out.length && got.wide <= 0, JSON.stringify(got));
      if (process.env.SHOTS) await page.locator('.arcade-stats').screenshot({ path: `${process.env.SHOTS}/tiles-${width}.png` });
      await page.context().close();
    }
  },

  async lobbyleak(t) {
    // Going to the lobby and back frees the lobby: no elements or listeners pile up, with no pointer or key used.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const measure = async () => {
      for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); }
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      return { nodes: m.Nodes, listeners: m.JSEventListeners };
    };
    const cycle = async () => {
      for (const hash of ['#/dice', '#/']) { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(250); }
    };
    await cycle();
    await cycle();
    const a = await measure();
    for (let i = 0; i < 6; i++) await cycle();
    const b = await measure();
    t.check('six lobby visits keep nothing behind', b.nodes - a.nodes < 1500 && b.listeners - a.listeners < 20, JSON.stringify({ before: a, after: b }));
  },

  async idlework(t) {
    // A page nobody is touching asks for no frame after frame: no hidden particle layer, no meter loop over silence.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/progress');
    await page.waitForTimeout(1500);
    const got = await page.evaluate(async () => {
      let n = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => { n++; return raf(f); };
      await new Promise((r) => setTimeout(r, 3000));
      window.requestAnimationFrame = raf;
      return { frames: n, dust: document.querySelectorAll('canvas.ambient').length };
    });
    t.check('three idle seconds ask for few frames and there is no hidden particle layer', got.frames < 45 && got.dust === 0, JSON.stringify(got));
  },

  async badimport(t) {
    // A file that is not a progress export says why, in plain words, and the save is left exactly as it was.
    const page = await t.page({ seed: { xp: 120, achievements: { 'first-round': 5 } }, width: 320 });
    await open(page, t.base, '#/progress');
    const saved = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return JSON.stringify([s.xp, s.achievements, s.arcade?.best]); });
    const before = await saved();
    for (const [name, text, says] of [
      ['notes.json', 'hello, not a save', /could not be read/],
      ['other.json', '{"format":"something","xp":999999}', /not a Freeplay progress export/],
      ['huge.json', `{"pad":"${'x'.repeat(1100000)}"}`, /too large/],
    ]) {
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((e) => e.remove()));
      await page.locator('input[aria-label="Import a progress file"]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
      await page.waitForSelector('.toast', { timeout: 5000 });
      const said = await page.locator('.toast').first().textContent();
      t.check(`${name}: says why and that nothing changed`, says.test(said) && /Nothing changed\./.test(said) && !/JSON/.test(said) && (await saved()) === before, said);
    }
  },

  async textspacing(t) {
    // WCAG 1.4.12: with wider letter, word, line and paragraph spacing at 320 px, no words are cut off or spill sideways.
    const page = await t.page({ seed: { xp: 900, achievements: { 'first-round': 5 }, arcade: { best: { catch: 130, whack: 40, memory: 100, stack: 12 }, plays: 4, counts: { catch: 1, whack: 1, memory: 1, stack: 1 } }, history: [{ t: Date.now(), k: 'bet', g: 'dice', a: 100, b: 9900 }] }, width: 320 });
    const widen = () => page.addStyleTag({ content: '* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; } p { margin-bottom: 2em !important; }' });
    const look = () => clippedWords(page);
    for (const route of ['progress', 'arcade', 'whack', 'stack', 'lockpick', 'memory', 'catch', 'strike', 'echo', 'reaction', 'dig']) {
      await open(page, t.base, '#/' + route);
      await widen();
      await page.waitForTimeout(400);
      const got = await look();
      t.check(`${route}: nothing cut off with wider text spacing`, got.bad.length === 0 && got.wide <= 0, JSON.stringify(got));
      if (process.env.SHOTS && (got.bad.length || got.wide > 0)) await page.screenshot({ path: `${process.env.SHOTS}/ts-${route}.png`, fullPage: true });
    }
  },

  async forced(t) {
    // High-contrast mode: an unearned star is an outline, an earned one stays solid, and a bar's fill still shows.
    const page = await t.page({ seed: { xp: 900, history: [{ t: Date.now(), k: 'bet', g: 'dice', a: 100, b: 9900 }], arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, t.base, '#/arcade');
    const stars = await page.locator('.arcade-stars').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('i')].map((i) => (getComputedStyle(i, '::before').content.includes('\u2606') && getComputedStyle(i).visibility === 'hidden' ? 'outline' : 'solid'))));
    t.check('unearned stars are outlines and earned ones solid', stars.some((r) => r.join() === 'solid,solid,outline') && stars.some((r) => r.join() === 'outline,outline,outline'), JSON.stringify(stars.slice(0, 3)));
    await open(page, t.base, '#/progress');
    const bars = await page.evaluate(() => [...document.querySelectorAll('.pg-bar, .pg-meter')].filter((b) => b.getClientRects().length).map((b) => {
      const fill = b.querySelector('i');
      return { fill: getComputedStyle(fill).backgroundColor, page: getComputedStyle(document.body).backgroundColor, edge: getComputedStyle(b).borderTopWidth, tall: b.getBoundingClientRect().height };
    }));
    t.check('each bar has an edge and a fill unlike the page', bars.length >= 2 && bars.every((b) => b.fill !== b.page && b.fill !== 'rgba(0, 0, 0, 0)' && b.edge === '1px' && b.tall >= 3), JSON.stringify(bars.slice(0, 3)));
    const differs = (on, off) => page.evaluate(([a, b]) => {
      const bg = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).backgroundColor : null; };
      return { on: bg(a), off: bg(b) };
    }, [on, off]);
    const filter = await differs('.pg-filter[aria-pressed="true"]', '.pg-filter[aria-pressed="false"]');
    const road = await differs('.pg-road li.reached', '.pg-road li:not(.reached)');
    t.check('the chosen filter and the levels reached stand apart', filter.on !== filter.off && road.on !== road.off, JSON.stringify({ filter, road }));
    const words = await page.locator('.pg-stars').first().evaluate((e) => getComputedStyle(e, '::after').content);
    t.check('the table stars show the unearned ones as outlines', words.includes('\u2606'), words);
    await open(page, t.base, '#/arcade');
    const toggle = () => page.locator('.arcade-near').evaluate((e) => getComputedStyle(e).backgroundColor);
    const before = await toggle();
    await page.locator('.arcade-near').click();
    await page.mouse.move(0, 0);
    t.check('the sort toggle shows when it is on', (await toggle()) !== before, `${before} ${await toggle()}`);
    await open(page, t.base, '#/whack');
    const card = await page.locator('.mg-overlay').evaluate((o) => getComputedStyle(o).backgroundColor);
    t.check('a game’s card is solid: the board does not show through it', /^rgb\(/.test(card), card);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/forced-prog.png`, fullPage: true });
  },

  async keysonly(t) {
    // A move by key alone in the four games the card checks drive by pointer or not at all: each one acts on it.
    const begin = async (id, first) => {
      const page = await t.page({ seed: {} });
      if (first) await page.addInitScript(() => { Math.random = () => 0; });
      await open(page, t.base, '#/' + id);
      await page.locator('.mg-overlay button', { hasText: 'Start' }).press('Enter');
      return page;
    };
    let page = await begin('echo', true);
    await page.waitForFunction(() => /your turn/.test(document.querySelector('.ge-status').textContent), null, { timeout: 8000 });
    await page.locator('.ge-pad').first().press('Enter');
    await page.waitForFunction(() => Number(document.querySelector('.mg-score').textContent.split(' ')[0]) > 0, null, { timeout: 4000 }).catch(() => {});
    t.check('echo: Enter on the lit gem scores', !/^0\b/.test((await page.locator('.mg-score').textContent()) || '0'), await page.locator('.mg-score').textContent());
    await page.context().close();

    page = await begin('memory');
    await page.waitForTimeout(START_GUARD);
    await page.locator('.gp-card').first().focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    const up = await page.locator('.gp-card.up, .gp-card.match').count();
    t.check('memory: Enter, an arrow and Space turn two cards', up === 2, `${up} cards up`);
    await page.context().close();

    page = await begin('catch');
    await page.waitForTimeout(START_GUARD);
    const at = () => page.locator('.gc-basket').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    const from = await at();
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(400);
    await page.keyboard.up('ArrowLeft');
    t.check('catch: the left arrow moves the basket left', (await at()) < from - 20, `${from} to ${await at()}`);
    await page.context().close();

    page = await begin('whack');
    let scored = false;
    for (let i = 0; i < 60 && !scored; i++) {
      const hole = await page.evaluate(() => [...document.querySelectorAll('.wg-hole')].findIndex((h) => h.classList.contains('up') && !h.querySelector('.wg-item.bomb')));
      if (hole >= 0) await page.locator('.wg-hole').nth(hole).press('Enter', { timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(150);
      scored = !/^0\b/.test((await page.locator('.mg-score').textContent()) || '0');
    }
    t.check('whack: Enter on a gem scores', scored, await page.locator('.mg-score').textContent());
  },

  async fuzzsave(t) {
    // Saved data that is damaged in any of these ways still opens every screen of the lane, with no error and no junk on it.
    const huge = 1e20;
    const day = '2026-03-02';
    const cases = {
      'far-future times': { achievements: { 'first-round': huge, 'first-win': huge }, history: [{ t: huge, k: 'bet', g: 'dice', a: 100, b: 100 }] },
      'huge numbers': { xp: 1e300, balance: 1e300, stats: { rounds: 1e300, wagered: 1e300, days: 1e300, quickest: huge, picks: 1e300 }, arcade: { best: { memory: 1e300, stack: huge }, plays: 1e300, counts: { memory: 1e300 }, recent: { memory: [huge, huge] }, xp: huge }, games: { dice: { rounds: huge, wagered: huge, won: 1e300, biggest: huge } } },
      'wrong kinds': { xp: 'lots', stats: [], arcade: { best: [], counts: 'x', recent: { memory: 'x' } }, achievements: 7, history: { a: 1 }, week: [], lastWeek: 'x', games: 'x', settings: 'x', arcadeSort: 'x' },
      'odd entries': { achievements: { nope: 5, 'first-round': '5' }, history: [null, 7, {}, { t: 1, k: 'bet' }, { t: 1, k: 'bet', g: '__proto__', a: -1e300, b: -5 }, { t: 0, k: 'win', g: 'x'.repeat(5000), a: 0.5, b: 'x' }], arcade: { best: { nope: 3, constructor: 9 }, counts: { nope: 2 }, lastPlayed: { memory: '9999-99-99' }, bestOn: { memory: '0000-00-00' } }, games: { nope: { rounds: 3 }, constructor: { rounds: 1 } }, week: { start: day, games: ['nope', 'constructor'], claimed: ['nope'], plays: { constructor: 3 } }, lastGame: 'nope' },
      'impossible days': { dailyBonusDay: '9999-99-99', chestDay: '2026-13-45', challengeDay: '', pickDay: 5, day: '9999-99-99', claimedDay: 'x', week: { start: '9999-99-99' }, lastWeek: { start: '9999-99-99', rounds: 1 }, arcade: { best: { memory: 90 }, bestOn: { memory: '9999-99-99' }, lastPlayed: { memory: '2026-02-31' } } },
    };
    for (const [name, seed] of Object.entries(cases)) {
      const page = await t.page({ seed, width: 320 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      for (const route of ['', 'progress', 'arcade', 'memory']) {
        await open(page, t.base, '#/' + route);
        await page.waitForTimeout(400);
        if (route === 'progress') for (const b of await page.locator('.view button[aria-expanded="false"], .view .pg-show-all').all()) await b.click({ timeout: 1000 }).catch(() => {});
        const junk = await page.evaluate(() => (document.querySelector('.view')?.innerText.match(/.{0,30}(Invalid Date|NaN|undefined|\[object|Infinity|e\+\d+).{0,20}/g) || []).slice(0, 3));
        t.check(`${name}, ${route || 'lobby'}: no junk on the screen`, junk.length === 0, JSON.stringify(junk));
      }
      t.check(`${name}: no page error`, errors.length === 0, errors.slice(0, 2).join(' | '));
      await page.context().close();
    }
  },

  async roundtrip(t) {
    // A full save exported, imported into a new browser and exported again is the same progress, field by field.
    const day = '2026-03-02';
    const seed = {
      xp: 640, roundsToday: 0, lastGame: 'memory', pickDay: day, dailyBonusDay: day, challengeDay: day, chestDay: day,
      achievements: { 'first-round': 1000, 'first-win': 2000 },
      stats: { wagered: 5200, won: 4500, wins: 18, rounds: 52, seconds: 900, biggestWin: 700, chests: 3, chestXp: 90, chestBest: 47, picks: 4, days: 6, gems: 9, pairs: 16, perfects: 1, quickest: 210, bonuses: 2 },
      arcade: { best: { memory: 100, reaction: 320, stack: 12 }, plays: 8, counts: { memory: 4, reaction: 3, stack: 1 }, recent: { memory: [80, 100], reaction: [300, 320] }, xp: 170, lastPlayed: { memory: day }, bestOn: { memory: day, stack: '2026-02-20' } },
      games: { dice: { rounds: 12, wagered: 1200, won: 900, biggest: 300 }, slots: { rounds: 40, wagered: 4000, won: 3600, biggest: 700 } },
      history: [{ t: Date.UTC(2026, 2, 1, 10), k: 'bet', g: 'dice', a: 100, b: 9900 }, { t: Date.UTC(2026, 2, 2, 10), k: 'win', g: 'dice', a: 250, b: 10150 }],
      week: { start: day, rounds: 8, payouts: 3, wagered: 800, chests: 1, xpClaimed: 40, games: ['memory', 'stack'], plays: { memory: 2 }, claimed: ['rounds'] },
      lastWeek: { start: '2026-02-23', rounds: 40, games: 3, xp: 120 },
    };
    const save = async (page) => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Export progress' }).click()]);
      return fs.readFileSync(await dl.path(), 'utf8');
    };
    const from = await t.page({ seed });
    await open(from, t.base, '#/progress');
    const first = await save(from);
    const to = await t.page({ seed: {} });
    await open(to, t.base, '#/progress');
    await to.locator('input[type=file]').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(first) });
    await to.waitForTimeout(500);
    const second = await save(to);
    const [a, b] = [JSON.parse(first), JSON.parse(second)];
    const sorted = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
    const differs = [];
    for (const key of Object.keys(a)) {
      if (key === 'exportedAt') continue;
      if (a[key] && typeof a[key] === 'object' && !Array.isArray(a[key])) {
        for (const k of new Set([...Object.keys(a[key]), ...Object.keys(b[key] || {})])) if (!(key === 'stats' && k === 'seconds') && sorted(a[key][k]) !== sorted(b[key]?.[k])) differs.push(`${key}.${k}: ${sorted(a[key][k])} became ${sorted(b[key]?.[k])}`);
      } else if (sorted(a[key]) !== sorted(b[key])) differs.push(`${key}: ${sorted(a[key])} became ${sorted(b[key])}`);
    }
    t.check('export, import into a new browser, export: the same progress', differs.length === 0, differs.slice(0, 8).join('; '));
  },

  async tabsettings(t) {
    // "Fewer flashes and shakes" ticked in another tab reaches the mini-game already open.
    const game = await t.page({ seed: {} });
    await open(game, t.base, '#/whack');
    const calm = () => game.locator('.mg').evaluate((e) => e.classList.contains('calm'));
    const before = await calm();
    const other = await game.context().newPage();
    await open(other, t.base, '#/progress');
    await other.locator('input[data-k="calm"]').check();
    await game.waitForTimeout(400);
    const after = await calm();
    await other.locator('input[data-k="calm"]').uncheck();
    await game.waitForTimeout(400);
    t.check('the open game takes the setting, on and off again', !before && after && !(await calm()), JSON.stringify({ before, after }));
  },

  async bignumbers(t) {
    // The largest totals a save can hold stay inside their boxes at 320 px: Progress, Arcade, the lobby and a start card.
    const n = 999999999999;
    const seed = { xp: n, balance: n, stats: { wagered: n, won: n, wins: n, rounds: n, seconds: n, biggestWin: n, chests: n, chestXp: n, chestBest: n, picks: n, days: n, gems: n, pairs: n, taps: n, perfects: n, bonuses: n }, arcade: { best: { memory: 999999, stack: 999999, catch: 999999 }, plays: n, counts: { memory: n, stack: n, catch: n }, recent: { memory: [999999, 999999, 999999, 999999, 999999] }, xp: 999999999 }, games: { dice: { rounds: n, wagered: n, won: 0, biggest: n }, slots: { rounds: n, wagered: 0, won: n, biggest: n } }, history: [{ t: Date.UTC(2026, 2, 2, 10), k: 'bet', g: 'dice', a: n, b: n }, { t: Date.UTC(2026, 2, 2, 11), k: 'win', g: 'dice', a: n, b: n }] };
    const page = await t.page({ seed, width: 320 });
    for (const route of ['', 'progress', 'arcade', 'memory', 'stack']) {
      await open(page, t.base, '#/' + route);
      await page.waitForTimeout(600);
      const got = await clippedWords(page);
      t.check(`${route || 'lobby'}: huge totals stay inside their boxes`, got.bad.length === 0 && got.wide <= 0, JSON.stringify(got));
      if (process.env.SHOTS && (got.bad.length || got.wide > 0)) await page.screenshot({ path: `${process.env.SHOTS}/big-${route || 'lobby'}.png`, fullPage: true });
    }
  },

  async hammered(t) {
    // Start and Play again pressed over and over, and Back then Forward mid-round, record one play for each round finished
    // and none for a round left.
    const plays = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1') || '{}').arcade?.counts?.strike || 0);
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/');
    await page.evaluate(() => { location.hash = '#/strike'; });
    await page.waitForSelector('.mg-overlay .btn-primary');
    const hammer = () => page.evaluate(() => { const b = document.querySelector('.mg-overlay .btn-primary'); for (let i = 0; i < 6; i++) b.click(); });
    const swing = async (n) => { for (let i = 0; i < n; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); } };
    await hammer();
    await page.waitForTimeout(START_GUARD);
    await swing(2);
    await page.goBack();
    await page.waitForTimeout(300);
    await page.goForward();
    await page.waitForSelector('.mg-overlay .btn-primary');
    await page.waitForTimeout(2500);
    t.check('leaving mid-round records nothing, and the game is back at its start card', (await plays(page)) === 0 && (await page.locator('.hs-gauge[data-live="1"]').count()) === 0, String(await plays(page)));
    await hammer();
    await page.waitForTimeout(START_GUARD);
    await swing(5);
    await finished(page, 15000);
    t.check('one round after six presses of Start records one play', (await plays(page)) === 1, String(await plays(page)));
    await page.waitForTimeout(START_GUARD);
    await hammer();
    await page.waitForTimeout(START_GUARD);
    t.check('six presses of Play again start one round', (await plays(page)) === 1 && (await page.locator('.mg-time').textContent()).startsWith('1 '), await page.locator('.mg-time').textContent());
    await swing(5);
    await finished(page, 15000);
    t.check('and it records one more play', (await plays(page)) === 2, String(await plays(page)));
  },

  async historyolder(t) {
    // All 200 kept moves can be reached: 8, then 40, then 40 more at a time; Show fewer goes back to the start.
    const history = Array.from({ length: 200 }, (_, i) => ({ t: Date.UTC(2026, 2, 1) + i * 60000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 9000 + i }));
    const page = await t.page({ seed: { history }, width: 320 });
    await open(page, t.base, '#/progress');
    const shown = () => page.locator('.pg-history tbody tr:not([hidden])').count();
    const more = page.locator('[data-k="all-history"]');
    const older = page.locator('.pg-older');
    t.check('8 rows, and no older button yet', (await shown()) === 8 && (await older.count()) === 0 && (await more.textContent()) === 'Show the newest 40', await more.textContent());
    await more.click();
    t.check('then 40, with 40 older on offer', (await shown()) === 40 && (await older.textContent()) === 'Show 40 older moves', String(await shown()));
    for (let i = 0; i < 4; i++) { await older.press('Enter'); await page.waitForTimeout(50); }
    t.check('four presses reach all 200, and the button goes', (await shown()) === 200 && (await older.count()) === 0, String(await shown()));
    t.check('focus stays by the list', await page.evaluate(() => document.activeElement?.dataset?.k === 'all-history'));
    await more.click();
    await more.click();
    t.check('Show fewer goes back to the start', (await shown()) === 40 && (await older.count()) === 1, String(await shown()));
    await older.click();
    await page.locator('[data-k="filter-win"]').click();
    t.check('a filter starts again at its newest 40', (await shown()) === 40 && (await older.textContent()) === 'Show 40 older moves', String(await shown()));
  },

  async lastweekclock(t) {
    // Just after midnight on the Monday after the clocks go forward, the week before is still "Last week".
    const page = await t.page({ zone: 'Europe/London', seed: { lastWeek: { start: '2026-03-23', rounds: 12, games: 1, xp: 30 }, week: { start: '2026-03-30', claimed: [] } } });
    await page.clock.install({ time: new Date('2026-03-29T23:30:00Z') }); // Monday 00:30 in London, summer time
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-last-week').textContent().catch(() => '')) || '').trim();
    t.check('the week before is named last week', /^Last week: 12 /.test(line), line);
  },

  async mgtoast(t) {
    // A new player's first round unlocks several things at once: no pop-up lands on the result card's buttons.
    for (const [width, height] of [[390, 844], [320, 568], [667, 375]]) {
      const page = await t.page({ seed: {} });
      await page.setViewportSize({ width, height });
      await open(page, t.base, '#/strike');
      await start(page);
      for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
      await finished(page, 15000);
      let worst = [];
      let most = 0;
      for (let k = 0; k < 8; k++) {
        const got = await page.evaluate(() => {
          const toasts = [...document.querySelectorAll('.toast')].map((e) => e.getBoundingClientRect());
          const hit = [...document.querySelectorAll('.mg-overlay button')].filter((b) => {
            const r = b.getBoundingClientRect();
            return r.width && toasts.some((a) => a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top);
          }).map((b) => `${b.textContent.trim()} under ${toasts.length} pop-ups`);
          return { hit, n: toasts.length };
        });
        most = Math.max(most, got.n);
        if (got.hit.length) worst = got.hit;
        if (process.env.SHOTS && got.hit.length) await page.screenshot({ path: `${process.env.SHOTS}/toast-${width}.png` });
        await page.waitForTimeout(500);
      }
      t.check(`at ${width}x${height}: pop-ups (${most} at most) leave Play again and Lobby free`, most > 0 && worst.length === 0, `${worst.join(', ')} most=${most}`);
      await page.context().close();
    }
  },

  async textspacingopen(t) {
    // Everything shown (every achievement, every move), with WCAG 1.4.12 spacing at 320: still nothing cut off.
    const history = Array.from({ length: 60 }, (_, i) => ({ t: Date.UTC(2026, 2, 1) + i * 60000, k: i % 2 ? 'win' : 'bet', g: 'rouletteboost', a: 2500, b: 9000 + i }));
    const page = await t.page({ seed: { xp: 900, history, games: { rouletteboost: { rounds: 30, wagered: 75000, won: 70000, biggest: 9000 } }, achievements: { 'first-round': 5 } }, width: 320 });
    await open(page, t.base, '#/progress');
    await page.locator('.pg-ach-tools .pg-more').click();
    await page.locator('[data-k="all-history"]').click();
    await page.addStyleTag({ content: '* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; } p { margin-bottom: 2em !important; }' });
    await page.waitForTimeout(400);
    const got = await clippedWords(page);
    t.check('all of it shown: nothing cut off with wider text spacing', got.bad.length === 0 && got.wide <= 0, JSON.stringify(got));
  },

  async cardnames(t) {
    // Gem Pairs by ear: a hidden card is only "Hidden card"; a turned one is named by its picture.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/memory');
    await start(page);
    const names = () => page.locator('.gp-card').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    const hidden = await names();
    await page.locator('.gp-card').nth(0).press('Enter');
    const turned = (await names())[0];
    t.check('hidden cards give nothing away and a turned card says what it is', hidden.every((n) => /^Hidden card/.test(n)) && !/^Hidden/.test(turned) && turned.length > 2, JSON.stringify({ hidden: hidden.slice(0, 2), turned }));
  },

  async resetfocus(t) {
    // The Reset progress dialog takes the focus, and Keep it hands it back to the button that opened it.
    const page = await t.page({ seed: { xp: 50 } });
    await open(page, t.base, '#/progress');
    const button = page.locator('button', { hasText: 'Reset progress' }).first();
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.modal');
    await page.waitForTimeout(200);
    t.check('focus moves into the dialog', await page.evaluate(() => !!document.activeElement.closest('.modal')));
    await page.locator('.modal button', { hasText: 'Keep it' }).press('Enter');
    await page.waitForTimeout(300);
    t.check('and back to Reset progress', await page.evaluate(() => /Reset progress/.test(document.activeElement.textContent) && !document.activeElement.closest('.modal')), await page.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.textContent.slice(0, 40)));
  },

  async hiddenfinish(t) {
    // The tab is hidden as the last swing lands: the round is recorded once, hidden or back.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/strike');
    await start(page);
    const hide = (hidden) => page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    await hide(true);
    await page.waitForTimeout(3000);
    await hide(false);
    await finished(page, 15000);
    await page.waitForTimeout(800);
    const got = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1')); return { plays: s.arcade.counts.strike, recent: s.arcade.recent.strike?.length }; });
    t.check('one round, one play, one score', got.plays === 1 && got.recent === 1, JSON.stringify(got));
  },

  async stillness(t) {
    // With reduce-motion set, nothing on the lane's screens is still animating a moment after it opens.
    const page = await t.page({ seed: { xp: 900, achievements: { 'first-round': 5 }, arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ['progress', 'arcade', 'whack', 'stack', 'lockpick', 'memory', 'catch', 'strike', 'echo', 'reaction', 'dig']) {
      await open(page, t.base, '#/' + route);
      await page.waitForTimeout(1200);
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${a.animationName || a.transitionProperty || 'script'} on ${a.effect?.target?.className || a.effect?.target?.tagName}`).slice(0, 5));
      t.check(`${route}: nothing keeps moving`, moving.length === 0, moving.join(', '));
    }
  },

  async taborder(t) {
    // Tab goes down the page, and only jumps back up to start the next column.
    const page = await t.page({ seed: { xp: 900, history: [{ t: Date.UTC(2026, 2, 2), k: 'bet', g: 'dice', a: 100, b: 9900 }], arcade: { best: { memory: 100 }, plays: 1, counts: { memory: 1 } } } });
    for (const route of ['progress', 'arcade']) {
      await open(page, t.base, '#/' + route);
      await page.waitForTimeout(600);
      await page.locator('.view .mg-back').first().focus();
      const stops = [];
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press('Tab');
        const at = await page.evaluate(() => {
          const e = document.activeElement;
          if (!e || !e.closest('.view')) return null;
          const r = e.getBoundingClientRect();
          return { x: Math.round(r.left), y: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), name: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24) };
        });
        if (!at) break;
        stops.push(at);
      }
      const back = stops.slice(1).map((b, i) => [stops[i], b]).filter(([a, b]) => b.bottom < a.y - 8 && b.x < a.x + 100).map(([a, b]) => `${a.name} (${a.x},${a.y}) then ${b.name} (${b.x},${b.y})`);
      t.check(`${route}: ${stops.length} stops in reading order`, stops.length > 8 && back.length === 0, back.slice(0, 3).join('; '));
    }
  },

  async rotate(t) {
    // The phone turned twice in the middle of a round: the board stays inside the screen and the round finishes.
    const page = await t.page({ seed: {}, width: 390, touch: true });
    await open(page, t.base, '#/strike');
    await start(page);
    const swing = async (n) => { for (let i = 0; i < n; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); } };
    const inside = () => page.evaluate(() => { const r = document.querySelector('.mg-board').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), w: innerWidth, wide: document.documentElement.scrollWidth - innerWidth, h: Math.round(r.height) }; });
    const ok = (b) => b.left >= 0 && b.right <= b.w && b.wide <= 0 && b.h >= 150;
    await swing(2);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(400);
    const side = await inside();
    await swing(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const upright = await inside();
    await swing(2);
    await finished(page, 15000);
    t.check('the board stays on screen sideways and upright', ok(side) && ok(upright), JSON.stringify({ side, upright }));
    t.check('and the round ran to its fifth swing', /^5 /.test((await page.locator('.mg-time').textContent()) || ''), await page.locator('.mg-time').textContent());
  },

  async muted(t) {
    // Sound off means no sound source is ever started: by a mini-game round, the chest or the daily bonus.
    const page = await t.page({ seed: {} });
    await page.addInitScript(() => {
      localStorage.setItem('freeplay.audio', JSON.stringify({ v: 2, music: false, fx: false, vol: 0.7 }));
      window.__started = 0;
      for (const C of [window.OscillatorNode, window.AudioBufferSourceNode]) {
        const start = C.prototype.start;
        C.prototype.start = function (...a) { window.__started++; return start.apply(this, a); };
      }
    });
    await open(page, t.base, '#/progress');
    await page.locator('.pg-chest-open').click();
    await page.locator('button', { hasText: 'Claim 25 XP' }).click();
    await open(page, t.base, '#/strike');
    await start(page);
    for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').click(); }
    await finished(page, 15000);
    await page.waitForTimeout(1500);
    t.check('no sound source started', (await page.evaluate(() => window.__started)) === 0, String(await page.evaluate(() => window.__started)));
  },

  async savesize(t) {
    // Six hundred rounds later the history is still 200 moves and the save under 100 KB.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/dice');
    const got = await page.evaluate(async () => {
      const s = await import('/js/store.js');
      for (let i = 0; i < 600; i++) { s.placeBet(10); s.payout(10); s.finishRound({}); if (i % 3 === 0) s.recordArcade('catch', 50 + (i % 90), 5); }
      const text = localStorage.getItem('freeplay.v1');
      return { history: JSON.parse(text).history.length, kb: Math.round(text.length / 1024) };
    });
    t.check('history stays at 200 and the save stays small', got.history === 200 && got.kb < 100, JSON.stringify(got));
  },

  async bigtext(t) {
    // The browser's text size at 200% (WCAG 1.4.4) on a 390 px phone: words are not cut off and nothing scrolls sideways.
    const page = await t.page({ seed: { xp: 900, achievements: { 'first-round': 5 }, arcade: { best: { catch: 130, whack: 40, memory: 100, stack: 12 }, plays: 4, counts: { catch: 1, whack: 1, memory: 1, stack: 1 } }, history: [{ t: Date.UTC(2026, 2, 2, 10), k: 'bet', g: 'dice', a: 100, b: 9900 }] }, width: 390 });
    for (const route of ['progress', 'arcade', 'whack', 'stack', 'lockpick', 'memory', 'catch', 'strike', 'echo', 'reaction', 'dig']) {
      await open(page, t.base, '#/' + route);
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      await page.waitForTimeout(500);
      const got = await clippedWords(page);
      t.check(`${route}: text at 200% is all there`, got.bad.length === 0 && got.wide <= 0, JSON.stringify(got));
      if (await page.locator('.mg-overlay:not([hidden])').count()) {
        const hidden = await page.locator('.mg-overlay').evaluate((o) => o.scrollHeight - o.clientHeight);
        t.check(`${route}: the whole start card shows at 200%, with no inner scroll`, hidden <= 1, `${hidden} px out of sight`);
        await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
        const tall = await page.locator('.mg-stage').evaluate((s) => s.style.minHeight);
        t.check(`${route}: once playing, the board is its own size again`, tall === '', tall);
      }
      if (process.env.SHOTS && (got.bad.length || got.wide > 0)) await page.screenshot({ path: `${process.env.SHOTS}/bt-${route}.png` });
    }
  },

  async locales(t) {
    // Dates and times in other languages and digits: they fit at 320 and nothing reads as broken.
    const history = [{ t: Date.UTC(2026, 2, 2, 22, 45), k: 'bet', g: 'dice', a: 100, b: 9900 }, { t: Date.UTC(2026, 1, 20, 11), k: 'win', g: 'roulette', a: 250, b: 10150 }];
    for (const locale of ['de-DE', 'ar-EG', 'ja-JP', 'fi-FI']) {
      const page = await t.page({ locale, width: 320, seed: { history, achievements: { 'first-round': Date.UTC(2026, 1, 1) }, arcade: { best: { memory: 100 }, bestOn: { memory: '2026-02-20' }, plays: 1, counts: { memory: 1 } }, lastWeek: { start: '2026-02-23', rounds: 40, games: 3, xp: 120 } } });
      await open(page, t.base, '#/progress');
      await page.waitForTimeout(400);
      const got = await clippedWords(page);
      const junk = await page.evaluate(() => (document.querySelector('.view').innerText.match(/.{0,20}(Invalid Date|NaN|undefined).{0,20}/g) || []).slice(0, 3));
      t.check(`${locale}: dates and times fit and read as dates`, got.bad.length === 0 && got.wide <= 0 && junk.length === 0, JSON.stringify({ ...got, junk }));
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/loc-${locale}.png`, fullPage: true });
      await page.context().close();
    }
  },

  async redraw(t) {
    // A full save: pressing a history filter redraws the page at once (47 to 96 ms at a quarter of the speed when it was
    // written, 2026-12-24). Timed at full speed, best of six, so a busy machine does not fail it: this catches a slowdown
    // of several times, not a few milliseconds.
    const history = Array.from({ length: 200 }, (_, i) => ({ t: Date.UTC(2026, 2, 1) + i * 60000, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 100, b: 9000 + i }));
    const page = await t.page({ seed: { xp: 5000, history, games: Object.fromEntries(['dice', 'slots', 'blackjack', 'roulette', 'crash', 'hilo'].map((g) => [g, { rounds: 50, wagered: 5000, won: 4000, biggest: 300 }])) } });
    await open(page, t.base, '#/progress');
    await page.waitForTimeout(600);
    const ms = await page.evaluate(async () => {
      const times = [];
      for (const id of ['bet', 'win', 'claim', 'all', 'bet', 'all']) {
        const t0 = performance.now();
        document.querySelector(`[data-k="filter-${id}"]`).click();
        document.body.offsetHeight; // the layout the press brings
        times.push(performance.now() - t0);
      }
      return times.map(Math.round).sort((a, b) => a - b);
    });
    t.check('a filter press redraws in under 100 ms', ms[0] < 100, `${ms.join(', ')} ms`);

    // and with every "Show all" open (the achievements, the days, the longest history list)
    await page.locator('[data-k="all-achievements"]').click();
    await page.locator('[data-k="all-history"]').click();
    for (let i = 0; i < 5 && (await page.locator('.pg-older').count()); i++) await page.locator('.pg-older').click();
    const open_ = await page.evaluate(async () => {
      const times = [];
      // a sort press redraws the page and keeps the list as long as it was (a filter press starts it again)
      for (const key of ['net', 'biggest', 'rounds', 'net', 'biggest', 'rounds']) {
        const t0 = performance.now();
        document.querySelector(`[data-k="games-${key}"]`).click();
        document.body.offsetHeight;
        times.push(performance.now() - t0);
      }
      return { times: times.map(Math.round).sort((a, b) => a - b), rows: document.querySelectorAll('.pg-history tbody tr:not([hidden])').length };
    });
    t.check('and in under 150 ms with everything shown, all 200 moves listed', open_.times[0] < 150 && open_.rows === 200, `${open_.times.join(', ')} ms, ${open_.rows} rows`);
  },

  async fullstore(t) {
    // Storage full: a round still counts for the visit, and the page says it is not being saved.
    const page = await t.page({ seed: {} });
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await open(page, t.base, '#/strike');
    await start(page);
    for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    await finished(page, 15000);
    const scored = parseInt((await page.locator('.mg-score').textContent()) || '', 10); // a swing can miss: 0 is a score
    const best = parseInt((await page.locator('.mg-best').textContent()) || '', 10);
    await page.evaluate(() => { location.hash = '#/progress'; });
    await page.waitForSelector('.pg-page');
    const notice = ((await page.locator('.pg-unsaved').textContent().catch(() => '')) || '').trim();
    const row = (await page.locator('.pg-bests tbody tr', { hasText: 'High Striker' }).textContent()) || '';
    t.check('the round stays for the visit and the page says nothing is saved', best === scored && /not saving/.test(notice) && !/Not played/.test(row), JSON.stringify({ scored, best, notice: notice.slice(0, 40), row }));
  },

  async fullclaims(t) {
    // Storage full and claiming: each claim still counts for the visit, and the page says once that nothing is saved.
    const W = await weekly();
    const huge = { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], claimed: [] };
    const page = await t.page({ seed: { week: huge } });
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await open(page, t.base, '#/progress');
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.locator('.pg-chest-open').click();
    await page.locator('[data-k="bonus"]').click();
    for (const k of await page.locator('.pg-weekly-claim:enabled').evaluateAll((els) => els.map((e) => e.dataset.k))) await page.locator(`[data-k="${k}"]`).click();
    await page.waitForTimeout(600);
    const got = await page.evaluate(() => ({
      notes: [...document.querySelectorAll('.view .pg-unsaved')].filter((e) => e.getClientRects().length).length,
      offered: [...document.querySelectorAll('.pg-chest-open, [data-k="bonus"], .pg-weekly-claim')].filter((b) => !b.disabled).length,
      toasts: [...document.querySelectorAll('.toast')].map((e) => e.textContent).filter((x) => /sav/i.test(x)).length,
    }));
    t.check('all five claims count, with one note and no repeats', got.notes === 1 && got.offered === 0 && got.toasts === 0 && errors.length === 0, JSON.stringify({ ...got, errors }));
  },

  async bigstart(t) {
    // At 200% text on a small phone the score boxes and rules take a screen of their own: pressing Start must still leave
    // the part you play with in view.
    const parts = { whack: '.wg-hole', stack: '.st-board', memory: '.gp-card', reaction: '.qd-pad', catch: '.gc-basket', echo: '.ge-pad', strike: '.hs-gauge', lockpick: '.lp-digit', dig: '.gd-cell' };
    const off = [];
    for (const [id, sel] of Object.entries(parts)) {
      const page = await t.page({ seed: {}, width: 320 });
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, t.base, '#/' + id);
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      await page.waitForTimeout(400);
      await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
      await page.waitForTimeout(900);
      const seen = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0; return { top: Math.round(r.top), bottom: Math.round(r.bottom), header: Math.round(top), view: innerHeight, shown: Math.round(Math.min(r.bottom, innerHeight) - Math.max(r.top, top)), tall: Math.round(r.height) }; }, sel);
      if (seen.shown < Math.min(seen.tall, 60)) off.push([id, seen]);
      await page.context().close();
    }
    t.check('the board is on screen once the round starts, in all nine', off.length === 0, JSON.stringify(off));
  },

  async spilldialogs(t) {
    // The reset and break dialogs on the narrowest phone at 200% text: words in their boxes, every button can be
    // brought on screen.
    const read = (page) => page.evaluate(async () => {
      const modal = document.querySelector('.modal');
      if (!modal) return { none: true };
      const box = modal.getBoundingClientRect();
      const out = [];
      const walk = document.createTreeWalker(modal, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || !n.parentElement.getClientRects().length) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const over = Math.max(0, ...[...range.getClientRects()].map((r) => Math.max(r.right - box.right, box.left - r.left)));
        if (over > 2) out.push(`${n.textContent.trim().slice(0, 20)} +${Math.round(over)}`);
      }
      const hidden = [...modal.querySelectorAll('button')].filter((b) => { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.top < -2 || r.bottom > innerHeight + 2 || r.right > innerWidth + 2; }).map((b) => b.textContent);
      return { out, hidden, buttons: modal.querySelectorAll('button').length };
    });
    const ok = (r) => !r.none && r.buttons > 0 && r.out.length === 0 && r.hidden.length === 0;
    const big = (page) => page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const small = { width: 320, height: 568 };

    const page = await t.page({ seed: { xp: 500 }, width: 320 });
    await page.setViewportSize(small);
    await open(page, t.base, '#/progress');
    await big(page);
    await page.locator('[data-k="reset"]').click();
    await page.waitForSelector('.modal');
    const reset = await read(page);
    t.check('the reset dialog holds its words and buttons', ok(reset), JSON.stringify(reset));
    await page.keyboard.press('Escape');
    await page.waitForSelector('.modal', { state: 'detached' });

    const shut = await t.page({ seed: { breakUntil: Date.now() + 86400000 }, width: 320 });
    await shut.setViewportSize(small);
    await open(shut, t.base, '#/');
    await big(shut);
    await shut.waitForSelector('.modal');
    const lock = await read(shut);
    t.check('and the break dialog', ok(lock), JSON.stringify(lock));
  },

  async bigsideways(t) {
    // A phone held sideways with 200% text: every start card, and two result cards, keep all their words and buttons
    // inside the stage (the stage cuts off what runs past it).
    const read = (page) => page.evaluate(() => {
      const stage = document.querySelector('.mg-stage').getBoundingClientRect();
      const card = document.querySelector('.mg-overlay');
      const cut = [...card.querySelectorAll('h3, p, button')].filter((e) => {
        if (!e.getClientRects().length || e.closest('.sr-only')) return false;
        e.scrollIntoView({ block: 'nearest' });
        const r = e.getBoundingClientRect();
        const s = document.querySelector('.mg-stage').getBoundingClientRect();
        return r.top < s.top - 2 || r.bottom > s.bottom + 2 || r.left < s.left - 2 || r.right > s.right + 2;
      }).map((e) => e.textContent.slice(0, 24));
      return { cut, stage: Math.round(stage.height) };
    });
    const bad = [];
    for (const id of ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig']) {
      const page = await t.page({ seed: {} });
      await page.setViewportSize({ width: 667, height: 375 });
      await open(page, t.base, '#/' + id);
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      await page.waitForTimeout(700);
      const opening = await read(page);
      if (opening.cut.length) bad.push([id, 'start', opening]);
      if (id === 'strike' || id === 'lockpick') {
        await start(page);
        if (id === 'strike') for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
        else for (let i = 0; i < 10 && !(await page.locator('.lp-try').isDisabled()); i++) await page.locator('.lp-try').press('Enter');
        await finished(page, 20000);
        await page.waitForTimeout(700);
        const ending = await read(page);
        if (ending.cut.length) bad.push([id, 'result', ending]);
      }
      await page.context().close();
    }
    t.check('nothing on a card is cut off', bad.length === 0, JSON.stringify(bad));
  },

  async shapes(t) {
    // At normal text the shapes hold across widths: the five ranks in one row from 360 px up (600 has a narrow card),
    // and the score boxes label over value, sideways phones included.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/progress');
    const wrapped = [];
    for (const [w, ht] of [[360, 700], [390, 844], [768, 1024], [844, 390], [1024, 768], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: ht });
      await page.waitForTimeout(200);
      const rows = await page.locator('.pg-road li').evaluateAll((els) => new Set(els.map((e) => e.offsetTop)).size);
      if (rows !== 1) wrapped.push([w, rows]);
    }
    t.check('the ranks sit in one row', wrapped.length === 0, JSON.stringify(wrapped));
    await open(page, t.base, '#/memory');
    const lying = [];
    for (const [w, ht] of [[320, 640], [390, 844], [667, 375], [844, 390], [768, 1024], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: ht });
      await page.waitForTimeout(200);
      const way = await page.locator('.mg-stat:visible').first().evaluate((e) => getComputedStyle(e).flexDirection);
      if (way !== 'column') lying.push([w, ht, way]);
    }
    t.check('the score boxes keep label over value', lying.length === 0, JSON.stringify(lying));
  },

  async toastbig(t) {
    // After a first round on a small phone at 200% text, the unlock notices stay clear of Play again and Lobby.
    const page = await t.page({ seed: {}, width: 320 });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/strike');
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await start(page);
    for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    await finished(page, 20000);
    await page.waitForSelector('.toast', { timeout: 5000 });
    const got = await page.evaluate(() => {
      const low = Math.max(...[...document.querySelectorAll('.toast')].map((e) => e.getBoundingClientRect().bottom));
      const high = Math.min(...[...document.querySelectorAll('.mg-actions button')].map((e) => e.getBoundingClientRect().top));
      return { notices: Math.round(low), buttons: Math.round(high), through: getComputedStyle(document.querySelector('.live-region')).pointerEvents };
    });
    t.check('notices end above the buttons and pass taps through', got.notices < got.buttons && got.through === 'none', JSON.stringify(got));
  },

  async historygame(t) {
    // The chip history can show one table's moves; the choice stays through a filter press and a visit to a game.
    const at = (i, k, g) => ({ t: Date.UTC(2026, 2, 2, 10, i), k, ...(g ? { g } : {}), a: 100 + i, b: 9000 + i });
    const history = [at(0, 'claim'), at(1, 'bet', 'dice'), at(2, 'win', 'dice'), at(3, 'bet', 'slots'), ...Array.from({ length: 60 }, (_, i) => at(10 + i, 'bet', 'slots'))];
    const page = await t.page({ seed: { history }, width: 320 });
    await open(page, t.base, '#/progress');
    const pick = page.getByLabel('Where');
    const rows = () => page.locator('.pg-history tbody tr td:nth-child(3)').allTextContents();
    const options = await pick.locator('option').allTextContents();
    t.check('it offers the places that have moves', options.length === 4 && options[0] === 'Everywhere' && options.includes('Lobby'), JSON.stringify(options));
    await pick.focus();
    await pick.selectOption('dice');
    await page.waitForTimeout(200);
    const dice = await rows();
    t.check('one table: only its moves, and focus stays on the picker', dice.length === 2 && new Set(dice).size === 1 && (await page.evaluate(() => document.activeElement?.dataset.k)) === 'where', JSON.stringify({ dice }));
    await page.locator('[data-k="filter-claim"]').click();
    t.check('with a kind that has none there, it says so', /No moves of this kind there/.test(await page.locator('.view').textContent()));
    await page.locator('[data-k="filter-bet"]').click();
    await open(page, t.base, '#/dice');
    await open(page, t.base, '#/progress');
    t.check('both choices are kept after a visit to a game', (await pick.inputValue()) === 'dice' && (await rows()).length === 1);
    await pick.selectOption('');
    t.check('and Everywhere brings the list back', (await rows()).length > 30);
    const fit = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, tall: Math.round(document.querySelector('.pg-where-pick').getBoundingClientRect().height) }));
    t.check('it fits a small phone and a finger', fit.over <= 0 && fit.tall >= 44, JSON.stringify(fit));
    // from "Your games", a table's rounds figure brings up its moves
    const played = await t.page({ seed: { history, games: { dice: { rounds: 1, wagered: 101, won: 102, biggest: 102 }, slots: { rounds: 61, wagered: 6000, won: 0, biggest: 0 } } }, width: 320 });
    await open(played, t.base, '#/progress');
    const link = played.getByRole('button', { name: /^1 round: show .* in the chip history$/ });
    await link.focus();
    await played.keyboard.press('Enter');
    await played.waitForTimeout(300);
    const got = await played.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { k: a.dataset.k, value: a.value, seen: r.top >= 0 && r.bottom <= innerHeight, rows: document.querySelectorAll('.pg-history tbody tr').length, over: document.documentElement.scrollWidth - innerWidth }; });
    t.check('a rounds figure in "Your games" shows that table in the history', got.k === 'where' && got.value === 'dice' && got.seen && got.rows === 2 && got.over <= 0, JSON.stringify(got));
    const one = await t.page({ seed: { history: [at(1, 'bet', 'dice')] } });
    await open(one, t.base, '#/progress');
    t.check('with one place, there is nothing to pick', (await one.getByLabel('Where').count()) === 0);
  },

  async importmidround(t) {
    // A file imported in another tab while a round runs: the round's result lands on top of what was imported.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/strike');
    await start(page);
    for (let i = 0; i < 2; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    const other = await page.context().newPage();
    await open(other, t.base, '#/progress');
    const imported = await other.evaluate(async () => {
      const s = await import('/js/store.js');
      const file = { ...s.exportProgress(), xp: 1000, arcade: { best: { whack: 40 }, plays: 7, counts: { whack: 7 }, recent: { whack: [40] }, xp: 70 } };
      const r = s.importProgress(file);
      return { ok: r.ok, xp: s.getState().xp };
    });
    await page.bringToFront();
    for (let i = 0; i < 3; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    await finished(page, 15000);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')));
    const score = parseInt(await page.locator('.mg-score').textContent(), 10);
    t.check('both are kept: the imported records and the round just played', imported.ok && after.xp > 1000 && after.arcade.best.whack === 40 && after.arcade.best.strike === score && after.arcade.counts.strike === 1 && after.arcade.counts.whack === 7 && after.arcade.plays === 8, JSON.stringify({ imported, xp: after.xp, arcade: after.arcade, score }));
  },

  async stackclick(t) {
    // Only the primary button drops a slab: a right click (or a middle one) for a menu leaves the tower as it is.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/stack');
    await start(page);
    await page.waitForTimeout(300);
    const count = () => page.locator('.st-block').count();
    const before = await count();
    await page.locator('.mg-stage').click({ button: 'right' });
    await page.locator('.mg-stage').click({ button: 'middle' });
    await page.waitForTimeout(300);
    const after = await count();
    await page.locator('.mg-stage').click();
    await page.waitForTimeout(300);
    t.check('right and middle clicks drop nothing; a left click drops', after === before && (await count()) > before, JSON.stringify({ before, after, then: await count() }));
  },

  async historylapse(t) {
    // The chosen "Where" goes back to Everywhere when its last move leaves the kept history, here from another tab.
    const history = [{ t: Date.UTC(2026, 2, 2, 9), k: 'bet', g: 'dice', a: 100, b: 9000 }, ...Array.from({ length: 30 }, (_, i) => ({ t: Date.UTC(2026, 2, 2, 10, i), k: 'bet', g: 'slots', a: 100, b: 8000 }))];
    const page = await t.page({ seed: { history } });
    await open(page, t.base, '#/progress');
    await page.getByLabel('Where').selectOption('dice');
    const other = await page.context().newPage();
    await open(other, t.base, '#/progress');
    await other.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1')); s.history = s.history.filter((e) => e.g !== 'dice'); s.history.push({ t: Date.now(), k: 'claim', a: 100, b: 9100 }); localStorage.setItem('freeplay.v1', JSON.stringify(s)); });
    await page.bringToFront();
    await page.waitForTimeout(500);
    const got = await page.evaluate(() => ({ value: document.querySelector('.pg-where-pick')?.value, rows: document.querySelectorAll('.pg-history tbody tr').length }));
    t.check('it lapses to Everywhere and the list is back', got.value === '' && got.rows > 20, JSON.stringify(got));
  },

  async screentitles(t) {
    // The browser tab names Arcade and Your numbers, also after a mini-game.
    const page = await t.page({ seed: {} });
    const seen = [];
    for (const route of ['arcade', 'whack', 'arcade', 'progress', 'dig', 'progress', '']) {
      await open(page, t.base, '#/' + route);
      await page.waitForTimeout(150);
      seen.push([route, await page.title()]);
    }
    const ok = seen.every(([r, x]) => (r === 'arcade' ? /Arcade/.test(x) : r === 'progress' ? /Your numbers/.test(x) : r === 'whack' ? /Whack-a-Gem/.test(x) : r === 'dig' ? /Gem Dig/.test(x) : !/Arcade|Your numbers|Gem Dig/.test(x)));
    t.check('each screen names itself in the tab', ok, JSON.stringify(seen));
  },

  async jumpsideways(t) {
    // On a phone held sideways, each jump button brings its part to the screen, clear of the header.
    const page = await t.page({ seed: { xp: 900 } });
    await page.setViewportSize({ width: 844, height: 390 });
    await open(page, t.base, '#/progress');
    const bad = [];
    for (const [label, sel] of [['Today', '.pg-today'], ['Trophies', '.pg-h3:text-matches("^Achievements")'], ['Games', '.pg-h3:text-is("Your games")'], ['History', '.pg-h3:text-is("Chip history")'], ['Settings', '.pg-h3:text-is("Settings")']]) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator(`[data-k="jump-${label}"]`).click();
      await page.waitForTimeout(900);
      const target = await page.locator(sel).first().boundingBox();
      const header = await page.evaluate(() => Math.round(Math.max(0, document.querySelector('.topbar').getBoundingClientRect().bottom)));
      if (!(target && target.y >= header - 2 && target.y < 300)) bad.push([label, Math.round(target?.y), header]);
    }
    t.check('every jump lands in view under the header', bad.length === 0, JSON.stringify(bad));
  },

  async breakarcade(t) {
    // A break closes the whole floor: every free mini-game says so at Start and plays nothing. Your numbers stays open.
    const page = await t.page({ seed: { breakUntil: Date.now() + 3600000 } });
    await open(page, t.base, '#/');
    await page.locator('.modal button', { hasText: 'Back to lobby' }).click();
    const open_ = [];
    for (const game of ['whack', 'memory', 'stack', 'dig', 'catch', 'echo', 'strike', 'reaction', 'lockpick']) {
      await page.evaluate((g) => { location.hash = `#/${g}`; }, game);
      await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
      const said = ((await page.locator('.modal').textContent({ timeout: 3000 }).catch(() => '')) || '');
      if (!/on a break/.test(said) || !(await page.locator('.mg-overlay:not([hidden])').count())) open_.push(game);
      await page.locator('.modal button', { hasText: 'Back to lobby' }).click({ timeout: 3000 }).catch(() => {});
      await page.waitForFunction(() => location.hash === '#/' && !document.querySelector('.modal'));
    }
    t.check('all nine mini-games are closed during a break', open_.length === 0, open_.join(', '));
    await page.evaluate(() => { location.hash = '#/progress'; });
    await page.waitForSelector('.pg-page');
    t.check('and Your numbers stays open', (await page.locator('.modal').count()) === 0 && (await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).arcade?.plays || 0)) === 0);
    await freeGamesOnBreak(t);
  },

  async lightdialogs(t) {
    // The break, out-of-tokens and reality-check dialogs are light like the rest of the site: no dark box inside, and the
    // session line reads as words.
    const dark = (page) => page.evaluate(() => [...document.querySelectorAll('.modal [data-isle]')].map((e) => e.tagName));
    for (const [name, seed] of [['break', { breakUntil: Date.now() + 1800000 }], ['out of tokens', { balance: 0 }], ['reality check', {}]]) {
      const page = await t.page({ seed, width: 390 });
      await open(page, t.base, '#/dice');
      if (name === 'out of tokens') await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click();
      if (name === 'reality check') await page.evaluate(async () => { const s = await import('/js/store.js'); for (let i = 0; i < 1201; i++) s.tickSecond(); });
      await page.waitForSelector('.modal', { timeout: 6000 });
      await page.waitForTimeout(500);
      t.check(`the ${name} dialog has no dark box in it`, (await dark(page)).length === 0, (await dark(page)).join(', '));
      const under = await page.evaluate(() => { const b = document.querySelector('.modal-actions button').getBoundingClientRect(); const m = document.querySelector('.modal-body').getBoundingClientRect(); return Math.round(b.top - m.bottom); });
      t.check(`the ${name} dialog’s buttons come after its words`, under >= 0, `${under} px`);
      if (name === 'reality check') {
        const line = (await page.locator('.modal p').first().textContent()) || '';
        t.check('the session line has its space', /^This session: [+−]?₿[\d.,]+ over \d+ rounds?\.$/.test(line.replace(/\u00a0/g, ' ')), line);
      }
      if (process.env.SHOTS) await page.locator('.modal').screenshot({ path: `${process.env.SHOTS}/light-${name.replace(/ /g, '-')}.png` });
      await page.context().close();
    }
  },

  async realityround(t) {
    // A reality check that comes up mid-round holds the round; keys meant for the game choose nothing; the round then ends
    // and is recorded once.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/strike');
    await start(page);
    const swing = async (n) => { for (let i = 0; i < n; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); } };
    await swing(2);
    await page.evaluate(async () => { const s = await import('/js/store.js'); for (let i = 0; i < 1201; i++) s.tickSecond(); });
    await page.waitForSelector('.modal', { timeout: 5000 });
    const at = (await page.locator('.mg-time').textContent()) || '';
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await page.waitForTimeout(200); }
    t.check('the dialog stays and the round waits', (await page.locator('.modal').count()) === 1 && (await page.locator('.mg-time').textContent()) === at, `${at} then ${await page.locator('.mg-time').textContent()}`);
    await page.locator('.modal button', { hasText: 'Keep playing' }).click();
    await swing(3);
    await finished(page, 15000);
    const plays = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).arcade.counts.strike);
    t.check('the round finishes and counts once', plays === 1, String(plays));
  },

  async resetround(t) {
    // Progress reset in another tab while a round runs here: the round counts, and the old totals stay gone.
    const page = await t.page({ seed: { xp: 700, arcade: { best: { strike: 140, memory: 100 }, plays: 9, counts: { strike: 9 } } } });
    await open(page, t.base, '#/strike');
    await start(page);
    const swing = async (n) => { for (let i = 0; i < n; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); } };
    await swing(2);
    const other = await page.context().newPage();
    await open(other, t.base, '#/progress');
    await other.locator('button', { hasText: 'Reset progress' }).first().click();
    await other.locator('.modal button', { hasText: 'Reset progress' }).click();
    await other.waitForTimeout(400);
    await page.bringToFront();
    await swing(3);
    await finished(page, 15000);
    await page.waitForTimeout(1200);
    const got = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1')); return { xp: s.xp, plays: s.arcade.counts.strike, memory: s.arcade.best.memory || 0, strike: s.arcade.best.strike || 0 }; });
    t.check('one play since the reset, and none of the old bests or XP', got.plays === 1 && got.memory === 0 && got.strike < 140 && got.xp < 200, JSON.stringify(got));
  },

  async buttonnames(t) {
    // Read on its own, as in a screen reader's list of buttons, no two buttons on Your numbers that do different things
    // share a name.
    const page = await t.page({ seed: { xp: 900, history: [{ t: Date.UTC(2026, 2, 2), k: 'bet', g: 'dice', a: 100, b: 9900 }] } });
    await open(page, t.base, '#/progress');
    await page.waitForTimeout(400);
    const names = await page.evaluate(() => [...document.querySelectorAll('.view button, .view a[href]')].filter((e) => e.getClientRects().length).map((e) => {
      const described = (e.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
      return { name: (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' '), to: e.getAttribute('href') || e.dataset.k || e.className, described };
    }));
    const clash = names.filter((a, i) => !a.name || names.some((b, j) => j !== i && b.name === a.name && b.described === a.described && !(a.to === b.to && a.to.startsWith('#'))));
    t.check('each button and link says which one it is', clash.length === 0, JSON.stringify(clash.slice(0, 6)));
  },

  async firstvisit(t) {
    // A new visitor is offered nothing that does nothing, and is not told a goal is nearly met when it is barely begun.
    const page = await t.page({ seed: {}, width: 390 });
    await open(page, t.base, '#/arcade');
    const shown = (sel) => page.locator(sel).isVisible();
    t.check('no "Clear recent scores" with no scores, no "Default order" before a sort', !(await shown('.arcade-clear')) && !(await shown('.arcade-default')));
    await page.locator('.arcade-fold').click(); // the table, with its sorting, is folded on a phone
    await page.locator('.arcade-sort[data-key="best"]').click();
    t.check('a sort brings "Default order"', await shown('.arcade-default'));
    await page.locator('.arcade-default').click();
    t.check('which goes again once used, leaving focus on the first heading', !(await shown('.arcade-default')) && (await page.evaluate(() => document.activeElement?.dataset.key)) === 'name');
    await page.evaluate(() => { location.hash = '#/progress'; });
    await page.waitForSelector('.pg-almost');
    const text = (await page.locator('.pg-page').textContent()) || '';
    t.check('the goals list says closest, not almost', /Closest to unlocking/.test(text) && !/Almost there/.test(text));
  },

  async replayleak(t) {
    // Forty rounds of "Play again" in one visit: no elements or listeners pile up.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/lockpick');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const measure = async () => {
      await page.waitForTimeout(3200); // pop-ups and coins have gone
      for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); }
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      return { nodes: m.Nodes, listeners: m.JSEventListeners };
    };
    // a round is ten guesses at most, pressed from inside the page so forty of them take seconds
    const rounds = (n) => page.evaluate(async (n) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let r = 0; r < n; r++) {
        const card = document.querySelector('.mg-overlay');
        card.querySelector('.btn-primary').click();
        for (let i = 0; i < 12 && card.hidden; i++) { document.querySelector('.lp-try').click(); await wait(20); }
        for (let i = 0; i < 100 && card.hidden; i++) await wait(20);
        await wait(720); // the card takes no press for a moment after a round
      }
      return JSON.parse(localStorage.getItem('freeplay.v1')).arcade.counts.lockpick;
    }, n);
    await rounds(5);
    const a = await measure();
    const played = await rounds(40);
    const b = await measure();
    t.check('forty more rounds were played', played === 45, String(played));
    t.check('and they keep nothing behind', b.nodes - a.nodes < 600 && b.listeners - a.listeners < 10, JSON.stringify({ before: a, after: b }));
  },

  async twotabclaim(t) {
    // Today's chest and XP bonus, taken in one tab, cannot be taken again from a second tab that was already open.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/progress');
    const other = await page.context().newPage();
    await open(other, t.base, '#/progress');
    await page.locator('.pg-chest-open').click();
    await page.locator('button', { hasText: 'Claim 25 XP' }).click();
    const xp = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).xp);
    await other.bringToFront();
    await other.waitForTimeout(300);
    for (const b of [other.locator('.pg-chest-open'), other.locator('button', { hasText: /Claim 25 XP|Claimed/ }).first()]) await b.click({ force: true, timeout: 2000 }).catch(() => {});
    await other.waitForTimeout(400);
    const after = await other.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')));
    t.check('the second tab adds nothing', after.xp === xp && after.stats.chests === 1 && after.stats.bonuses === 1, JSON.stringify({ xp: after.xp, want: xp, chests: after.stats.chests, bonuses: after.stats.bonuses }));
    t.check('and offers neither again', await other.locator('.pg-chest-open').isDisabled());
  },

  async livefilter(t) {
    // An achievement unlocked in another tab while "Locked only" is chosen leaves that list at once.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/progress');
    await page.getByLabel('Locked only', { exact: true }).check();
    const listed = () => page.locator('.pg-achs .pg-ach', { has: page.locator('strong', { hasText: /^First round$/ }) }).isVisible();
    const before = await listed();
    const other = await page.context().newPage();
    await open(other, t.base, '#/dice');
    await other.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click();
    await other.waitForFunction(() => JSON.parse(localStorage.getItem('freeplay.v1') || '{}').achievements?.['first-round'], null, { timeout: 8000 });
    await page.bringToFront();
    await page.waitForTimeout(600);
    t.check('it leaves the locked list without a reload, and the filter stays chosen', before && !(await listed()) && (await page.getByLabel('Locked only', { exact: true }).isChecked()), JSON.stringify({ before, after: await listed() }));
  },

  async staleimport(t) {
    // A file saved yesterday does not use up today's claims; one saved after today's claims keeps them used.
    const stamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = stamp(new Date());
    const yesterday = stamp(new Date(Date.now() - 864e5));
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/progress');
    const got = await page.evaluate(async ([today, yesterday]) => {
      const s = await import('/js/store.js');
      const file = (day) => ({ ...s.exportProgress(), chestDay: day, dailyBonusDay: day, challengeDay: day, pickDay: day });
      const read = () => [s.canOpenChest(), s.canClaimDailyBonus()];
      s.importProgress(file(yesterday));
      const old = read();
      s.importProgress(file(today));
      return { old, fresh: read() };
    }, [today, yesterday]);
    t.check('yesterday’s file leaves today’s claims open', got.old[0] && got.old[1], JSON.stringify(got));
    t.check('today’s file, taken after claiming elsewhere, leaves them used', !got.fresh[0] && !got.fresh[1], JSON.stringify(got));
  },

  async resetexport(t) {
    // The Reset dialog can save a file first and asks again; that file brings the progress back after a reset, and a file
    // with nothing new says so.
    const page = await t.page({ seed: { xp: 700, arcade: { best: { strike: 140 }, plays: 3, counts: { strike: 3 } }, achievements: { 'first-round': 1000 } } });
    await open(page, t.base, '#/progress');
    const xp = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).xp);
    const had = await xp(); // the seeded XP and what its own achievements add as the page opens
    await page.locator('button', { hasText: 'Reset progress' }).first().click();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.modal button', { hasText: 'Export first' }).click()]);
    const file = await download.path();
    await page.waitForSelector('.modal');
    t.check('the dialog asks again after the file is saved, and nothing is reset yet', (await page.locator('.modal').count()) === 1 && had >= 700 && (await xp()) === had);
    await page.locator('.modal button', { hasText: 'Reset progress' }).click();
    t.check('then Reset resets', (await xp()) === 0, String(await xp()));
    const bring = async () => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('button', { hasText: 'Import progress' }).click()]);
      await chooser.setFiles(file);
      await page.waitForTimeout(500);
      return (await page.locator('.toast').last().textContent().catch(() => '')) || '';
    };
    const first = await bring();
    t.check('the file brings the XP and best back', (await xp()) === had && /Progress restored/.test(first) && (await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).arcade.best.strike)) === 140, first);
    const again = await bring();
    t.check('the same file again says there was nothing new', /Nothing new in that file/.test(again), again);
  },

  async arcadefold(t) {
    // On a phone the table waits under a button and the page is much shorter; on a desktop it is simply there.
    const page = await t.page({ seed: { arcade: { best: { whack: 40 }, plays: 1, counts: { whack: 1 } } }, width: 390 });
    await open(page, t.base, '#/arcade');
    const tall = () => page.evaluate(() => document.documentElement.scrollHeight);
    const rows = () => page.locator('.pg-arcade tbody tr').first().isVisible();
    const fold = page.locator('.arcade-fold');
    const short = await tall();
    t.check('the table is folded and the page is short', !(await rows()) && (await fold.getAttribute('aria-expanded')) === 'false' && short < 3000, `${short} px`);
    await fold.click();
    t.check('the button opens it', (await rows()) && (await fold.getAttribute('aria-expanded')) === 'true' && /^Hide/.test(await fold.textContent()), `${short} then ${await tall()} px`);
    await page.evaluate(() => { location.hash = '#/progress'; });
    await page.waitForSelector('.pg-weekly');
    await page.evaluate(() => { location.hash = '#/arcade'; });
    await page.waitForSelector('.arcade-fold');
    t.check('and it is still open on coming back', await rows());
    await page.setViewportSize({ width: 1280, height: 800 });
    await fold.evaluate((b) => b.click()); // closed again, out of sight at this width
    t.check('on a desktop there is no button and the table is there', !(await fold.isVisible()) && (await rows()));
  },

  async backtoarcade(t) {
    // Opened from Arcade, a mini-game leads back to Arcade, by its top link and by its result card; else to the lobby.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/arcade');
    await page.locator('a[href="#/strike"]').first().click();
    await page.waitForSelector('.mg-stage'); // not .mg-back: Arcade's own back link has that class
    t.check('the top link names Arcade', (await page.locator('.mg-back').textContent()) === '← Arcade' && (await page.locator('.mg-back').getAttribute('href')) === '#/arcade');
    await start(page);
    for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
    await finished(page, 15000);
    await page.waitForTimeout(800);
    await page.locator('.mg-actions button', { hasText: 'Arcade' }).click();
    t.check('and so does the result card', (await page.waitForSelector('.arcade-page').then(() => true)) && (await page.evaluate(() => location.hash)) === '#/arcade');
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('a.tile[href="#/strike"]');
    await page.evaluate(() => { location.hash = '#/strike'; });
    await page.waitForSelector('.mg-stage'); // not .mg-back: Arcade's own back link has that class
    t.check('from the lobby it says Lobby', (await page.locator('.mg-back').textContent()) === '← Lobby');
  },

  async emptyfilter(t) {
    // A filter that leaves nothing says so, for achievements both ways and for the chip history.
    const page = await t.page({ seed: { history: [{ t: Date.now(), k: 'bet', g: 'dice', a: 100, b: 9900 }] } });
    await open(page, t.base, '#/progress');
    const said = async () => ((await page.locator('.pg-ach-none').textContent()) || '').trim();
    t.check('no line without a filter', (await said()) === '' && !(await page.locator('.pg-ach-none').isVisible()));
    await page.getByLabel('Unlocked only', { exact: true }).check();
    t.check('"Unlocked only" with nothing unlocked says so', /Nothing unlocked yet/.test(await said()), await said());
    await page.getByLabel('Locked only', { exact: true }).check();
    t.check('and the line goes once something is listed', (await said()) === '', await said());
    await page.locator('[data-k="filter-win"]').click();
    t.check('a history filter with nothing says so', /No moves of this kind yet/.test((await page.locator('.pg-page').textContent()) || ''));
  },

  async achplay(t) {
    // In the full list, a locked achievement that a mini-game earns links to it; an unlocked one does not.
    const page = await t.page({ seed: { achievements: { 'whack-30': 1000 } }, width: 390 });
    await open(page, t.base, '#/progress');
    await page.locator('button', { hasText: /^Show all \d+ achievements/ }).click();
    const card = (name) => page.locator('.pg-achs .pg-ach', { has: page.locator('strong', { hasText: name }) });
    const links = await page.evaluate(() => [...document.querySelectorAll('.pg-ach-play')].map((a) => ({ to: a.getAttribute('href'), text: a.textContent, tall: Math.round(a.getBoundingClientRect().height), locked: !a.closest('.pg-ach').classList.contains('on') })));
    t.check('locked mini-game achievements link to their games, each a finger tall', links.length === 11 && links.every((l) => l.locked && l.tall >= 40 && /^#\/[a-z]+$/.test(l.to) && /^Play /.test(l.text)), `${links.length}: ${JSON.stringify(links.slice(0, 2))}`);
    const name = await page.evaluate(() => document.querySelector('.pg-ach-play').closest('.pg-ach').querySelector('strong').textContent);
    const to = links[0].to;
    await card(name).locator('.pg-ach-play').click();
    await page.waitForSelector('.mg-overlay');
    t.check('and the link opens the game', (await page.evaluate(() => location.hash)) === to, to);
  },

  async totop(t) {
    // From the foot of Your numbers on a phone, one press is back at the section buttons with focus on the first.
    const page = await t.page({ seed: {}, width: 390 });
    await open(page, t.base, '#/progress');
    await page.locator('.pg-totop button').scrollIntoViewIfNeeded();
    const down = await page.evaluate(() => scrollY);
    await page.locator('.pg-totop button').click();
    await page.waitForTimeout(200);
    const got = await page.evaluate(() => ({ y: scrollY, on: document.activeElement?.closest('.pg-jump') ? document.activeElement.textContent : null, seen: document.querySelector('.pg-jump').getBoundingClientRect().bottom <= innerHeight, hash: location.hash }));
    t.check('one press returns to the section buttons', down > 1000 && got.y === 0 && got.on === 'Today' && got.seen && got.hash === '#/progress', JSON.stringify({ down, ...got }));
  },

  async quietunlock(t) {
    // With achievement pop-ups quiet, the result card names what the round unlocked; with them on, it does not.
    for (const quiet of [true, false]) {
      // nine mini-games played: this round is the tenth, which unlocks "Arcade regular"
      const page = await t.page({ seed: { settings: { quietToasts: quiet }, arcade: { plays: 9, counts: { strike: 9 }, best: { strike: 1 } } }, width: 390 });
      await open(page, t.base, '#/strike');
      await start(page);
      for (let i = 0; i < 5; i++) { await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 8000 }); await page.locator('.hs-gauge').press('Enter'); }
      await finished(page, 15000);
      const got = await page.evaluate(() => ({ line: document.querySelector('.mg-unlocked')?.textContent || '', have: Object.keys(JSON.parse(localStorage.getItem('freeplay.v1')).achievements || {}), toasts: [...document.querySelectorAll('.toast')].filter((e) => /Achievement/.test(e.textContent)).length }));
      if (quiet) t.check('quiet: the card names what was unlocked, and no pop-up does', /^Unlocked: Arcade regular \(\+\d+ XP\)/.test(got.line) && got.toasts === 0, JSON.stringify(got));
      else t.check('not quiet: the card leaves it to the pop-up', got.have.length > 0 && got.line === '', JSON.stringify(got));
      await page.context().close();
    }
  },

  async numbersmidround(t) {
    // "Your numbers", opened from the header in the middle of a round, holds the round until it is closed.
    for (const [game, read] of [['whack', '.mg-time'], ['catch', '.mg-time'], ['stack', '.mg-score']]) {
      const page = await t.page({ seed: {} });
      await open(page, t.base, `#/${game}`);
      await start(page);
      await page.waitForTimeout(1500);
      await page.locator('header button', { hasText: /Your numbers/i }).first().click();
      await page.waitForSelector('.modal');
      const snap = () => page.evaluate((sel) => `${document.querySelector(sel).textContent}|${document.querySelector('.mg-time').textContent}|${[...document.querySelectorAll('.gc-item, .st-block, .wg-hole.up')].map((e) => e.getAttribute('style') || e.className).join(';').slice(0, 200)}|${document.querySelector('.mg-overlay').hidden}`, read);
      const a = await snap();
      await page.waitForTimeout(3000);
      const b = await snap();
      t.check(`${game}: the round waits while the dialog is open`, a === b && a.endsWith('|true'), `${a.slice(0, 90)} then ${b.slice(0, 90)}`);
      await page.locator('.modal button', { hasText: 'Close' }).click();
      if (game === 'stack') await page.locator('.mg-board').click();
      let c = await snap();
      for (let i = 0; i < 40 && c === b; i++) { // the "Get ready" beat, then movement: slower on a busy machine
        await page.waitForTimeout(250);
        c = await snap();
      }
      t.check(`${game}: and carries on once it is closed`, c !== b, `${b.slice(0, 90)} then ${c.slice(0, 90)}`);
      await page.context().close();
    }
  },

  async weeklylinks(t) {
    // The weekly "five different mini-games" line leads to each game not yet tried.
    const now = await t.page({ seed: {} });
    await open(now, t.base, '#/progress');
    // a week that has the challenge, so this does not depend on the day it is run
    const day = await now.evaluate(async () => {
      const W = await import('/js/features/weekly.js');
      for (let i = 0; i < 20; i++) {
        const d = new Date(2026, 2, 4 + 7 * i, 12);
        if (W.challengesFor(W.weekStart(d)).some((c) => c.id === 'arcade5')) return { time: d.getTime(), start: W.weekStart(d) };
      }
      return null;
    });
    await now.context().close();
    const page = await t.page({ seed: { week: { start: day.start, rounds: 0, payouts: 0, wagered: 0, games: ['whack', 'stack'], claimed: [] } }, width: 390 });
    await page.clock.install({ time: day.time });
    await open(page, t.base, '#/progress');
    const list = page.locator('.pg-week-left a');
    const got = await list.evaluateAll((as) => as.map((a) => ({ to: a.getAttribute('href'), tall: Math.round(a.getBoundingClientRect().height) })));
    t.check('seven games still to try, each a link big enough to press', got.length === 7 && got.every((g) => g.tall >= 24 && !/whack|stack/.test(g.to)), JSON.stringify(got.slice(0, 3)));
    await list.first().click({ timeout: 5000 });
    await page.waitForFunction((to) => location.hash === to, got[0]?.to, { timeout: 5000 });
    t.check('and a link opens its game', true);
  },

  async gamelinks(t) {
    // Chip history and the closest goals lead to the games they name.
    const page = await t.page({ seed: { history: [{ t: Date.now() - 1000, k: 'claim', a: 10000, b: 10000 }, { t: Date.now(), k: 'bet', g: 'dice', a: 100, b: 9900 }], arcade: { best: { whack: 25 }, plays: 1, counts: { whack: 1 } } }, width: 390 });
    await open(page, t.base, '#/progress');
    const where = await page.locator('.pg-history tbody tr td:nth-child(3)').evaluateAll((tds) => tds.map((td) => ({ text: td.textContent, to: td.querySelector('a')?.getAttribute('href') || null, tall: Math.round(td.querySelector('a')?.getBoundingClientRect().height || 0) })));
    t.check('a bet names its game as a link; a top-up stays words', where.length === 2 && where[0].to === '#/dice' && where[0].tall >= 24 && where[1].to === null && where[1].text === 'Lobby', JSON.stringify(where));
    const near = page.locator('.pg-near', { has: page.locator('strong', { hasText: 'Quick hands' }) });
    t.check('a close goal that one game earns has its Play link', (await near.locator('a').getAttribute('href')) === '#/whack');
    await page.locator('.pg-history tbody a').first().click();
    await page.waitForFunction(() => location.hash === '#/dice', null, { timeout: 5000 });
    t.check('and the history link opens the table', true);
  },

  async arcadefocus(t) {
    // Back on Arcade from a game, the focus is on that game's card, and the card is in sight.
    const page = await t.page({ seed: {}, width: 390 });
    await open(page, t.base, '#/arcade');
    await page.locator('a.arcade-card[href="#/dig"]').click(); // the last card, far down a phone
    await page.waitForSelector('.mg-stage'); // not .mg-back: Arcade's own back link has that class
    await page.locator('.mg-back').click();
    await page.waitForSelector('.arcade-page');
    await page.waitForTimeout(300);
    const got = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); return { id: e.dataset.id || e.tagName, seen: r.top >= 0 && r.bottom <= innerHeight }; });
    t.check('focus is on the card of the game just left, on screen', got.id === 'dig' && got.seen, JSON.stringify(got));
    // clear of the edges, so its focus ring is whole (also with no entrance animation to leave a margin)
    const still = await t.page({ seed: {}, width: 390 });
    await still.emulateMedia({ reducedMotion: 'reduce' });
    await open(still, t.base, '#/arcade');
    await still.locator('a.arcade-card[href="#/dig"]').click();
    await still.waitForSelector('.mg-stage'); // not .mg-back: Arcade's own back link has that class
    await still.locator('.mg-back').click();
    await still.waitForSelector('.arcade-page');
    await still.waitForTimeout(300);
    const edge = await still.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { top: Math.round(r.top), under: Math.round(innerHeight - r.bottom) }; });
    t.check('and clear of the bottom edge, with room for the ring', edge.under >= 8 && edge.top >= 0, JSON.stringify(edge));
  },

  async slowskins(t) {
    // Each picture a game's skin draws its board with holds Start on its own, so none is left for the round to wait for.
    const skin = { whack: 'whack', catch: 'catch', stack: 'stack', memory: 'gempairs', echo: 'gemecho', lockpick: 'lockpick', strike: 'strike', reaction: 'reaction', dig: 'gemdig' };
    for (const [game, sheet] of Object.entries(skin)) {
      const css = await (await fetch(`${t.base.replace(/\/$/, '')}/css/${sheet}skin.css`)).text();
      const files = [...new Set([...css.matchAll(/url\(['"]?\.\.\/([^'")]+)/g)].map((m) => m[1]))];
      const open_ = [];
      for (const file of files) {
        const page = await t.page({ seed: {} });
        let release;
        const gate = new Promise((r) => { release = r; });
        await page.route((u) => u.pathname.endsWith(`/${file}`), async (route) => { await gate; route.continue().catch(() => {}); });
        await page.goto(`${t.base.replace(/\/$/, '')}/#/${game}`, { waitUntil: 'domcontentloaded' });
        const button = page.locator('.mg-overlay .btn-primary');
        await button.waitFor();
        await page.waitForTimeout(400);
        if (!(await button.isDisabled())) open_.push(file);
        release();
        await page.context().close();
      }
      t.check(`${game}: Start waits for each of its ${files.length} board pictures`, files.length > 0 && open_.length === 0, open_.join(' '));
    }
  },

  async slowpics(t) {
    // With the pictures slow to arrive, Start waits for them; a picture that fails does not hold it.
    for (const game of ['whack', 'memory', 'echo', 'catch', 'stack']) {
      const page = await t.page({ seed: {}, width: 390 });
      let release;
      const gate = new Promise((r) => { release = r; });
      await page.route(/\.(webp|png|jpg|svg)(\?.*)?$/, async (route) => { await gate; route.continue().catch(() => {}); });
      await page.goto(`${t.base.replace(/\/$/, '')}/#/${game}`, { waitUntil: 'domcontentloaded' });
      const button = page.locator('.mg-overlay .btn-primary');
      await button.waitFor();
      await page.waitForTimeout(700);
      const held = { off: await button.isDisabled(), says: await button.textContent() };
      t.check(`${game}: Start waits while the pictures load`, held.off && /pictures/.test(held.says), JSON.stringify(held));
      release();
      await page.waitForFunction(() => { const b = document.querySelector('.mg-overlay .btn-primary'); return b && !b.disabled && b.textContent === 'Start'; }, null, { timeout: 8000 });
      const bare = await page.evaluate(async () => {
        const urls = [];
        for (const e of document.querySelectorAll('.mg-board, .mg-board *')) {
          if (e.tagName === 'IMG' && e.getAttribute('src')) urls.push(e.src);
          for (const p of [null, '::before', '::after']) for (const m of getComputedStyle(e, p).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) urls.push(m[1]);
        }
        // downloaded is what matters (with requests intercepted the browser's cache is off, so a second Image may still be loading)
        const got = performance.getEntriesByType('resource').filter((e) => e.responseEnd > 0).map((e) => e.name);
        return [...new Set(urls)].filter((u) => !u.startsWith('data:') && !got.includes(u));
      });
      t.check(`${game}: and opens with the board’s pictures in`, bare.length === 0, bare.slice(0, 3).join(' '));
      await page.context().close();
    }
    const page = await t.page({ seed: {} });
    await page.route(/gem-diamond\.webp/, (route) => route.abort());
    await page.goto(`${t.base.replace(/\/$/, '')}/#/whack`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => { const b = document.querySelector('.mg-overlay .btn-primary'); return b && !b.disabled && b.textContent === 'Start'; }, null, { timeout: 8000 });
    t.check('a picture that cannot be had does not hold Start', true);
  },

  async wide(t) {
    // At 1920 wide, no paragraph on Arcade or Your numbers runs to a line too long to read.
    const page = await t.page({ seed: {} });
    await page.setViewportSize({ width: 1920, height: 1000 });
    for (const [route, sel] of [['arcade', '.arcade-page'], ['progress', '.pg-page']]) {
      await open(page, t.base, '#/' + route);
      await page.waitForSelector(sel);
      const got = await page.evaluate((s) => {
        let longest = 0; let what = '';
        for (const e of document.querySelectorAll(`${s} p`)) {
          const range = document.createRange(); range.selectNodeContents(e);
          const width = Math.max(0, ...[...range.getClientRects()].map((r) => r.width));
          const chars = width / (parseFloat(getComputedStyle(e).fontSize) * 0.5); // half an em is about one letter
          if (chars > longest) { longest = chars; what = e.textContent.slice(0, 40); }
        }
        return { longest: Math.round(longest), what, over: document.documentElement.scrollWidth - innerWidth };
      }, sel);
      t.check(`${route}: no line of over 90 characters, no sideways scroll`, got.longest > 20 && got.longest <= 90 && got.over <= 0, JSON.stringify(got));
    }
  },

  async turned(t) {
    // A phone turned on its side mid-round: every piece stays inside the board, and nothing scrolls sideways.
    await Promise.all(['whack', 'catch', 'stack', 'strike', 'memory', 'echo', 'dig', 'lockpick', 'reaction'].map(async (game) => {
      const page = await t.page({ seed: {}, width: 390, touch: true });
      await open(page, t.base, '#/' + game);
      await page.locator('.mg-overlay .btn-primary').click();
      await page.waitForTimeout(1500);
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(900);
      const got = await page.evaluate(() => {
        const board = document.querySelector('.mg-board');
        const frame = board.getBoundingClientRect();
        const out = [...board.querySelectorAll('*')].filter((e) => {
          const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
          return r.width > 4 && cs.visibility !== 'hidden' && +cs.opacity > 0.1 && (r.right > frame.right + 3 || r.left < frame.left - 3 || r.bottom > frame.bottom + 3);
        });
        return { board: Math.round(frame.height), over: document.documentElement.scrollWidth - innerWidth, out: out.slice(0, 4).map((e) => e.getAttribute('class') || e.tagName) };
      });
      t.check(`${game}: turned mid-round, everything stays on the board`, got.board > 80 && got.over <= 0 && got.out.length === 0, JSON.stringify(got));
    }));
  },

  async filesame(t) {
    // A file exported here and loaded into a fresh browser shows the same Your numbers and Arcade.
    const best = { whack: 130, stack: 12, dig: 30 };
    const read = async (page) => {
      const seen = {};
      for (const route of ['progress', 'arcade']) {
        await open(page, t.base, '#/' + route);
        const more = page.getByRole('button', { name: /Show all/ });
        if (await more.count()) await more.first().click();
        seen[route] = await page.evaluate(() => document.querySelector('.view').innerText.split('\n').map((l) => l.trim()).filter(Boolean));
      }
      return seen;
    };
    const page = await t.page({ seed: { balance: 250000, xp: 700, roundsToday: 7, lastGame: 'dig', history: [{ t: Date.now() - 60000, k: 'bet', g: 'dice', a: 500, b: 250000 }], games: { dice: { rounds: 7, wagered: 3500, won: 1200, biggest: 700 } }, arcade: { best, plays: 3, counts: { whack: 1, stack: 1, dig: 1 } }, stats: { rounds: 7, wagered: 3500, won: 1200, days: 2 } } });
    const before = await read(page);
    await open(page, t.base, '#/progress');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Export progress' }).click()]);
    const file = fs.readFileSync(await dl.path());
    const fresh = await t.page({ seed: { balance: 250000 } });
    await open(fresh, t.base, '#/progress');
    await fresh.locator('input[type=file]').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: file });
    await fresh.waitForTimeout(800);
    const after = await read(fresh);
    for (const route of ['progress', 'arcade']) {
      const lost = before[route].filter((l) => !after[route].includes(l));
      const gained = after[route].filter((l) => !before[route].includes(l));
      t.check(`${route}: the restored screen reads the same`, before[route].length > 20 && !lost.length && !gained.length, JSON.stringify({ lost: lost.slice(0, 5), gained: gained.slice(0, 5) }));
    }
    const old = JSON.parse(file);
    old.day = '2020-01-01';
    const other = await t.page({ seed: {} });
    await open(other, t.base, '#/progress');
    await other.locator('input[type=file]').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) });
    await other.waitForTimeout(800);
    t.check('rounds from another day do not count today', (await state(other)).roundsToday === 0, String((await state(other)).roundsToday));
  },

  async dayfold(t) {
    // The daily totals show the newest seven days; a button shows the rest and puts them away again.
    const noon = (ago) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ago); return d.getTime(); };
    const history = Array.from({ length: 20 }, (_, i) => ({ t: noon(19 - i), k: 'bet', g: 'dice', a: 500, b: 10000 }));
    const page = await t.page({ seed: { history }, width: 390 });
    await open(page, t.base, '#/progress');
    const rows = () => page.locator('.pg-days tbody tr').count();
    const button = page.locator('button[data-k="all-days"]');
    const first = await page.locator('.pg-days tbody tr td').first().textContent();
    t.check('seven days show, newest first', (await rows()) === 7 && first === 'Today', `${await rows()} ${first}`);
    t.check('the button says how many there are', (await button.textContent()) === 'Show all 20 days', await button.textContent());
    await button.focus();
    await page.keyboard.press('Enter');
    t.check('all twenty show', (await rows()) === 20, String(await rows()));
    const kept = await page.evaluate(() => document.activeElement?.dataset.k);
    t.check('focus stays on the button', kept === 'all-days', String(kept));
    await page.keyboard.press('Enter');
    t.check('and they fold again', (await rows()) === 7 && (await button.getAttribute('aria-expanded')) === 'false', String(await rows()));
    const short = await t.page({ seed: { history: history.slice(-7) } });
    await open(short, t.base, '#/progress');
    t.check('with seven days or fewer there is no button', (await short.locator('button[data-k="all-days"]').count()) === 0 && (await short.locator('.pg-days tbody tr').count()) === 7);
  },

  async careergrid(t) {
    // Mini-game totals sit two to a row on a phone, with every line inside its card; narrow and wide screens too.
    const ids = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const many = Object.fromEntries(['slabs', 'memoryGames', 'pairs', 'reactionGames', 'taps', 'catchGames', 'crowns', 'echoRounds', 'lockpickGames', 'guesses', 'cracks', 'gems'].map((k) => [k, 999999]));
    const seed = { stats: many, arcade: { best: {}, plays: 9999, counts: Object.fromEntries(ids.map((id) => [id, 9999])) } };
    for (const [width, columns] of [[320, 1], [360, 2], [390, 2], [480, 2], [1280, 3]]) {
      const page = await t.page({ seed, width });
      await open(page, t.base, '#/progress');
      await page.locator('.pg-career').scrollIntoViewIfNeeded();
      const got = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('.pg-career li:not([hidden])')];
        const tops = cards.map((c) => Math.round(c.getBoundingClientRect().top));
        const spill = cards.filter((c) => {
          const box = c.getBoundingClientRect();
          return [...c.querySelectorAll('a, p:not([hidden]), img')].some((e) => {
            const range = document.createRange(); range.selectNodeContents(e);
            return [...(e.tagName === 'IMG' ? [e.getBoundingClientRect()] : range.getClientRects())].some((r) => r.width > 1 && (r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1));
          });
        }).map((c) => c.dataset.id);
        const under = cards.filter((c) => c.querySelector('a').getBoundingClientRect().top >= c.querySelector('img').getBoundingClientRect().bottom - 4).map((c) => c.dataset.id);
        return { under, cards: cards.length, columns: tops.filter((y) => y === tops[0]).length, spill, split: cards.filter((c) => c.querySelector('a').getClientRects().length > 1 || c.querySelector('a').getBoundingClientRect().height > 30).map((c) => c.dataset.id), tall: Math.round(document.querySelector('.pg-career').getBoundingClientRect().height), over: document.documentElement.scrollWidth - innerWidth };
      });
      t.check(`${width}: ${columns} to a row, nothing outside its card, no name broken`, got.cards === 9 && got.columns === columns && !got.spill.length && !got.split.length && !got.under.length && got.over <= 0, JSON.stringify(got));
      if (process.env.SHOTS) await page.locator('.pg-career').screenshot({ path: `${process.env.SHOTS}/career-${width}.png` });
    }
  },

  async todayshort(t) {
    // Each rule on the Today card is said once, and goes when its claim is done.
    const page = await t.page({ seed: { roundsToday: 12 }, width: 390 });
    await open(page, t.base, '#/progress');
    const rules = () => page.locator('.pg-rule:visible').allTextContents();
    const open_ = await rules();
    const counted = await page.evaluate(() => (document.querySelector('.view').innerText.match(/mini-games and free games do not|mini-games do not count/gi) || []).length);
    t.check('three rules while three claims are open, the table one said once', open_.length === 3 && counted === 1, JSON.stringify({ counted, open_ }));
    await page.locator('.pg-chest-open').click();
    await page.locator('button[data-k="bonus"]').click();
    await page.locator('button[data-k="challenge"]').click();
    await page.waitForTimeout(400);
    const done = await rules();
    t.check('and none once all three are claimed', done.length === 0, JSON.stringify(done));
    t.check('the chest keeps its tally', /1 chest opened/.test(await page.locator('.pg-chest-facts').innerText()));
  },

  async ownnext(t) {
    // A result card's "Next" is this game's own goal; only a game with none left names another.
    const end = async (game, achievements) => {
      const page = await t.page({ seed: { achievements } });
      await open(page, t.base, `#/${game}`);
      await page.evaluate(() => { Math.random = () => 0.999; });
      await start(page);
      for (let g = 0; g < 10; g++) {
        for (let i = 0; i < 3; i++) await page.locator('.lp-digit').nth(i).selectOption('0');
        await page.locator('.lp-try').click();
      }
      await finished(page, 5000);
      return (await page.locator('.mg-next').textContent()) || '';
    };
    const own = await end('lockpick', {});
    t.check('lockpick names a lockpick goal', /Lockpick/.test(own) && !/Whack/.test(own), own);
    const other = await end('lockpick', { 'lockpick-80': 1 });
    t.check('with none left it names the next in the arcade', /^Next: ./.test(other) && !/Lockpick/.test(other), other);
  },

  async ghostach(t) {
    // An id in the save that is no achievement is counted nowhere.
    const page = await t.page({ seed: { achievements: { 'first-round': Date.now(), ghost_one: Date.now(), ghost_two: Date.now() } } });
    await open(page, t.base, '#/progress');
    const text = await page.locator('.view').innerText();
    const real = Number(/Achievements[^\d]*(\d+) of/.exec(text)?.[1]);
    const week = Number(/(\d+) unlocked this week/.exec(text)?.[1]);
    t.check('the week counts no more than the total, and no ghosts', real >= 1 && week === real, JSON.stringify({ real, week }));
    await page.locator('button', { hasText: 'Export progress' }).click();
    await page.waitForSelector('.toast');
    const said = await page.locator('.toast', { hasText: 'saved to a file' }).textContent();
    t.check('nor does the export message', new RegExp(`\\b${real} achievement`).test(said), `${real}: ${said}`);
  },

  async filterkept(t) {
    // What was chosen on Your numbers is still chosen after going to a game and back.
    const now = Date.now();
    const history = Array.from({ length: 30 }, (_, i) => ({ t: now - (30 - i) * 86400000 / 2, k: i % 2 ? 'win' : 'bet', g: 'dice', a: 500, b: 10000 }));
    const page = await t.page({ seed: { history, games: { dice: { rounds: 30, wagered: 7500, won: 7500, biggest: 500 } } } });
    await open(page, t.base, '#/progress');
    await page.locator('[data-k="filter-win"]').click();
    await page.locator('[data-k="games-net"]').click();
    await page.getByLabel('Locked only', { exact: true }).check();
    await page.locator('[data-k="all-days"]').click();
    const read = () => page.evaluate(() => ({
      filter: document.querySelector('.pg-filter.on')?.dataset.k,
      sort: document.querySelector('[data-k="games-net"]')?.closest('th').getAttribute('aria-sort'),
      locked: document.querySelector('input[data-k="locked"]')?.checked,
      days: document.querySelectorAll('.pg-days tbody tr').length,
    }));
    const before = await read();
    await page.locator('.pg-history tbody a').first().click();
    await page.waitForSelector('.pg-page', { state: 'detached' });
    await page.evaluate(() => { location.hash = '#/progress'; });
    await page.waitForSelector('.pg-page');
    await page.waitForTimeout(300);
    const after = await read();
    t.check('the choices were made', before.filter === 'filter-win' && before.sort === 'descending' && before.locked && before.days > 7, JSON.stringify(before));
    t.check('and are still made on the way back', JSON.stringify(after) === JSON.stringify(before), JSON.stringify(after));
    await page.reload();
    await page.waitForSelector('.pg-page');
    const fresh = await read();
    t.check('a reload starts afresh', fresh.filter === 'filter-all' && !fresh.locked && fresh.days === 7, JSON.stringify(fresh));
  },

  async slowsheet(t) {
    // A game's skin stylesheet that is slow to arrive holds Start too: the board must not change its look mid-round.
    for (const [game, sheet, part] of [['strike', 'strikeskin', '.hs-gauge'], ['reaction', 'reactionskin', '.qd-pad'], ['dig', 'gemdigskin', '.gd-cell'], ['whack', 'whackskin', '.wg-hole'], ['memory', 'gempairsskin', '.gp-card'], ['echo', 'gemechoskin', '.ge-pad'], ['lockpick', 'lockpickskin', '.lp-digit'], ['catch', 'catchskin', '.gc-basket'], ['stack', 'stackskin', '.st-block']]) {
      const page = await t.page({ seed: {}, width: 390 });
      let release;
      const gate = new Promise((r) => { release = r; });
      await page.route((u) => u.pathname.endsWith(`/css/${sheet}.css`), async (route) => { await gate; route.continue().catch(() => {}); });
      await page.goto(`${t.base.replace(/\/$/, '')}/#/${game}`, { waitUntil: 'domcontentloaded' });
      const button = page.locator('.mg-overlay .btn-primary');
      await button.waitFor();
      await page.waitForTimeout(700);
      t.check(`${game}: Start waits for the skin`, await button.isDisabled(), await button.textContent());
      const boxes = () => page.evaluate(() => ['.mg-stage', '.mg-overlay .btn-primary', '.mg-head'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; }).flat());
      const bare = await boxes();
      release();
      await page.waitForFunction(() => { const b = document.querySelector('.mg-overlay .btn-primary'); return b && !b.disabled && b.textContent === 'Start'; }, null, { timeout: 8000 });
      await page.waitForTimeout(300);
      const dressed = await boxes();
      // the button holds its place under the finger: nothing above it may grow or shrink as the skin lands
      t.check(`${game}: and nothing under the start card moves`, dressed.every((v, i) => Math.abs(v - bare[i]) <= 2), JSON.stringify({ bare, dressed }));
      const skinned = await page.evaluate(([name, sel]) => {
        if (![...document.styleSheets].some((x) => x.href?.endsWith(`/css/${name}.css`))) return 'sheet not there';
        const part = document.querySelector(sel);
        if (!part) return 'url( none on the board before the round'; // the tower is built as the round starts
        return [null, '::before', '::after'].map((p) => { const cs = getComputedStyle(part, p); return cs.backgroundImage + ' ' + cs.borderImageSource; }).join(' ');
      }, [sheet, part]);
      t.check(`${game}: and opens with it on`, /url\(/.test(String(skinned)), String(skinned).slice(0, 120));
      await page.context().close();
    }
  },

  async navleak(t) {
    // Every mini-game left mid-round, three times over: no elements, listeners or timers stay behind.
    const page = await t.page({ seed: {} });
    await page.addInitScript(() => {
      const live = new Set();
      window.__live = live;
      const set = window.setInterval.bind(window);
      const clear = window.clearInterval.bind(window);
      window.setInterval = (...a) => { const id = set(...a); live.add(id); return id; };
      window.clearInterval = (id) => { live.delete(id); clear(id); };
    });
    await open(page, t.base, '#/arcade');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');
    const laps = [];
    for (let lap = 0; lap < 3; lap++) {
      for (const game of ['whack', 'catch', 'stack', 'strike', 'memory', 'echo', 'dig', 'lockpick', 'reaction']) {
        await page.evaluate((h) => { location.hash = h; }, '#/' + game);
        await start(page);
        await page.waitForTimeout(300);
      }
      await page.evaluate(() => { location.hash = '#/arcade'; });
      await page.waitForTimeout(2500); // pop-ups go
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('HeapProfiler.collectGarbage');
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      laps.push({ nodes: m.Nodes, listeners: m.JSEventListeners, timers: await page.evaluate(() => window.__live.size) });
    }
    const [first, , last] = laps;
    t.check('nothing piles up from the first lap to the third', last.nodes - first.nodes <= 20 && last.listeners - first.listeners <= 4 && last.timers <= first.timers, JSON.stringify(laps));
  },

  async lateart(t) {
    // Pictures that arrive late move no button on the lobby, Your numbers or Arcade: a finger must not land elsewhere.
    for (const route of ['', 'progress', 'arcade']) {
      const page = await t.page({ seed: { balance: 5000, history: [{ t: Date.now(), k: 'bet', g: 'dice', a: 500, b: 5000 }] }, width: 390 });
      let release;
      const gate = new Promise((r) => { release = r; });
      await page.route((u) => /\/assets\/(chest|bullion|tables)\//.test(u.pathname), async (to) => { await gate; to.continue().catch(() => {}); });
      await page.goto(`${t.base.replace(/\/$/, '')}/#/${route}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      const read = () => page.evaluate(() => [...document.querySelectorAll('.view button, .view a.btn, .view .arcade-card')].filter((e) => e.getClientRects().length).slice(0, 16).map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
      const before = await read();
      release();
      await page.waitForTimeout(1500);
      const after = await read();
      const moved = before.map((v, i) => (after[i] ?? NaN) - v).filter((d) => !(Math.abs(d) <= 2));
      t.check(`${route || 'lobby'}: nothing moves when the pictures arrive`, before.length > 3 && moved.length === 0, JSON.stringify({ buttons: before.length, moved }));
      await page.context().close();
    }
  },

  async skinsmap(t) {
    // Every skin stylesheet a mini-game loads is one its Start waits for (frame.js SKINS against js/card-skin.js): held
    // back one at a time, each must hold Start.
    for (const game of ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig']) {
      const base = t.base.replace(/\/$/, '');
      const look = await t.page({ seed: {} });
      await open(look, t.base, '#/' + game);
      await look.waitForTimeout(600);
      // those the page adds as it goes: the ones index.html links are there before any screen
      const linked = await (await fetch(`${base}/index.html`)).text();
      const added = (await look.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href')))).filter((h) => /skin\.css$/.test(h) && !linked.includes(`href="${h}"`)
        && h !== 'css/starskin.css'); // the stars of the result card, pictures inside it: nothing on the board
      await look.context().close();
      const loose = [];
      for (const sheet of added) {
        const page = await t.page({ seed: {} });
        let release;
        const gate = new Promise((r) => { release = r; });
        await page.route((u) => u.pathname.endsWith(`/${sheet}`), async (to) => { await gate; to.continue().catch(() => {}); });
        await page.goto(`${base}/#/${game}`, { waitUntil: 'domcontentloaded' });
        const button = page.locator('.mg-overlay .btn-primary');
        await button.waitFor();
        await page.waitForTimeout(400);
        if (!(await button.isDisabled())) loose.push(sheet);
        release();
        await page.context().close();
      }
      t.check(`${game}: Start waits for every skin it loads`, added.length >= 1 && loose.length === 0, JSON.stringify({ added, loose }));
    }
  },

  async breakkeeps(t) {
    // Your numbers stays open on a break: a shorter choice there leaves the longer break running, and the toast says so.
    const choose = async (page) => {
      await page.locator('.numbers-btn').click();
      await page.locator('.modal button[aria-label="Take a break for 30 minutes"]').click();
      return (await page.locator('.toast').last().textContent()) || '';
    };
    const until = Date.now() + 5 * 3600000;
    const page = await t.page({ seed: { breakUntil: until } });
    await open(page, t.base, '#/');
    await page.locator('.modal.lock button', { hasText: 'Back to lobby' }).click();
    const kept = await choose(page);
    const after = (await state(page)).breakUntil;
    t.check('a shorter choice keeps the longer break and says so', kept === 'Your longer break still stands' && after === until, JSON.stringify({ kept, after, until }));

    const free = await t.page();
    await open(free, t.base, '#/');
    const started = await choose(free);
    const end = (await state(free)).breakUntil;
    t.check('with no break running, the same choice starts one', started === 'Break started' && end > Date.now() + 29 * 60000, JSON.stringify({ started, end }));
  },

  async breakends(t) {
    // A break that runs out while the page is open lets the mini-games start again, with no reload.
    const now = new Date('2026-03-04T12:00:00');
    const page = await t.page({ seed: { day: '2026-03-04', claimedDay: '2026-03-04', breakUntil: now.getTime() + 60000 } });
    await page.clock.install({ time: now });
    await page.goto(t.base.replace(/\/$/, '') + '/#/whack', { waitUntil: 'load' });
    await page.clock.runFor(1000);
    const shut = page.locator('.modal.lock');
    if (!(await shut.count())) await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
    t.check('closed while the break runs', /on a break/.test(await shut.textContent()) && /Back in/.test(await shut.textContent()), await shut.textContent());
    await page.clock.runFor(70000);
    t.check('the dialog says when it is over', /You can play again now/.test(await shut.textContent()), await shut.textContent());
    await page.locator('.modal button', { hasText: 'Back to lobby' }).click();
    await page.clock.runFor(1000);
    await page.evaluate(() => { location.hash = '#/whack'; });
    await page.clock.runFor(1500);
    await page.locator('.mg-overlay button', { hasText: 'Start' }).click();
    await page.clock.runFor(1500);
    t.check('and the game starts', (await page.locator('.modal').count()) === 0 && (await page.locator('.mg-overlay').isHidden()) && parseFloat(await page.locator('.mg-time').textContent()) > 0, await page.locator('.mg-time').textContent());
  },

  async quietrecent(t) {
    // With pop-ups quiet, a table round's unlock is still findable: Your numbers lists it under Recent.
    const page = await t.page({ seed: { balance: 5000, settings: { quietToasts: true } } });
    await rollDice(page, t.base);
    await page.waitForTimeout(1500);
    t.check('no pop-up names it', (await page.locator('.toast', { hasText: 'Achievement unlocked' }).count()) === 0);
    await open(page, t.base, '#/progress');
    const recent = await page.locator('.pg-recent-list li strong').allTextContents();
    t.check('Recent lists what the round unlocked', recent.length >= 1 && recent.some((x) => /First/i.test(x)), JSON.stringify(recent));
  },

  async bigfile(t) {
    // The fullest file there could be, numbers at their largest, loads on a small phone and nothing runs off the screen.
    const huge = 9e15;
    const ids = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const each = (v) => Object.fromEntries(ids.map((id) => [id, v]));
    const now = Date.now();
    const file = {
      format: 'freeplay-progress', version: 1, xp: huge,
      arcade: { best: each(huge), plays: huge, counts: each(huge), recent: each([huge, huge, huge, huge, huge]), xp: huge },
      games: Object.fromEntries(['dice', 'slots', 'blackjack', 'roulette', 'crash', 'hilo'].map((g) => [g, { rounds: huge, wagered: huge, won: 0, biggest: huge }])),
      history: Array.from({ length: 200 }, (_, i) => ({ t: now - (200 - i) * 3600000, k: i % 3 ? 'bet' : 'win', g: 'blackjack', a: huge, b: huge })),
      stats: Object.fromEntries(['rounds', 'wagered', 'won', 'wins', 'days', 'seconds', 'biggestWin', 'chests', 'chestXp', 'picks', 'dailyClaims', 'slabs', 'memoryGames', 'pairs', 'reactionGames', 'taps', 'catchGames', 'crowns', 'echoRounds', 'lockpickGames', 'guesses', 'cracks', 'gems', 'perfects'].map((k) => [k, huge])),
    };
    const page = await t.page({ seed: {}, width: 320 });
    await open(page, t.base, '#/progress');
    const marker = await page.evaluate(async () => (await import('/js/store.js')).exportProgress().format);
    file.format = marker;
    await page.locator('input[type=file]').setInputFiles({ name: 'big.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
    await page.waitForTimeout(1200);
    for (const route of ['progress', 'arcade']) {
      await open(page, t.base, '#/' + route);
      for (const key of ['all-achievements', 'all-history', 'all-days']) {
        const b = page.locator(`[data-k="${key}"]`);
        if (await b.count()) await b.click();
      }
      if (route === 'arcade') await page.locator('.arcade-fold').click();
      await page.waitForTimeout(500);
      const got = await page.evaluate(() => ({
        loaded: JSON.parse(localStorage.getItem('freeplay.v1')).history.length,
        over: document.documentElement.scrollWidth - innerWidth,
        odd: (document.querySelector('.view').innerText.match(/NaN|undefined|Infinity|\d+e\+\d+/g) || []).slice(0, 5),
      }));
      t.check(`${route}: loaded, no sideways scroll, no NaN or exponent on screen`, got.loaded === 200 && got.over <= 0 && got.odd.length === 0, JSON.stringify(got));
    }
  },

  async twotabweekly(t) {
    // The same for the weekly claims: claimed in one tab, an already open second tab cannot take them again.
    const W = await weekly();
    const huge = { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], claimed: [] };
    const page = await t.page({ seed: { week: huge } });
    await open(page, t.base, '#/progress');
    const other = await page.context().newPage();
    await open(other, t.base, '#/progress');
    const keys = await page.locator('.pg-weekly-claim:enabled').evaluateAll((els) => els.map((e) => e.dataset.k));
    for (const k of keys) await page.locator(`[data-k="${k}"]`).click();
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')));
    const xp = (await read()).xp;
    await other.bringToFront();
    await other.waitForTimeout(400);
    const shown = await other.locator('.pg-weekly-claim').evaluateAll((els) => els.map((e) => ({ off: e.disabled, text: e.textContent })));
    for (const k of keys) await other.locator(`[data-k="${k}"]`).click({ force: true, timeout: 2000 }).catch(() => {});
    await other.waitForTimeout(300);
    const after = await read();
    t.check('all three were claimed once', keys.length === 3 && after.week.claimed.length === 3 && after.xp === xp, JSON.stringify({ keys, claimed: after.week.claimed, xp: after.xp, want: xp }));
    t.check('and the second tab shows them as claimed', shown.length === 3 && shown.every((b) => b.off && b.text === 'Claimed'), JSON.stringify(shown));
  },

  async showfocus(t) {
    // "Show all" keeps the keyboard's focus on its button through the redraw, and "Show fewer", which takes the rows out
    // from above it, leaves the button where the eye is: not far down the page under what moved up.
    const history = Array.from({ length: 200 }, (_, i) => ({ t: Date.now() - (200 - i) * 86400000 / 12, k: 'bet', g: 'dice', a: 100, b: 9000 + i }));
    for (const width of [390, 1280]) {
      const page = await t.page({ seed: { history }, width });
      await open(page, t.base, '#/progress');
      const at = () => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { k: a.dataset.k || a.tagName, top: Math.round(r.top), seen: r.bottom > 0 && r.top < innerHeight }; });
      for (const key of ['all-achievements', 'all-history', 'all-days']) {
        const b = page.locator(`[data-k="${key}"]`);
        await b.focus();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        const open_ = await at();
        await b.focus(); // brings it back into view, as tabbing to it would
        const before = await at();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        const shut = await at();
        t.check(`${width} ${key}: focus stays on it, and "Show fewer" leaves it in view`, open_.k === key && shut.k === key && shut.seen, JSON.stringify({ open_, before, shut }));
      }
      await page.context().close();
    }
  },

  async stripsaid(t) {
    // Taken from the lobby by keyboard, the chest and the bonus say what they paid, and the focus moves on.
    const page = await t.page({ seed: {} });
    await open(page, t.base, '#/');
    for (const [cls, words] of [['pg-strip-chest', /chest held \d+ XP/], ['pg-strip-bonus', /bonus|\+25 XP/i]]) {
      await page.evaluate(() => document.querySelectorAll('.live-region .toast').forEach((e) => e.remove())); // only this press's words
      await page.locator(`.${cls}`).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      const got = await page.evaluate(() => ({ said: [...document.querySelectorAll('.live-region .toast')].map((e) => e.textContent).join(' | '), role: document.querySelector('.live-region').getAttribute('role'), focus: document.activeElement === document.body ? 'lost' : document.activeElement.className }));
      t.check(`${cls}: what it paid is said, and focus stays in the strip`, words.test(got.said) && got.role === 'status' && /pg-(chip|strip)/.test(got.focus), JSON.stringify(got));
    }
  },

  async leaveearly(t) {
    // Left while Start still says "Getting the pictures…", a mini-game opens cleanly next time and nothing fails.
    const page = await t.page({ seed: {} });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    let release;
    const gate = new Promise((r) => { release = r; });
    await page.route((u) => u.pathname.endsWith('/css/gemdigskin.css'), async (to) => { await gate; to.continue().catch(() => {}); });
    await page.goto(t.base.replace(/\/$/, '') + '/#/dig', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.mg-overlay .btn-primary:disabled');
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('a.tile[href="#/dig"]');
    release();
    await page.waitForTimeout(800);
    await page.evaluate(() => { location.hash = '#/dig'; });
    await page.waitForFunction(() => { const b = document.querySelector('.mg-overlay .btn-primary'); return b && !b.disabled; }, null, { timeout: 8000 });
    t.check('it opens with one board and a ready Start', (await page.locator('.mg-overlay').count()) === 1 && (await page.locator('.mg-overlay .btn-primary').textContent()) === 'Start' && errors.length === 0, errors.join(' '));
    await start(page);
    t.check('and the round starts', (await page.locator('.mg-overlay').isHidden()) && errors.length === 0, errors.join(' '));
  },

  async arcadebig(t) {
    // Arcade with its records unfolded, on the narrowest phone at 200% text: all of it readable, nothing sideways.
    const ids = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const each = (v) => Object.fromEntries(ids.map((id) => [id, v]));
    const page = await t.page({ seed: { arcade: { best: each(123456), plays: 9999, counts: each(1111), recent: each([123456, 100000, 99999, 88888, 77777]), bestOn: each('2026-02-20') } }, width: 320 });
    await open(page, t.base, '#/arcade');
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.locator('.arcade-fold').click();
    await page.waitForTimeout(600);
    const got = await clippedWords(page);
    const rows = await page.locator('tr[data-id]').count();
    // and nothing runs out of its own box: a value printed over its neighbor, or a word past its card, scrolls no page
    const spill = await page.evaluate(() => [...document.querySelectorAll('.pg-arcade td, .pg-arcade td a, .arcade-stats p, .arcade-stats p a')].filter((e) => e.getClientRects().length).map((e) => {
      // the letters themselves: a link's tap padding may reach past its cell
      const nodes = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const text = [];
      for (let n = nodes.nextNode(); n; n = nodes.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        text.push(...range.getClientRects());
      }
      const box = (e.closest('td, p') || e).getBoundingClientRect();
      const out = Math.round(Math.max(0, ...text.map((r) => r.right - box.right)));
      return out > 1 ? `${e.textContent.slice(0, 24)} +${out}` : '';
    }).filter(Boolean).slice(0, 6));
    t.check('records at 320 and 200%: nothing cut off, sideways or out of its box', rows >= 9 && got.bad.length === 0 && got.wide <= 0 && spill.length === 0, JSON.stringify({ rows, ...got, spill }));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/arcadebig.png`, fullPage: true });
  },

  async spill(t) {
    // On the narrowest phone, at normal and at 200% text, no word leaves the box it sits in: on the lobby strip, Your
    // numbers, Arcade and the nine games, with a full save and each game's top score. Sideways scroll alone misses this.
    const best = { whack: 300, stack: 30, memory: 120, reaction: 400, catch: 500, echo: 204, strike: 150, lockpick: 100, dig: 90 };
    const ids = Object.keys(best);
    const each = (v) => Object.fromEntries(ids.map((id) => [id, v]));
    const now = Date.now();
    const seed = {
      xp: 123456, balance: 5000, achievements: { 'first-round': now },
      arcade: { best, plays: 9999, counts: each(1111), recent: Object.fromEntries(ids.map((id) => [id, Array(5).fill(best[id])])), bestOn: each('2026-02-20'), xp: 99999 },
      games: Object.fromEntries(['dice', 'slots', 'blackjack', 'roulette', 'crash', 'hilo'].map((g) => [g, { rounds: 123456, wagered: 98765432, won: 87654321, biggest: 1234567 }])),
      history: Array.from({ length: 200 }, (_, i) => ({ t: now - (200 - i) * 3600000, k: ['bet', 'win', 'claim'][i % 3], g: 'blackjack', a: 1234567, b: 98765432 })),
      stats: { rounds: 123456, wagered: 98765432, won: 87654321, biggestWin: 1234567 },
    };
    for (const zoom of [100, 200]) {
      const bad = [];
      for (const route of ['', 'progress', 'arcade', ...ids]) {
        const page = await t.page({ seed, width: 320 });
        await open(page, t.base, '#/' + route);
        if (zoom > 100) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
        for (const key of ['all-achievements', 'all-days']) if (await page.locator(`[data-k="${key}"]`).count()) await page.locator(`[data-k="${key}"]`).click();
        if (route === 'arcade' && (await page.locator('.arcade-fold').isVisible())) await page.locator('.arcade-fold').click();
        await page.waitForTimeout(500);
        const found = await page.evaluate((lobby) => {
          const scope = document.querySelector(lobby ? '.pg-strip' : '.view');
          const out = [];
          const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const el = n.parentElement;
            if (!n.textContent.trim() || el.closest('.sr-only, [aria-hidden="true"], [hidden]') || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
            let box = el; // the nearest ancestor that is a block of its own
            while (box !== scope && /^inline$|contents/.test(getComputedStyle(box).display)) box = box.parentElement;
            const range = document.createRange();
            range.selectNodeContents(n);
            const own = box.getBoundingClientRect();
            if (own.width <= 2) continue;
            const card = box.parentElement.closest('li, td, .pg-row, .pg-card, p, button, a')?.getBoundingClientRect();
            const over = Math.max(0, ...[...range.getClientRects()].map((r) => Math.max(r.right - own.right, own.left - r.left, card ? r.right - card.right : 0)));
            if (over > 2) out.push(`${String(box.className || box.tagName).slice(0, 24)} "${n.textContent.trim().slice(0, 20)}" +${Math.round(over)}`);
          }
          return [...new Set(out)].slice(0, 3);
        }, route === '');
        if (found.length) bad.push([route || 'lobby', found]);
        if (ids.includes(route)) {
          // the score boxes: label over value at normal size, one line each only when large text stacks them
          const way = await page.locator('.mg-stat:visible').first().evaluate((e) => getComputedStyle(e).flexDirection);
          if (way !== (zoom > 100 ? 'row' : 'column')) bad.push([route, `score boxes lie ${way}`]);
        }
        await page.context().close();
      }
      t.check(`at ${zoom}% text on a 320 px phone every word stays in its box`, bad.length === 0, JSON.stringify(bad));
    }
  },

  async echolead(t) {
    // "Watch" is up for a beat before the first gem lights.
    const page = await t.page();
    await open(page, t.base, '#/echo');
    await page.evaluate(() => {
      let began = 0;
      window.__lead = null;
      document.addEventListener('click', (e) => { if (e.target.closest('.mg-overlay button')) began ||= performance.now(); }, true);
      new MutationObserver((muts) => {
        if (window.__lead === null && muts.some((m) => m.target.classList.contains('on'))) window.__lead = performance.now() - began;
      }).observe(document.querySelector('.ge-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await start(page);
    await page.waitForFunction(() => window.__lead !== null, null, { timeout: 10000 }).catch(() => {});
    const lead = await page.evaluate(() => window.__lead);
    t.check('no gem lights in the first half second', lead >= 500, `${Math.round(lead)} ms`);
  },

  async pairsqueued(t) {
    // A card tapped while a wrong pair is still showing is not lost: it turns when the pair has gone back.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    await page.waitForTimeout(200);
    const faces = await page.locator('.gp-card img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    const b = faces.findIndex((f) => f !== faces[0]);
    const c = faces.findIndex((_, i) => i !== 0 && i !== b);
    await page.evaluate(([x, y, z]) => { const cards = document.querySelectorAll('.gp-card'); cards[x].click(); cards[y].click(); setTimeout(() => cards[z].click(), 200); }, [0, b, c]);
    await page.waitForTimeout(400);
    const up = () => page.locator('.gp-card').evaluateAll((els) => els.flatMap((e, i) => (e.classList.contains('up') ? [i] : [])));
    t.check('during the look at a wrong pair only that pair is up', JSON.stringify(await up()) === JSON.stringify([0, b].sort((m, n) => m - n)), JSON.stringify(await up()));
    await page.waitForFunction((z) => document.querySelectorAll('.gp-card.up').length === 1 && document.querySelectorAll('.gp-card')[z].classList.contains('up'), c, { timeout: 5000 }).catch(() => {});
    t.check('then the tapped card turns by itself', JSON.stringify(await up()) === JSON.stringify([c]), JSON.stringify(await up()));
  },

  async catchedge(t) {
    // A mouse that leaves the field in one jump still takes the basket to that edge.
    const page = await t.page();
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, t.base, '#/catch');
    await start(page);
    const field = page.locator('.gc-basket').locator('..');
    await field.scrollIntoViewIfNeeded();
    const box = await field.boundingBox();
    const y = box.y + box.height - 20;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.move(Math.max(0, box.x - 150), y);
    const at = () => page.locator('.gc-basket').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    t.check('leaving to the left puts the basket at the left edge', (await at()) === 0, String(await at()));
  },

  async timeachieve(t) {
    // An hour on the floor unlocks while the player only looks on: nothing else changes in the save.
    const page = await t.page({ seed: { stats: { seconds: 3598 } } });
    await open(page, t.base, '#/progress');
    const got = await page.waitForFunction((k) => !!JSON.parse(localStorage.getItem(k) || '{}').achievements?.['time-1h'], KEY, { timeout: 30000, polling: 500 }).then(() => true, () => false);
    t.check('the time achievement unlocks on an idle tab', got);
  },

  async echo(t) {
    // Records, inside the page, every gem that lights during a sequence (pads lit while the status says "watch"). A
    // MutationObserver sees each change, so two gems of the same colour in a row are never merged, however slow the test is.
    async function record(page) {
      await page.evaluate(() => {
        window.__lit = [];
        const status = () => (document.querySelector('.ge-status') || {}).textContent || '';
        new MutationObserver((muts) => {
          for (const m of muts) {
            if (m.target.classList.contains('on') && /watch/.test(status())) window.__lit.push(+m.target.dataset.i);
          }
        }).observe(document.querySelector('.ge-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });
      });
    }
    // Waits for the game to ask for the taps, then returns the gems that lit for this round.
    // Waits until the game asks for taps and at least `need` gems have lit since `from`, so a slow frame cannot cut the list short.
    async function watchRound(page, from, need = 1) {
      for (const until = Date.now() + 25000; Date.now() < until;) {
        const asked = /your turn/i.test((await page.locator('.ge-status').textContent()) || '');
        const lit = await page.evaluate((n) => window.__lit.length - n, from);
        if (asked && lit >= need) break;
        await page.waitForTimeout(50);
      }
      return page.evaluate((n) => window.__lit.slice(n), from);
    }

    // 1. A perfect game: eight rounds, each one repeating every gem so far in order. The score is the sum of round × round, 204.
    const page = await t.page();
    await open(page, t.base, '#/echo');
    await record(page);
    await start(page);
    const sequence = [];
    let perfect = true;
    let from = 0; // the first gem lights as soon as Start is clicked, so round 1 counts from zero
    for (let round = 1; round <= 8 && perfect; round++) {
      const shown = await watchRound(page, from, round);
      if (round === 2) t.check('the Time stat names round 2 of 8 while it is watched', ((await page.locator('.mg-time').textContent()) || '').trim() === '2 of 8', await page.locator('.mg-time').textContent());
      if (round === 2) t.check('the Score stat names the target: 1 of 204 after one round', ((await page.locator('.mg-score').textContent()) || '').trim() === '1 of 204', await page.locator('.mg-score').textContent());
      const prefixOk = JSON.stringify(shown.slice(0, round - 1)) === JSON.stringify(sequence);
      t.check(`round ${round} shows ${round} gems in order`, shown.length === round && prefixOk, JSON.stringify(shown));
      if (shown.length !== round || !prefixOk) { perfect = false; break; }
      sequence.push(shown[round - 1]);
      for (const v of shown) {
        await page.locator('.ge-pad').nth(v).click({ force: true });
        await page.waitForTimeout(60);
      }
      from = await page.evaluate(() => window.__lit.length); // taps are not recorded (they happen while the status says "your turn")
    }
    if (perfect) {
      await finished(page, 8000);
      const echoStats = (await state(page)).stats;
      t.check('a perfect Gem Echo game counts eight rounds cleared over all games', echoStats.echoRounds === 8, JSON.stringify(echoStats.echoRounds));
      const text = await overlayText(page);
      t.check('a perfect game scores 204 and finishes', /204 points/.test(text) && /finished all 8 rounds/.test(text), text);
      const st = await state(page);
      t.check('best saved, XP and no token change', st.arcade.best.echo === 204 && st.xp > 0 && st.balance === 10000, JSON.stringify({ best: st.arcade.best.echo, xp: st.xp, balance: st.balance }));
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(400);
      t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === '204 of 204 (8 gems)');
    }

    // 2. A wrong tap ends the game at once, and the points so far are kept.
    const wrong = await t.page();
    await open(wrong, t.base, '#/echo');
    await record(wrong);
    await start(wrong);
    const first = await watchRound(wrong, 0);
    t.check('round 1 shows one gem', first.length === 1, JSON.stringify(first));
    await wrong.locator('.ge-pad').nth((first[0] + 1) % 4).click({ force: true });
    await finished(wrong, 4000);
    const gameOver = await overlayText(wrong);
    t.check('a wrong tap ends the game and says where', /round 1 of 8: 0 points/.test(gameOver), gameOver);
    t.check('a game that ends early is still counted as a play', (await state(wrong)).arcade.counts.echo >= 1);
  },

  async strike(t) {
    // 1. The scoring function, on known positions (imported from the module, so the test cannot drift from the game).
    const page = await t.page();
    await open(page, t.base, '#/strike');
    const scores = await page.evaluate(async () => {
      const m = await import('/js/minigames/strike.js');
      return { at: [50, 44, 40, 30, 70, 0, 100].map((p) => [p, m.strikeScore(p)]), perfect: m.PERFECT };
    });
    const want = { 50: 30, 44: 21, 40: 15, 30: 0, 70: 0, 0: 0, 100: 0 };
    t.check('the middle scores 30; 44 scores 21; 20 or more away scores nothing', scores.at.every(([p, v]) => v === want[p]), JSON.stringify(scores.at));
    t.check('a perfect game is 150 points', scores.perfect === 150, String(scores.perfect));

    // 2. A real game: five swings, each tapped at a different moment. The gauge records where each one stopped, and the
    //    points must match the scoring function at that position, swing by swing.
    await start(page);
    t.check('the Time stat names swing 1 of 5 once the game starts', ((await page.locator('.mg-time').textContent()) || '').trim() === '1 of 5', await page.locator('.mg-time').textContent());
    t.check('the Score stat names the target: 0 of 150', ((await page.locator('.mg-score').textContent()) || '').trim() === '0 of 150', await page.locator('.mg-score').textContent());
    let total = 0;
    const stops = [];
    let prev = null;
    for (let k = 1; k <= 5; k++) {
      await page.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 6000 });
      await page.waitForTimeout(150 + ((k * 277) % 900));
      await page.locator('.hs-gauge').click({ force: true });
      const pos = Number(await page.locator('.hs-gauge').getAttribute('data-pos'));
      const got = await page.locator('.hs-gauge').getAttribute('data-pos');
      if (got === prev || !(pos >= 0 && pos <= 100)) {
        t.check(`swing ${k} stopped somewhere on the gauge`, false, `pos=${got}`);
        break;
      }
      prev = got;
      stops.push(pos);
      total += await page.evaluate((p) => import('/js/minigames/strike.js').then((m) => m.strikeScore(p)), pos);
      await page.waitForTimeout(950);
    }
    t.check('five stops were recorded', stops.length === 5, JSON.stringify(stops));
    await finished(page, 6000);
    const text = await overlayText(page);
    t.check('the total matches the stops', text.includes(`${total} points`), `${total} expected: ${text}`);
    const st = await state(page);
    t.check('best saved, XP and no token change', st.arcade.best.strike === total && st.xp > 0 && st.balance === 10000, JSON.stringify({ best: st.arcade.best.strike, total, xp: st.xp, balance: st.balance }));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === `${total} of 150`);
  },

  async lockpick(t) {
    // Solves the code by halving, using only the hints the game gives. Each digit's range narrows on every guess.
    const page = await t.page();
    await open(page, t.base, '#/lockpick');
    await start(page);
    const lo = [0, 0, 0];
    const hi = [9, 9, 9];
    let solved = false;
    let n = 0;
    for (let g = 0; g < 10 && !solved; g++) {
      const guess = lo.map((l, i) => Math.floor((l + hi[i]) / 2));
      for (let i = 0; i < 3; i++) await page.locator('.lp-digit').nth(i).selectOption(String(guess[i]));
      await page.locator('.lp-try').click();
      n += 1;
      const last = (await page.locator('.lp-history li').last().textContent()) || '';
      const hints = [...last.matchAll(/(first|second|third) (higher|lower|right)/g)].map((m) => m[2]);
      t.check(`guess ${n} gives a hint for each digit`, hints.length === 3, last);
      if (hints.length !== 3) break;
      hints.forEach((h, i) => {
        if (h === 'right') { lo[i] = hi[i] = guess[i]; }
        else if (h === 'higher') lo[i] = guess[i] + 1;
        else hi[i] = guess[i] - 1;
      });
      solved = hints.every((h) => h === 'right');
    }
    t.check('the code is cracked within ten guesses by halving', solved, `after ${n} guesses`);
    t.check('halving needs at most five guesses for three digits', n <= 5, `${n} guesses`);
    if (solved) {
      await finished(page, 6000);
      const text = await overlayText(page);
      t.check('points are (11 - guesses) × 10', text.includes(`${(11 - n) * 10} points`), `${n} guesses: ${text}`);
      const st = await state(page);
      t.check('best saved, XP and no token change', st.arcade.best.lockpick === (11 - n) * 10 && st.xp > 0 && st.balance === 10000, JSON.stringify({ best: st.arcade.best.lockpick, xp: st.xp, balance: st.balance }));
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(400);
      t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === `${(11 - n) * 10} (${n} ${n === 1 ? 'guess' : 'guesses'})`);
    }

    // Ten guesses that are all the same and wrong end the game with no points (a lucky 0-0-0 code would end it earlier, which is fine).
    const out = await t.page();
    await open(out, t.base, '#/lockpick');
    await start(out);
    let tries = 0;
    for (; tries < 10; tries++) {
      if (await out.locator('.mg-overlay:not([hidden]) h3').count()) break;
      for (let i = 0; i < 3; i++) await out.locator('.lp-digit').nth(i).selectOption('0');
      await out.locator('.lp-try').click().catch(() => {});
    }
    await finished(out, 6000);
    const heading = (await out.locator('.mg-overlay h3').textContent()) || '';
    t.check('running out of guesses ends the game with no points', heading === 'Out of guesses' || heading === 'Cracked' && tries < 10, `${heading} after ${tries}`);
  },

  async keyboard(t) {
    // Every mini-game, played with the keyboard alone: Tab reaches Start, Enter starts the game, Tab reaches a control
    // inside the game, and that control shows a focus outline. Then the Progress page's filters work the same way.
    const page = await t.page();
    const games = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const tabTo = async (test, max) => {
      for (let i = 0; i < max; i++) {
        await page.keyboard.press('Tab');
        const hit = await page.evaluate(test);
        if (hit) return hit;
      }
      return null;
    };
    for (const id of games) {
      await open(page, t.base, '#/' + id);
      const start = await tabTo(() => { const a = document.activeElement; return !!a && a.textContent.trim() === 'Start' && !!a.closest('.mg-overlay'); }, 80);
      t.check(`${id}: Tab reaches Start`, !!start);
      if (!start) continue;
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
      t.check(`${id}: Enter starts the game`, (await page.locator('.mg-overlay:not([hidden])').count()) === 0);
      const inner = await tabTo(() => {
        const a = document.activeElement;
        if (!a || !a.closest('.mg-board')) return null;
        const cs = getComputedStyle(a);
        return { tag: a.tagName, outline: cs.outlineStyle, width: cs.outlineWidth };
      }, 80);
      t.check(`${id}: Tab reaches a control inside the game`, !!inner);
      if (inner) t.check(`${id}: the focused control shows an outline`, inner.outline !== 'none' && parseFloat(inner.width) > 0, JSON.stringify(inner));
      const rules = (await page.locator('.mg-rules').textContent()) || '';
      t.check(`${id}: the rules name the keys`, /Enter|Space|arrow|Tab/i.test(rules), rules.slice(-120));
    }

    await open(page, t.base, '#/progress');
    const wins = await tabTo(() => { const a = document.activeElement; return !!a && a.classList.contains('pg-filter') && a.textContent.trim() === 'Wins'; }, 120);
    t.check('the Progress filters are reachable with Tab', !!wins);
    if (wins) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
      t.check('Enter on a filter switches it', (await page.locator('.pg-filter', { hasText: 'Wins' }).getAttribute('aria-pressed')) === 'true');
    }
  },

  async sound(t) {
    // The cues are calls to the existing sound effects. audio.js records each call when window.__sfxLog is an array, so
    // the check reads what each game asked for. Sound is off by default, so nothing audible happens here; the calls are
    // what this checks, and the page must raise no error either way.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await page.evaluate(() => { window.__sfxLog = []; });
    await start(page);
    await page.waitForTimeout(200);
    await solvePairs(page, false);
    // Achievement toasts also chime, but they come after the finish, so only the chimes before the first win are the pairs.
    const memory = (await page.evaluate(() => window.__sfxLog)).map((e) => e.name);
    const firstWin = memory.indexOf('win');
    const counts = (names) => names.reduce((a, n) => ((a[n] = (a[n] || 0) + 1), a), {});
    // One chime per pair (from the feel layer). The last pair's chime can land just after the win, so 7 or 8 is right; 16 would mean a double.
    const chimes = memory.slice(0, Math.max(firstWin, 0)).filter((n) => n === 'chime').length;
    t.check('memory: one chime per matched pair, not two, then the finish plays a win and a new best', firstWin > 0 && chimes >= 7 && chimes <= 8 && memory.includes('bonus'), JSON.stringify({ chimes, beforeWin: counts(memory.slice(0, Math.max(firstWin, 0))), after: counts(memory.slice(Math.max(firstWin, 0))) }));

    const early = await t.page();
    await open(early, t.base, '#/reaction');
    await early.evaluate(() => { window.__sfxLog = []; });
    await start(early);
    await early.locator('.qd-pad').click({ force: true });
    await early.waitForTimeout(120);
    const reaction = (await early.evaluate(() => window.__sfxLog)).map((e) => e.name);
    t.check('reaction: an early tap plays the life-lost sound, once', reaction.filter((n) => n === 'bust').length === 1, JSON.stringify(reaction));

    // A cracked code plays the win sound and never the lose sound, whatever the old best was.
    const lock = await t.page({ seed: { arcade: { best: { lockpick: 100 }, plays: 1, counts: { lockpick: 1 } } } });
    await open(lock, t.base, '#/lockpick');
    await start(lock);
    await lock.evaluate(() => { window.__sfxLog = []; });
    const lo = [0, 0, 0];
    const hi = [9, 9, 9];
    for (let g = 0; g < 10 && !(await lock.locator('.mg-overlay:not([hidden]) h3').count()); g++) {
      const guess = lo.map((l, i) => Math.floor((l + hi[i]) / 2));
      for (let i = 0; i < 3; i++) await lock.locator('.lp-digit').nth(i).selectOption(String(guess[i]));
      await lock.locator('.lp-try').click();
      const hints = [...((await lock.locator('.lp-history li').last().textContent()) || '').matchAll(/(higher|lower|right)/g)].map((m) => m[1]);
      hints.forEach((h, i) => { if (h === 'higher') lo[i] = guess[i] + 1; else if (h === 'lower') hi[i] = guess[i] - 1; else lo[i] = hi[i] = guess[i]; });
    }
    await finished(lock, 6000);
    await lock.waitForTimeout(200);
    const crack = (await lock.evaluate(() => window.__sfxLog)).map((e) => e.name);
    t.check('lockpick: a cracked code plays one win sound and no lose sound', crack.filter((n) => n === 'win').length === 1 && !crack.includes('lose'), JSON.stringify(crack));

    const echo = await t.page();
    await open(echo, t.base, '#/echo');
    await echo.evaluate(() => { window.__sfxLog = []; });
    // Record the one gem the first round shows, then tap a different pad: a wrong tap must end the game with the life-lost sound.
    await echo.evaluate(() => {
      window.__lit = [];
      const status = () => (document.querySelector('.ge-status') || {}).textContent || '';
      new MutationObserver((ms) => { for (const m of ms) if (m.target.classList.contains('on') && /watch/.test(status())) window.__lit.push(+m.target.dataset.i); })
        .observe(document.querySelector('.ge-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await start(echo);
    await echo.waitForSelector('.ge-status:has-text("your turn")', { timeout: 6000 });
    const shown = await echo.evaluate(() => window.__lit[0]);
    await echo.locator('.ge-pad').nth((shown + 1) % 4).click({ force: true });
    await finished(echo, 4000);
    const after = (await echo.evaluate(() => window.__sfxLog)).map((e) => e.name);
    const echoHeading = (await echo.locator('.mg-overlay h3').textContent()) || '';
    t.check('echo: a wrong tap plays the life-lost sound and ends the game', after.includes('bust') && echoHeading === 'Game over', JSON.stringify({ after, echoHeading }));
  },

  async chest(t) {
    // Opened once a day for 10 to 50 XP. A second open adds nothing, it survives a reload, and no tokens change.
    const page = await t.page({ seed: { xp: 0 } });
    await open(page, t.base, '#/progress');
    t.check('the chest is waiting', await page.locator('.pg-chest-open').isEnabled());
    const before = (await state(page))?.xp ?? 0;
    await page.locator('.pg-chest-open').click();
    await page.waitForTimeout(200);
    const after = await state(page);
    const gained = after.xp - before;
    t.check('opening adds 10 to 50 XP', gained >= 10 && gained <= 50, `gained ${gained}`);
    t.check('opening adds no tokens and stamps today', after.balance === 10000 && after.chestDay === today(), JSON.stringify({ b: after.balance, day: after.chestDay }));
    t.check('the chest is opened for today', await page.locator('.pg-chest-open').isDisabled());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('stays opened after a reload, and a second open is not possible', await page.locator('.pg-chest-open').isDisabled() && (await state(page)).xp === after.xp);
  },

  async arcadehistory(t) {
    // The last five scores per mini-game, shown newest first. A seeded list shows reversed; a new score moves the list along.
    const page = await t.page({ seed: { arcade: { best: { whack: 50 }, plays: 5, counts: { whack: 5 }, recent: { whack: [10, 20, 30, 40, 50] } } } });
    await open(page, t.base, '#/arcade');
    const row = () => page.locator('.arcade-page tbody tr[data-id="whack"] .pg-recent').textContent();
    t.check('a seeded list shows its five scores, newest first', ((await row()) || '').trim() === '50 · 40 · 30 · 20 · 10 (avg 30)', await row());
    await page.evaluate(async () => { const m = await import('/js/store.js'); m.recordArcade('whack', 99, 0); });
    await open(page, t.base, '#/');   // same URL with a new hash does not re-mount the page, so pass through the lobby
    await open(page, t.base, '#/arcade');
    t.check('a new score moves the list along, and the oldest drops off', ((await row()) || '').trim() === '99 · 50 · 40 · 30 · 20 (avg 48)', await row());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    await open(page, t.base, '#/arcade');
    t.check('the list survives a reload', ((await row()) || '').trim() === '99 · 50 · 40 · 30 · 20 (avg 48)', await row());
  },

  async firstplay(t) {
    // The first play of each mini-game adds 15 XP, once per game. A second play of the same game adds only its own XP.
    const page = await t.page({ seed: { xp: 0 } });
    await open(page, t.base, '#/');
    // Stack Tower at 10 would unlock Steady hand (25 XP), so it is left out of these two plays.
    const [a, b] = (await plainGames(3)).filter((id) => id !== 'stack').slice(0, 2);
    const first = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 10, 10); }, a);
    t.check('a first play adds its XP plus 15', first.first === true && first.bonus === 15 && (await state(page)).xp === 25, JSON.stringify({ first: first.first, bonus: first.bonus, xp: (await state(page)).xp }));
    const again = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 5, 10); }, a);
    t.check('a second play of the same game gets no bonus', again.first === false && again.bonus === 0 && (await state(page)).xp === 35, JSON.stringify({ again: again.first, xp: (await state(page)).xp }));
    const other = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 5, 10); }, b);
    t.check('another game gets its own first-play bonus', other.first === true && other.bonus === 15 && (await state(page)).xp === 60, JSON.stringify({ xp: (await state(page)).xp }));
  },

  async realitycheck(t) {
    // The reality check opens over a live round. A stray Enter or Space, or a tap already on its way, chooses nothing; Tab still
    // reaches every choice; and a break chosen on a game route leaves the "on a break" lock open.
    const due = () => page.evaluate(async () => {
      const m = await import('/js/store.js');
      for (let i = 0; i < 60; i++) m.tickSecond(); // one minute of play; the app's own one-second timer then opens the check
    });
    const shown = () => page.waitForSelector('.modal-backdrop .modal', { timeout: 15000 });
    const open_ = () => page.locator('.modal-backdrop').count();
    const brk = async () => (await state(page)).breakUntil || 0;
    const focused = () => page.evaluate(() => (document.activeElement.textContent || '').trim());
    const page = await t.page({ seed: { realityMinutes: 1 } });
    await open(page, t.base, '#/stack');
    await start(page);
    await due();
    await shown();
    const slabs = () => page.locator('.st-block').count();
    const before = await slabs();
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    t.check('Space and Enter at the reality check choose nothing', (await brk()) === 0 && (await open_()) === 1, `breakUntil ${await brk()}, dialogs ${await open_()}`);
    t.check('nor do they reach the game behind it (no slab drops)', (await slabs()) === before && (await page.locator('.mg-overlay:not([hidden])').count()) === 0, `slabs ${before} then ${await slabs()}`);
    await page.waitForTimeout(600);
    await page.keyboard.press('Shift+Tab');
    t.check('Shift+Tab from the dialog reaches Keep playing, not the page behind', (await focused()) === 'Keep playing', await focused());
    await page.keyboard.press('Tab');
    t.check('Tab wraps to the first choice', (await focused()) === 'I am done for today', await focused());
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    t.check('Tab to Keep playing, then Enter, carries on', (await brk()) === 0 && (await open_()) === 0, `breakUntil ${await brk()}, dialogs ${await open_()}`);

    // a tap that lands the moment the check appears (the click is made inside the page, the instant the button exists)
    await page.evaluate(async () => {
      const m = await import('/js/store.js');
      await new Promise((done) => {
        const seen = new MutationObserver(() => {
          const b = document.querySelector('.modal-actions button');
          if (!b) return;
          seen.disconnect();
          b.click();
          done();
        });
        seen.observe(document.body, { childList: true });
        for (let i = 0; i < 60; i++) m.tickSecond();
      });
    });
    await page.waitForTimeout(200);
    t.check('a tap already on its way does not choose', (await brk()) === 0 && (await open_()) === 1, `breakUntil ${await brk()}, dialogs ${await open_()}`);

    // the check was answered on a game route: the lock must stay after the route changes to the lobby
    await page.waitForTimeout(700);
    await page.locator('.modal-actions button', { hasText: 'Take 30 minutes' }).click({ timeout: 15000 });
    await page.waitForTimeout(900);
    const lock = await page.evaluate(() => ({ title: document.querySelector('.modal.lock h2')?.textContent || '', inside: !!document.activeElement.closest('.modal.lock'), hash: location.hash }));
    t.check('a break chosen on a game route leaves its lock open, with focus in it', lock.title === 'You are on a break' && lock.inside && lock.hash === '#/' && (await brk()) > Date.now(), JSON.stringify(lock));
  },

  async continuecard(t) {
    // The lobby card links to the mini-game played last, with its best; nothing shows before any play.
    const fresh = await t.page();
    await open(fresh, t.base, '#/');
    t.check('before any play, the card has no Continue link', (await fresh.locator('.pg-continue').isHidden()) === true);
    const page = await t.page({ seed: { lastGame: 'catch', arcade: { best: { catch: 90 }, plays: 1, counts: { catch: 1 } } } });
    await open(page, t.base, '#/');
    const link = page.locator('.pg-continue');
    t.check('the card names the last game and its best', ((await link.textContent()) || '').trim() === 'Continue: Gem Catch · best 90', await link.textContent());
    t.check('the link goes to that game', (await link.getAttribute('href')) === '#/catch');
    await link.click();
    await page.waitForTimeout(300);
    t.check('following it opens the game', (await page.locator('.mg-overlay button', { hasText: 'Start' }).count()) === 1);
  },

  async continueroom(t) {
    // A returning player's card: Continue is one whole button, at least 44 px tall, that no other link of the card covers or touches.
    for (const [width, height] of [[320, 568], [360, 780], [390, 844], [844, 390], [768, 1024], [1280, 800]]) {
      const page = await t.page({ seed: { lastGame: 'whack', arcade: { best: { whack: 140 }, plays: 3, counts: { whack: 3 } } } });
      await page.setViewportSize({ width, height });
      await open(page, t.base, '#/');
      const r = await page.evaluate(() => {
        const go = document.querySelector('.pg-continue');
        const mine = [...go.getClientRects()];
        const near = [];
        for (const other of document.querySelectorAll('.pg-card a, .pg-card button')) {
          if (other === go) continue;
          for (const b of other.getClientRects()) {
            // beside is fine; above or below needs a gap of 4 px, so a finger cannot land on the wrong one
            if (mine.some((a) => a.left < b.right && a.right > b.left && a.top < b.bottom + 4 && a.bottom > b.top - 4)) near.push((other.textContent || '').slice(0, 24));
          }
        }
        return { pieces: mine.length, height: Math.round(go.getBoundingClientRect().height), near };
      });
      t.check(`at ${width}x${height} Continue is one button, 44 px or more, clear of the other links`, r.pieces === 1 && r.height >= 44 && r.near.length === 0, JSON.stringify(r));
      await page.context().close();
    }
    const fresh = await t.page({ phone: true });
    await open(fresh, t.base, '#/');
    t.check('a new player has no Continue box at all', (await fresh.locator('.pg-continue').evaluate((e) => e.getClientRects().length)) === 0);
  },

  async numberslinks(t) {
    // "Your numbers" in the header links to Progress and Arcade, in view without scrolling, so neither page hangs on the card far
    // down the lobby. A link closes the dialog and the new page keeps the focus; from that page itself it just closes it.
    for (const [width, height] of [[390, 844], [1280, 800], [1366, 768], [844, 390], [320, 568]]) {
      const page = await t.page();
      await page.setViewportSize({ width, height });
      await open(page, t.base, '#/');
      for (const [href, again] of [['#/progress', false], ['#/arcade', false], ['#/arcade', true]]) {
        await page.locator('.numbers-btn').click();
        const link = page.locator(`.modal a[href="${href}"]`);
        const box = (await link.count()) ? await link.boundingBox() : null;
        t.check(`at ${width}x${height} the dialog shows a link to ${href}`, !!box && box.y >= 0 && box.y + box.height <= height && box.height >= 44, JSON.stringify(box));
        if (!box) break;
        await link.click();
        await page.waitForTimeout(300);
        const after = await page.evaluate(() => ({ hash: location.hash, dialogs: document.querySelectorAll('.modal-backdrop').length, onPage: !!document.activeElement.closest('#main'), focus: document.activeElement.tagName + ' ' + (document.activeElement.textContent || '').trim().slice(0, 20) }));
        t.check(`at ${width}x${height} ${again ? 'on the arcade page its link just closes the dialog' : `${href} opens, the dialog closes and the page has the focus`}`, after.hash === href && after.dialogs === 0 && (again || after.onPage), JSON.stringify(after));
      }
      await page.context().close();
    }
  },

  async rewardstrip(t) {
    // The one-row strip under the hero: level and XP bar, and the links to Progress and Arcade, on the first screens at every
    // size (the card itself sits far below the games on short desktop windows).
    for (const [width, height, tallest] of [[390, 844, 125], [1280, 800, 70], [1366, 768, 70], [844, 390, 54]]) {
      const page = await t.page({ seed: { xp: 1600, lastGame: 'whack' } }); // level 9, the longest title
      await page.setViewportSize({ width, height });
      await open(page, t.base, '#/');
      const r = await page.evaluate(() => {
        const strip = document.querySelector('.pg-strip');
        if (!strip) return null;
        const tiles = document.querySelector('#game-tiles');
        const head = document.querySelector('.section-head').getBoundingClientRect().top;
        const links = ['#/progress', '#/arcade'].map((href) => {
          const a = strip.querySelector(`a[href="${href}"]`);
          const b = a?.getBoundingClientRect();
          return !!b && !!(a.compareDocumentPosition(tiles) & Node.DOCUMENT_POSITION_FOLLOWING) && b.height >= 44 && b.width >= 44 && b.top < head;
        });
        const bar = strip.querySelector('[role="progressbar"]');
        return {
          afterHero: strip.previousElementSibling?.classList.contains('hero'),
          h: Math.round(strip.getBoundingClientRect().height),
          level: strip.querySelector('.pg-strip-name').textContent,
          bar: bar ? [bar.getAttribute('aria-valuenow'), bar.getAttribute('aria-valuemax'), bar.querySelector('i').style.width] : null,
          links,
          classes: strip.matches('.pg-card, .pg-open') || !!strip.querySelector('.pg-card, .pg-open'),
          game: Math.round(document.querySelector('.shelf-card, a.tile').getBoundingClientRect().top + scrollY),
        };
      });
      t.check(`at ${width}x${height} the strip is right under the hero`, !!r && r.afterHero, JSON.stringify(r));
      if (!r) break;
      const xp = await page.evaluate(async () => (await import('/js/store.js')).getState().xp); // 1600, plus what unlocks on arrival
      t.check(`at ${width}x${height} it names the level and fills its bar`, plain(r.level) === 'Level 9 · Table veteran' && JSON.stringify(r.bar) === JSON.stringify([String(xp - 1600), '425', Math.round(((xp - 1600) / 425) * 100) + '%']), JSON.stringify({ xp, ...r }));
      t.check(`at ${width}x${height} its links to Progress and Arcade are above All games and first in the page`, r.links.every(Boolean), JSON.stringify(r));
      t.check(`at ${width}x${height} it is ${tallest} px tall or less`, r.h <= tallest, `${r.h} px`);
      t.check(`at ${width}x${height} it uses neither .pg-card nor .pg-open`, !r.classes);
      if (width === 1280) t.check('at 1280x800 a game is still on the first screen', r.game < 800, `first game at ${r.game}`);
      await page.context().close();
    }
    // every reward ready at once, on the narrowest phone: nothing overlaps and nothing runs off the side
    const W = await weekly();
    const page = await t.page({ seed: { xp: 1600, roundsToday: 12, day: today(), week: { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], claimed: [] } } });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, t.base, '#/');
    const boxes = await page.evaluate(() => [...document.querySelectorAll('.pg-strip-name, .pg-strip-bar, .pg-strip a, .pg-strip button')].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { text: e.textContent.trim().slice(0, 20), x: b.left, y: b.top, w: b.width, h: b.height, inside: b.left >= 0 && b.right <= document.documentElement.clientWidth && e.scrollWidth <= e.clientWidth + 1 }; }));
    t.check('at 320 the strip holds the level, two links and four rewards', boxes.length === 8, String(boxes.length));
    t.check('at 320 nothing in the strip overlaps, is cut or leaves the screen', apart(boxes) && boxes.every((b) => b.inside) && (await overflow(page)) <= 0, JSON.stringify(boxes.filter((b) => !b.inside)));
  },

  async stripclaims(t) {
    // A reward that is ready is claimed on the lobby: the XP is added, a "+N XP" rises, the button goes and the page stays.
    const W = await weekly();
    const seed = { xp: 40, roundsToday: 12, day: today(), week: { start: W.weekStart(), rounds: 1000, payouts: 1000, wagered: 10000000, games: ['whack', 'stack', 'memory', 'reaction', 'catch'], claimed: [] } };
    const page = await t.page({ seed, phone: true, touch: true });
    await open(page, t.base, '#/');
    const shown = () => page.locator('.pg-strip .pg-chip:visible').evaluateAll((els) => els.map((e) => e.textContent.replace(/\u00a0/g, ' ')));
    t.check('the strip offers what is ready', JSON.stringify(await shown()) === JSON.stringify(['Chest Open', 'Bonus +25 XP', 'Challenge +30 XP', 'Weekly 3 ready']), JSON.stringify(await shown()));
    t.check('finished weekly challenges link to the Progress page', (await page.locator('.pg-strip-weekly').getAttribute('href').catch(() => null)) === '#/progress');
    // XP the claim itself added: the change, less what any achievement unlocked by it paid
    const xpNow = () => page.evaluate(async (k) => {
      const { ACHIEVEMENTS } = await import('/js/features/achievements.js');
      const st = JSON.parse(localStorage.getItem(k));
      return st.xp - ACHIEVEMENTS.filter((a) => (st.achievements || {})[a.id]).reduce((sum, a) => sum + a.xp, 0);
    }, KEY);
    for (const [cls, name, saved, lo, hi] of [['chest', 'the chest', 'chestDay', 10, 50], ['bonus', 'the daily bonus', 'dailyBonusDay', 25, 25], ['challenge', 'the challenge', 'challengeDay', 30, 30]]) {
      const chip = page.locator('.pg-strip-' + cls);
      if (!(await chip.count())) { t.check(`${name} can be claimed on the lobby`, false, 'no button'); continue; }
      const before = await xpNow();
      await watchRewards(page);
      await chip.tap();
      await page.waitForTimeout(100);
      if (cls === 'chest') t.check('the chest opens where its button was', (await page.locator('.pg-strip .pg-chest-fx .lid').count()) === 1);
      const seen = await rewardsSeen(page);
      const pop = (seen.pops[0] || '').trim();
      const paid = Number((pop.match(/^\+(\d+) XP$/) || [])[1]);
      const st = await state(page);
      t.check(`${name}: the XP the pop names is added once`, paid >= lo && paid <= hi && (await xpNow()) - before === paid, JSON.stringify({ pop, added: (await xpNow()) - before }));
      t.check(`${name}: saved as taken today, and the button goes`, st[saved] === today() && !(await chip.isVisible()), JSON.stringify({ day: st[saved] }));
      t.check(`${name}: a toast and the claim sound say so, on the same page with no money moved`, seen.toasts.some((x) => x.includes(`${paid} XP`)) && seen.sound && st.balance === 10000 && (await page.evaluate(() => location.hash)) === '#/', JSON.stringify({ ...seen, balance: st.balance }));
    }
    t.check('the card under it says the chest is opened', ((await page.locator('.pg-chest-card').textContent()) || '').startsWith('Chest opened today'), await page.locator('.pg-chest-card').textContent());
    await page.waitForTimeout(1200);
    t.check('the pop and the chest are gone soon after', (await page.locator('.pg-pop, .pg-chest-fx').count()) === 0);
    t.check('only the weekly link is left', JSON.stringify(await shown()) === JSON.stringify(['Weekly 3 ready']), JSON.stringify(await shown()));

    // by keyboard: the focus stays in the strip, on the next reward, then on the Progress link
    const keys = await t.page();
    await open(keys, t.base, '#/');
    const focused = () => keys.evaluate(() => (document.activeElement.closest('.pg-strip') ? document.activeElement.textContent.trim() : 'outside: ' + document.activeElement.tagName));
    if (await keys.locator('.pg-strip-chest').count()) {
      await keys.locator('.pg-strip-chest').focus();
      await keys.keyboard.press('Enter');
      t.check('after a claim by keyboard the focus is on the next reward', (await focused()) === 'Bonus +25 XP', await focused());
      await keys.keyboard.press('Enter');
      t.check('after the last one it is on the Progress link', (await focused()) === 'Progress', await focused());
    } else t.check('after a claim by keyboard the focus stays in the strip', false, 'no button');

    const done = await t.page({ seed: { chestDay: today(), dailyBonusDay: today(), challengeDay: today(), roundsToday: 12, day: today() } });
    await open(done, t.base, '#/');
    t.check('with everything taken the strip offers nothing', (await done.locator('.pg-strip').count()) === 1 && (await done.locator('.pg-strip .pg-chip:visible').count()) === 0 && !(await done.locator('.pg-strip-claims').isVisible()));
  },

  async stripcalm(t) {
    // No rising "+N XP" with reduced motion, or with "Fewer flashes and shakes"; the claim, its toast and its sound stay.
    for (const [why, seed, media] of [['reduced motion', null, 'reduce'], ['fewer flashes', { settings: { reducedEffects: true } }, 'no-preference']]) {
      const page = await t.page(seed ? { seed } : {});
      await page.emulateMedia({ reducedMotion: media });
      await open(page, t.base, '#/');
      if (!(await page.locator('.pg-strip-chest').count())) { t.check(`with ${why} the chest is claimed with no pop`, false, 'no button'); continue; }
      await watchRewards(page);
      await page.locator('.pg-strip-chest').click();
      await page.waitForTimeout(150);
      const got = await rewardsSeen(page);
      t.check(`with ${why} the chest is claimed with no pop and no opening chest`, got.pops.length === 0 && (await page.locator('.pg-chest-fx').count()) === 0 && got.sound && got.toasts.some((x) => /chest held \d+ XP/.test(x)) && (await state(page)).chestDay === today(), JSON.stringify(got));
    }
  },

  async compactcard(t) {
    // The card is a short summary: header and bar, what to do, three counts, the next goal, and the rest behind "More".
    const page = await t.page({ seed: { xp: 130, lastGame: 'whack', stats: { days: 12 }, achievements: { 'first-round': 1700000000000, 'whack-30': 1700000100000 }, arcade: { best: { whack: 140 }, plays: 3, counts: { whack: 3 } } } });
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, t.base, '#/');
    const h = () => page.locator('.pg-card').evaluate((e) => Math.round(e.getBoundingClientRect().height));
    t.check('at 390 a returning player\'s card is 380 px tall or less', (await h()) <= 380, `${await h()} px`);
    const more = page.locator('.pg-card details.pg-more');
    t.check('the other lines wait behind "More", closed', (await more.count()) === 1 && !(await more.evaluate((e) => e.open)) && !(await page.locator('.pg-chest-card').isVisible()));
    t.check('the Continue button keeps the game\'s name on one line', (await page.locator('.pg-continue .pg-nowrap').evaluate((e) => e.getClientRects().length).catch(() => 0)) === 1);
    if (await more.count()) {
      await page.locator('.pg-more summary').click();
      const lines = ['.pg-chest-card', '.pg-most', '.pg-latest'];
      const open_ = await Promise.all(lines.map((c) => page.locator(c).isVisible()));
      t.check('"More" shows the chest, most played and latest lines', open_.every(Boolean), JSON.stringify(open_));
    }
    for (const [width, height] of [[320, 568], [390, 844]]) {
      const fresh = await t.page();
      await fresh.setViewportSize({ width, height });
      await open(fresh, t.base, '#/');
      if (await fresh.locator('.pg-more summary').count()) await fresh.locator('.pg-more summary').click();
      const text = await fresh.locator('.pg-card').innerText();
      t.check(`at ${width} a new player's card, opened, shows no empty count`, !/\+0\b|\b0 (of|days|rounds|XP)\b/.test(text), text.replace(/\n/g, ' | '));
      t.check(`at ${width} it says what there is to earn`, /\d+ achievements to earn/.test(text), text.replace(/\n/g, ' | '));
    }
  },

  async weekglance(t) {
    // The line on the Progress page shows this week's counters; a new week shows zeros.
    const W = await weekly();
    const page2 = await t.page({ seed: { week: { start: W.weekStart(), rounds: 12, payouts: 4, wagered: 340000, claimed: [] } } });
    await open(page2, t.base, '#/progress');
    const line = ((await page2.locator('.pg-week-line').textContent()) || '');
    t.check('this week shows its rounds, wagered and payouts', /This week so far: 12 table rounds, .*3,400\.00 wagered, 4 rounds won\./.test(line), line);
    const page3 = await t.page({ seed: { week: { start: W.weekStart(new Date(Date.now() - 8 * 864e5)), rounds: 12, payouts: 4, wagered: 340000, claimed: [] } } });
    await open(page3, t.base, '#/progress');
    const fresh = ((await page3.locator('.pg-week-line').textContent()) || '');
    t.check('a new week shows zeros', /0 table rounds, .*0\.00 wagered, 0 rounds won\./.test(fresh), fresh);
    // Only a round that pays more than it took counts, so the challenges and this line say rounds won, not payouts.
    const one = await t.page({ seed: { week: { start: W.weekStart(), rounds: 3, payouts: 1, wagered: 300, claimed: [] } } });
    await open(one, t.base, '#/progress');
    const single = (await one.locator('.pg-week-line').textContent()) || '';
    t.check('one win reads "1 round won"', / 1 round won\./.test(single), single);
    const wins = W.WEEKLY_POOL.filter((c) => c.key === 'payouts').map((c) => `${c.id}: ${c.text}`);
    t.check('the win challenges ask for rounds won', wins.join() === 'payouts5: Win 5 rounds,payouts15: Win 15 rounds', wins.join());
  },

  async chestkeeper(t) {
    // Opening ten chests unlocks Chest keeper; nine does not. The count is lifetime, so it survives a reset.
    const ten = await t.page({ seed: { stats: { chests: 10 } } });
    await open(ten, t.base, '#/');
    t.check('ten chests unlock Chest keeper', !!((await state(ten))?.achievements || {})['chests-10']);
    const nine = await t.page({ seed: { stats: { chests: 9 } } });
    await open(nine, t.base, '#/');
    t.check('nine chests do not', !((await state(nine))?.achievements || {})['chests-10']);
  },

  async leveltoast(t) {
    // 24 XP, then one round crosses into level 2: one toast, and a reload does not repeat it.
    const page = await t.page({ seed: { xp: 24 } });
    await open(page, t.base, '#/dice');
    await page.locator('.chip.c500').first().click({ timeout: 5000 }).catch(() => {});
    await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
    const seen = await toastsFor(page, 4000);
    const levelToasts = seen.filter((x) => /^Level 2 · Newcomer\. \d+ XP to level 3\.$/.test(x));
    t.check('crossing into level 2 shows one level-up toast', levelToasts.length === 1, JSON.stringify(seen));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    const again = await toastsFor(page, 1500);
    t.check('a reload does not repeat it', again.every((x) => !/^Level \d/.test(x)), JSON.stringify(again));
  },

  async toaststack(t) {
    // Toasts that arrive together stack in one column: none covers another, also after an older one has gone.
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const page = await t.page({ seed: { xp: 24 } });
      await page.setViewportSize({ width, height });
      await open(page, t.base, '#/dice');
      await page.locator('.chip.c500').first().click({ timeout: 5000 }).catch(() => {});
      // every pop-up is noted as it comes and goes, from before the roll: looking afterwards can miss them on a busy machine.
      // The two are measured 300 ms after they are first up together, while both still are.
      await page.evaluate(() => {
        window.__popups = [];
        window.__round = null;
        let measuring = false;
        const t0 = performance.now();
        const note = (sign, n) => { if (n.classList?.contains('toast')) window.__popups.push(`${sign}${Math.round(performance.now() - t0)} ${n.textContent.slice(0, 20)}`); };
        new MutationObserver((muts) => {
          for (const m of muts) { m.addedNodes.forEach((n) => note('+', n)); m.removedNodes.forEach((n) => note('-', n)); }
          if (measuring || window.__round || document.querySelectorAll('.toast').length < 2) return;
          measuring = true;
          setTimeout(() => {
            const list = [...document.querySelectorAll('.toast')].map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent.slice(0, 24), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
            if (list.length >= 2) window.__round = list;
            measuring = false;
          }, 300);
        }).observe(document.body, { childList: true, subtree: true });
      });
      await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
      // the first round with 24 XP brings a level-up and at least one achievement at once
      const round = await page.waitForFunction(() => window.__round, null, { timeout: 20000, polling: 100 }).then((h) => h.jsonValue(), () => []);
      const why = round.length >= 2 ? '' : ` pop-ups: ${await page.evaluate(() => window.__popups.join(' | '))}`;
      t.check(`at ${width}px the toasts of one round do not cover each other`, round.length >= 2 && apart(round), JSON.stringify(round) + why);
      await page.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 8000 }).catch(() => {});
      await page.evaluate(async () => {
        const ui = await import('/js/ui.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        ui.toast('The first toast of a run');
        await wait(600);
        ui.toast('The second toast of a run');
        await wait(2300); // the first has gone by now, the second is still up
        ui.toast('A third, after the first has gone');
      });
      const late = await toastBoxes(page);
      t.check(`at ${width}px a toast that follows a removed one does not cover the one still up`, late.length === 2 && apart(late), JSON.stringify(late));
    }
  },

  async toastclear(t) {
    // After a first round, three toasts at once (the most one round brings) stay off the bet controls, the main button and the header.
    // At 320x568 there is no room for three between the header and the chips, so only the header buttons are asked about there.
    // the five sizes run side by side, mostly waiting; each on its own pages
    await Promise.all([[1280, 800], [844, 390], [390, 844], [320, 568], [768, 1024]].map(async ([width, height]) => {
      for (const [route, main] of [['dice', 'Roll'], ['blackjack', 'Deal'], ['slots', 'SPIN']]) {
        const page = await t.page();
        await page.setViewportSize({ width, height });
        await open(page, t.base, '#/' + route);
        await page.locator('.chip.c500').first().click({ timeout: route === 'slots' ? 500 : 20000 }).catch(() => {});
        await page.locator('button', { hasText: new RegExp('^\\s*' + main + '\\s*$', 'i') }).or(page.locator(route === 'slots' ? '.btn-spin' : '.none')).first().click({ timeout: 20000 });
        await page.waitForTimeout(1200);
        if (route === 'blackjack') { // the hand is over once the player stands (a natural settles by itself): a busy machine
          // deals slowly, so the hand is played until Deal is offered again rather than for a set time
          const offered = () => page.evaluate(() => [...document.querySelectorAll('.bet-line button')].filter((b) => b.offsetParent && !b.disabled).map((b) => b.textContent.trim()));
          let labels = [];
          for (let k = 0; k < 100 && !labels.some((x) => /^Deal$/i.test(x)); k++) {
            const go = labels.find((x) => /^Stand$/i.test(x));
            if (go) await page.locator('.bet-line button', { hasText: go }).first().click({ timeout: 2000 }).catch(() => {});
            await page.waitForTimeout(200);
            labels = await offered();
          }
          t.check(`blackjack at ${width}x${height}: the hand is over before the toasts are asked about`, labels.some((x) => /^Deal$/i.test(x)), JSON.stringify(labels));
          await page.waitForTimeout(600);
        }
        await page.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 8000 }).catch(() => {}); // the round's own have gone
        const hits = await page.evaluate(async () => {
          const ui = await import('/js/ui.js');
          // on a slow machine a late toast of the round itself would make a fourth: the question is about three
          document.querySelectorAll('.toast').forEach((e) => e.remove());
          ui.toast('Level 3 \u00b7 Regular. 40 XP to level 4.');
          ui.toast('Achievement unlocked: First round (+10 XP)');
          ui.toast('Achievement unlocked: Winner (+10 XP)');
          await new Promise((r) => setTimeout(r, 250));
          const toasts = [...document.querySelectorAll('.toast')].map((e) => e.getBoundingClientRect());
          // on a phone Gem Rush's toasts sit under its game head, so the back link and Paytable are asked of that machine too
          const gemPhone = !!document.querySelector('.machine-gem-rush') && innerWidth <= 560;
          const bets = innerHeight > 600 || innerWidth > innerHeight ? ', .chips .chip, .bet-line button, .hud-cell.bet button, .btn-spin' : '';
          const controls = [...document.querySelectorAll('.topbar a, .topbar button' + bets + (gemPhone ? ', .game-head a, .game-head button' : ''))];
          return controls.filter((c) => {
            const r = c.getBoundingClientRect();
            return r.width && toasts.some((a) => a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top);
          }).map((c) => `${(c.getAttribute('aria-label') || c.textContent || c.className).trim().slice(0, 20)} (${document.querySelectorAll('.toast').length} toasts, scrolled ${Math.round(scrollY)})`);
        });
        t.check(`${route} at ${width}x${height}: no toast covers a bet control, the main button or a header button`, hits.length === 0, hits.join(', '));
        await page.context().close();
      }
    }));
  },

  async leveltoastreset(t) {
    // Reset progress from level 5, then climb to level 2 again: the level-up toast shows again.
    const page = await t.page({ seed: { xp: 400 } });
    await open(page, t.base, '#/progress');
    await page.locator('button', { hasText: 'Reset progress' }).first().click();
    await page.locator('.modal button', { hasText: 'Reset progress' }).click();
    await page.waitForTimeout(300);
    await page.locator('button', { hasText: 'Claim 25 XP' }).click();
    const seen = await toastsFor(page, 2500);
    t.check('after a reset, reaching level 2 shows its toast again', seen.some((x) => /^Level 2 · Newcomer\. 75 XP to level 3\.$/.test(x)), JSON.stringify(seen));
  },

  async recentach(t) {
    // main shows the three most recent unlocks, newest first, in a list under RECENT; with none, a line says so.
    const page = await t.page({ seed: { achievements: { 'first-round': 100, 'first-win': 300, 'big-hit': 200, 'time-1h': 50 } } });
    await open(page, t.base, '#/progress');
    const names = await page.locator('.pg-recent-list li strong').allTextContents();
    t.check('the three most recent unlocks, newest first', JSON.stringify(names) === JSON.stringify(['Winner', 'Big hit', 'First round']), JSON.stringify(names));
    const none = await t.page();
    await open(none, t.base, '#/progress');
    t.check('with none, the line says so', /No achievements yet/.test((await none.locator('.pg-recent').textContent()) || ''));
  },

  async achprogress(t) {
    // A locked count-based achievement shows how far it has got; a money goal shows in money; a met goal is unlocked, not a fraction.
    const page = await t.page({ seed: { stats: { rounds: 12, biggestWin: 1500, dailyClaims: 0 } } });
    await open(page, t.base, '#/progress');
    const meta = async (name) => (await page.locator('.pg-ach').filter({ has: page.locator('strong', { hasText: new RegExp('^' + name + '$') }) }).locator('.pg-ach-meta').textContent()) || '';
    const regular = await meta('Regular');
    t.check('a locked count shows its fraction', /12 of 100 rounds/.test(regular), regular);
    const oldHand = await meta('Old hand');
    t.check('large goals are grouped', /12 of 1,000 rounds/.test(oldHand), oldHand);
    const big = await meta('Big hit');
    t.check('a money goal shows in money', /15\.00 of .*50\.00/.test(big), big);
    const nope = await meta('Night shift');
    t.check('time goals show in minutes', /of 600 minutes/.test(nope), nope);
    const rising = await meta('Rising');
    t.check('a level goal reads "level 1 of 5"', /\blevel 1 of 5\b/.test(rising), rising);
    const sampler = await page.locator('.pg-ach').filter({ has: page.locator('strong', { hasText: /^Sampler$/ }) }).textContent();
    t.check('Sampler names its four games', ['Whack-a-Gem', 'Stack Tower', 'Gem Pairs', 'Quick Draw'].every((n) => (sampler || '').includes(n)) && !/all four/.test(sampler || ''), sampler);

    const met = await t.page({ seed: { stats: { rounds: 100 } } });
    await open(met, t.base, '#/progress');
    const regularMet = await met.locator('.pg-ach').filter({ has: met.locator('strong', { hasText: /^Regular$/ }) }).locator('.pg-ach-meta').textContent();
    t.check('a met goal shows as unlocked, not a fraction', /^Unlocked /.test(regularMet || '') && !/ of /.test(regularMet || ''), regularMet);
  },

  async sessionrecap(t) {
    // The lobby card says how much XP this visit has added. A reload starts the count again.
    const page = await t.page({ seed: { xp: 100 } });
    await open(page, t.base, '#/');
    const recap = () => page.locator('.pg-recap').textContent();
    t.check('a fresh visit starts at +0 XP', /This visit: \+0 XP, 0 rounds/.test((await recap()) || ''), await recap());
    const [plain] = await plainGames(1);
    await page.evaluate(async (id) => { const m = await import('/js/store.js'); m.recordArcade(id, 5, 20); }, plain);
    await page.waitForTimeout(150);
    // 20 XP from the play, plus the 15 first-play bonus, since this is the first play of that game.
    t.check('XP earned during the visit shows on the card (20 plus the first-play 15)', /This visit: \+35 XP/.test((await recap()) || ''), await recap());
    t.check('and the mini-game played is counted', /, 1 mini-game$/.test((await recap()) || ''), await recap());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('a reload starts the recap from zero again', /This visit: \+0 XP/.test((await recap()) || ''), await recap());
  },

  async dig(t) {
    // Digs cells in order until the round ends. The game must show every gem by the end (three in all), score 30 for each
    // gem it found, and never take more than twelve digs. The check does not look at where the gems are.
    const page = await t.page();
    await open(page, t.base, '#/dig');
    await start(page);
    for (let i = 0; i < 25; i++) {
      if (await page.locator('.mg-overlay:not([hidden]) h3').count()) break;
      if (await page.locator('.gd-cell').nth(i).isDisabled()) continue;
      await page.locator('.gd-cell').nth(i).click({ force: true }).catch(() => {});
      await page.waitForTimeout(40);
    }
    await finished(page, 6000);
    const text = await overlayText(page);
    const found = await page.locator('.gd-found').count();
    const revealed = await page.locator('.gd-found, .gd-missed').count();
    const dug = await page.locator('.gd-found, .gd-empty').count();
    t.check('every gem is shown at the end: three in all', revealed === 3, `revealed ${revealed}`);
    const m = text.match(/found (\d) of 3 gems in (\d+) digs?: (\d+) points/);
    t.check('30 points for each gem found', !!m && Number(m[1]) === found && Number(m[3]) === found * 30, text);
    t.check('the result names the digs the round took', !!m && Number(m[2]) === dug, `named ${m && m[2]}, dug ${dug}`);
    t.check('no more than twelve digs', dug <= 12 && dug >= found, `dug ${dug}`);
    const st = await state(page);
    t.check('best saved, XP and no token change', st.arcade.best.dig === found * 30 && st.xp > 0 && st.balance === 10000, JSON.stringify({ best: st.arcade.best.dig, found, xp: st.xp, balance: st.balance }));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('best survives a reload', (await page.locator('.mg-best').textContent()) === `${found * 30} of 90`);
  },

  async dailypick(t) {
    // One mini-game is today's pick: playing it adds 10 XP once that day, and the Arcade page names it. The pick is the same
    // for the same day, computed here the same way the game computes it.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pick = pickModule.dailyPickId(today);
    t.check('the pick is the same for the same day and is a mini-game', pickModule.dailyPickId(today) === pick && pickModule.PICK_IDS.includes(pick));
    const other = pickModule.PICK_IDS.find((id) => id !== pick);
    // Two games already played: neither play is a first play (no first-play bonus), and Quick study (five different
    // mini-games) does not unlock and add XP to the numbers checked here. plays stays at 0 so Arcade regular does not either.
    const counts = { [pick]: 1, [other]: 1 };
    const page = await t.page({ seed: { xp: 0, arcade: { best: {}, plays: 0, counts } } });
    await open(page, t.base, '#/arcade');
    const line = (await page.locator('.arcade-pick').textContent()) || '';
    t.check('the Arcade page names today\'s pick', line.includes('Today\'s pick:') && line.includes('+10 XP'), line);
    await open(page, t.base, '#/');
    const card = (await page.locator('a.pg-pick').textContent()) || '';
    const href = await page.locator('a.pg-pick').getAttribute('href');
    t.check('the lobby card names today\'s pick and links to it', card.includes('Today\'s pick:') && card.includes('+10 XP once') && href === '#/' + pick, JSON.stringify({ card, href }));
    const first = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 5, 10); }, pick);
    t.check('playing the pick adds its 10 XP plus the pick bonus', first.pick === 10 && (await state(page)).xp === 20, JSON.stringify({ pick: first.pick, xp: (await state(page)).xp, ach: Object.keys((await state(page)).achievements || {}) }));
    await open(page, t.base, '#/arcade');
    const arcadeLine = (await page.locator('.arcade-pick').textContent()) || '';
    t.check('the Arcade page says the bonus is claimed too', arcadeLine.includes('Bonus claimed today.'), arcadeLine);
    t.check('and how the pick\'s best stands', /Your best is 5: next star at \d+\./.test(arcadeLine), arcadeLine);
    await open(page, t.base, '#/progress');
    const progLine = (await page.locator('.pg-pick-line').textContent()) || '';
    t.check('the Progress page daily block says the bonus is claimed', progLine.includes('Today\'s pick:') && progLine.includes('Bonus claimed today.'), progLine);
    await open(page, t.base, '#/');
    const claimed = (await page.locator('a.pg-pick').textContent()) || '';
    t.check('the lobby card says the bonus is claimed once played', claimed.includes('bonus claimed'), claimed);
    const again = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 5, 10); }, pick);
    t.check('the pick bonus is once a day', again.pick === 0 && (await state(page)).xp === 30);
    const notPick = await page.evaluate(async (id) => { const m = await import('/js/store.js'); return m.recordArcade(id, 5, 10); }, other);
    t.check('another game gets no pick bonus', notPick.pick === 0 && (await state(page)).xp === 40);
  },

  async tilebest(t) {
    // A mini-game's lobby tile shows its best score on a second line. A mini-game with no best, and a table game, show nothing extra.
    const page = await t.page({ seed: { arcade: { best: { whack: 42 }, plays: 1, counts: { whack: 1 } } } });
    await open(page, t.base, '#/');
    const line = page.locator('a.tile[href="#/whack"] .tile-best');
    t.check('the whack tile shows its best on the tile', (await line.count()) === 1 && (await line.textContent()) === 'Best 42', (await line.count()) ? await line.textContent() : 'no line');
    t.check('a mini-game with no best shows no line', (await page.locator('a.tile[href="#/stack"] .tile-best').count()) === 0);
    t.check('a table game shows no line', (await page.locator('a.tile[href="#/dice"] .tile-best').count()) === 0);
    // The best sits on the picture and must not change the text under it. Same game, same blurb, with and without a best.
    const infoHeight = async (p) => p.evaluate(() => document.querySelector('a.tile[href="#/whack"] .tile-info').getBoundingClientRect().height);
    const plain = await t.page();
    await open(plain, t.base, '#/');
    const withBest = await infoHeight(page);
    const without = await infoHeight(plain);
    t.check('the text under a tile with a best is the same height as the same tile with none', Math.abs(withBest - without) < 1, JSON.stringify({ withBest, without }));
    const inside = await page.evaluate(() => {
      const r = (el) => el.getBoundingClientRect();
      const w = document.querySelector('a.tile[href="#/whack"]');
      const pill = r(w.querySelector('.tile-best'));
      const frame = r(w.querySelector('.tile-frame'));
      return pill.left >= frame.left && pill.right <= frame.right && pill.top >= frame.top && pill.bottom <= frame.bottom;
    });
    t.check('the best pill sits inside the picture', inside);
  },

  async arcadetotals(t) {
    // The Arcade page's totals line: every play, and the best score among the games that score points (stack is left out).
    const page = await t.page({ seed: { arcade: { best: { whack: 300, stack: 40 }, plays: 6, counts: { whack: 4, stack: 2 } } } });
    await open(page, t.base, '#/arcade');
    const line = (await page.locator('.arcade-totals').textContent()) || '';
    t.check('the totals show the plays and the best points, not slabs', line === '6 plays · best 300 points', line);
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    const none = (await fresh.locator('.arcade-totals').textContent()) || '';
    t.check('with no plays the totals say so', none === 'No plays yet. Pick any card and have a go.', none);
    const firstsSeeded = (await page.locator('.arcade-firsts').textContent()) || '';
    t.check('the first plays left: seven untried games, 15 XP each', firstsSeeded === '7 first plays left: 15 XP each.', firstsSeeded);
    const firstsNone = (await fresh.locator('.arcade-firsts').textContent()) || '';
    t.check('a new player has nine first plays left', firstsNone === '9 first plays left: 15 XP each.', firstsNone);
  },

  async arcadeach(t) {
    // Three mini-game achievements at their goal: High Striker 140 (Dead center), Lockpick 80 (Safecracker), Quick Draw 350, a
    // 250 ms average (Lightning). One point short does not unlock.
    const at = await t.page({ seed: { arcade: { best: { strike: 140, lockpick: 80, reaction: 350 }, plays: 3, counts: { strike: 1, lockpick: 1, reaction: 1 } } } });
    await open(at, t.base, '#/');
    const got = (await state(at)).achievements || {};
    t.check('140 in High Striker unlocks Dead center', !!got['strike-150'], JSON.stringify(Object.keys(got)));
    t.check('three guesses in Lockpick unlock Safecracker', !!got['lockpick-80'], JSON.stringify(Object.keys(got)));
    t.check('350 in Quick Draw unlocks Lightning', !!got['reaction-500'], JSON.stringify(Object.keys(got)));
    const short = await t.page({ seed: { arcade: { best: { strike: 139, lockpick: 70, reaction: 349 }, plays: 3, counts: { strike: 1, lockpick: 1, reaction: 1 } } } });
    await open(short, t.base, '#/');
    const not = (await state(short)).achievements || {};
    t.check('one point short unlocks none of them', !not['strike-150'] && !not['lockpick-80'] && !not['reaction-500'], JSON.stringify(Object.keys(not)));
    await open(short, t.base, '#/progress');
    const text = (await short.locator('.pg-achs').textContent()) || '';
    t.check('the Progress page shows the fractions for Dead center and Lightning', text.includes('139 of 140 points') && text.includes('349 of 350 points'), text.slice(0, 120));
  },

  async pickregular(t) {
    // The daily pick bonus counts its days in stats.picks. Seven days unlock Pick regular; six show "6 of 7 days".
    const page = await t.page({ seed: { xp: 0, arcade: { best: {}, plays: 0, counts: {} }, stats: { picks: 6 } } });
    await open(page, t.base, '#/progress');
    const st = await state(page);
    t.check('six pick days do not unlock Pick regular, and the page shows the fraction', !(st.achievements || {})['pick-7'] && ((await page.locator('.pg-achs').textContent()) || '').includes('6 of 7 days'));
    const claimedText = (await page.locator('.pg-picks-claimed').textContent()) || '';
    t.check('the Progress page says how many picks were claimed', claimedText === '6 picks claimed.', claimedText);
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pick = pickModule.dailyPickId(today);
    await page.evaluate(async (id) => { const m = await import('/js/store.js'); m.recordArcade(id, 5, 10); }, pick);
    const after = await state(page);
    t.check('the seventh pick day unlocks it', after.stats.picks === 7 && !!(after.achievements || {})['pick-7'], JSON.stringify({ picks: after.stats.picks, ach: Object.keys(after.achievements || {}) }));
  },

  async chestrange(t) {
    // The lobby card says what today's chest can pay, from the store's own limits, and whether it is still waiting.
    const page = await t.page();
    await open(page, t.base, '#/');
    const waiting = (await page.locator('.pg-chest-card').textContent()) || '';
    t.check('a waiting chest shows its range on the card', waiting === 'Chest waiting: 10 to 50 XP', waiting);
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const done = await t.page({ seed: { chestDay: localToday } });
    await open(done, t.base, '#/');
    const opened = (await done.locator('.pg-chest-card').textContent()) || '';
    t.check('an opened chest still shows the range', opened === 'Chest opened today (10 to 50 XP)', opened);
  },

  async suggestedrow(t) {
    // The row for the "Try next" game is marked; no other row is. Seeded whack played twice, so the least played is Stack Tower.
    const page = await t.page({ seed: { arcade: { best: { whack: 42 }, plays: 2, counts: { whack: 2 } } } });
    await open(page, t.base, '#/arcade');
    const marked = await page.locator('.arcade-page tr.arcade-suggested').evaluateAll((rows) => rows.map((r) => r.dataset.id));
    t.check('only the try-next game row is marked', JSON.stringify(marked) === JSON.stringify(['stack']), JSON.stringify(marked));
    const next = (await page.locator('.arcade-next a').textContent()) || '';
    t.check('the marked row is the game the page suggests', next === 'Stack Tower', next);
  },

  async lockedonly(t) {
    // The Progress page's "Locked only" box hides the unlocked achievements in place. One unlocked: all but one row shows with it on.
    const page = await t.page({ seed: { achievements: { 'first-round': 1700000000000 } } });
    await open(page, t.base, '#/progress');
    const all = await page.locator('.pg-achs li.pg-ach').count();
    const shown = () => page.locator('.pg-achs li.pg-ach:not([hidden])').count();
    t.check('with the box off every achievement shows', (await shown()) === all, `${await shown()} of ${all}`);
    await page.locator('.pg-locked-box').check();
    t.check('with the box on, one unlocked leaves the others', (await shown()) === all - 1, `${await shown()} of ${all}`);
    await page.locator('.pg-locked-box').uncheck();
    t.check('unticking brings every row back', (await shown()) === all, `${await shown()} of ${all}`);
  },

  async perfectach(t) {
    // Perfect Gem Echo (204) and perfect Gem Dig (90) each unlock; one point short of either does not.
    const at = await t.page({ seed: { arcade: { best: { echo: 204, dig: 90 }, plays: 2, counts: { echo: 1, dig: 1 } } } });
    await open(at, t.base, '#/');
    const got = (await state(at)).achievements || {};
    t.check('a perfect Gem Echo unlocks Perfect memory', !!got['echo-204'], JSON.stringify(Object.keys(got)));
    t.check('a perfect Gem Dig unlocks Gem finder', !!got['dig-90'], JSON.stringify(Object.keys(got)));
    const short = await t.page({ seed: { arcade: { best: { echo: 200, dig: 60 }, plays: 2, counts: { echo: 1, dig: 1 } } } });
    await open(short, t.base, '#/progress');
    const not = (await state(short)).achievements || {};
    t.check('short of perfect, neither unlocks', !not['echo-204'] && !not['dig-90'], JSON.stringify(Object.keys(not)));
    const text = (await short.locator('.pg-achs').textContent()) || '';
    t.check('the Progress page shows the fractions', text.includes('200 of 204 points') && text.includes('60 of 90 points'), text.slice(0, 200));
  },

  async arcadecontinue(t) {
    // The Arcade page links to the mini-game played last, with its best, the same as the lobby card does.
    const page = await t.page({ seed: { lastGame: 'dig', arcade: { best: { dig: 90 }, plays: 1, counts: { dig: 1 } } } });
    await open(page, t.base, '#/arcade');
    const link = page.locator('.arcade-continue a');
    t.check('the Arcade page names the last game and its best', ((await link.textContent()) || '').trim() === 'Continue: Gem Dig · best 90', await link.textContent());
    t.check('the link goes to that game', (await link.getAttribute('href')) === '#/dig');
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    t.check('before any play there is no Continue line', (await fresh.locator('.arcade-continue').count()) === 0);
  },

  async arcadeachs(t) {
    // The Arcade page says how many achievements are unlocked, and the line links to the Progress page.
    const page = await t.page({ seed: { achievements: { 'first-round': 1700000000000, 'first-win': 1700000000000, 'big-hit': 1700000000000 } } });
    await open(page, t.base, '#/arcade');
    const link = page.locator('.arcade-achs a');
    const text = ((await link.textContent()) || '').trim();
    t.check('three unlocks show as "3 of N achievements"', /^3 of \d+ achievements$/.test(text) && Number(text.match(/of (\d+)/)[1]) >= 26, text);
    t.check('the line links to the Progress page', (await link.getAttribute('href')) === '#/progress');
    await link.click();
    await page.waitForTimeout(300);
    t.check('following it opens the Progress page', (await page.locator('.pg-achs').count()) === 1);
  },

  async lockpickguesses(t) {
    // A Lockpick best shows the guesses behind it: a score is (11 - guesses) x 10, so 80 is three guesses.
    const page = await t.page({ seed: { arcade: { best: { lockpick: 80, whack: 42 }, plays: 2, counts: { lockpick: 1, whack: 1 } } } });
    await open(page, t.base, '#/arcade');
    const cell = (id) => page.locator(`.arcade-page tr[data-id="${id}"] td.num > span`).first().textContent();
    t.check('the Lockpick best shows its guesses', ((await cell('lockpick')) || '').trim() === '80 points (3 guesses)', await cell('lockpick'));
    t.check('other games keep the plain best', ((await cell('whack')) || '').trim() === '42 points', await cell('whack'));
    t.check('an unplayed game still says so', ((await cell('dig')) || '').trim() === 'Not played', await cell('dig'));
  },

  async reactionms(t) {
    // Quick Draw's score is 600 minus the average in milliseconds, so the table reads a best as its average: 515 is about 85 ms.
    const page = await t.page({ seed: { arcade: { best: { reaction: 515 }, plays: 1, counts: { reaction: 1 } } } });
    await open(page, t.base, '#/arcade');
    const cell = ((await page.locator('.arcade-page tr[data-id="reaction"] td.num > span').first().textContent()) || '').trim();
    t.check('the Quick Draw best reads as points and about its average', cell === '515 points (about 85 ms)', cell);
  },

  async pickrow(t) {
    // The Arcade table tags today's pick with a "Today's pick" tag in its game cell; no other row has one.
    const page = await t.page();
    await open(page, t.base, '#/arcade');
    const tagged = await page.locator('.arcade-page .arcade-pick-tag').evaluateAll((els) => els.map((e) => e.closest('tr').dataset.id));
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    t.check('only today\'s pick row carries the tag', JSON.stringify(tagged) === JSON.stringify([pickModule.dailyPickId(today)]), JSON.stringify(tagged));
  },

  async blurbwrapdesktop(t) {
    // At desktop width every mini-game's lobby blurb fits the two lines its tile reserves, so no tile grows a third line.
    const MINI = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const page = await t.page();
    await open(page, t.base, '#/');
    const rows = await page.evaluate((ids) => ids.map((id) => {
      const e = document.querySelector(`a.tile[href="#/${id}"] .tile-blurb`);
      return { id, height: Math.round(e.getBoundingClientRect().height), line: parseFloat(getComputedStyle(e).lineHeight) };
    }), MINI);
    const tall = rows.filter((r) => r.height > r.line * 2 + 1);
    t.check('every mini-game blurb fits two lines at desktop width', tall.length === 0, JSON.stringify(tall.length ? tall : rows.map((r) => r.height)));
  },

  async achievements3(t) {
    // Weekly sweep (three weekly challenges claimed this week), Flawless pairs (Gem Pairs 108) and Lucky day (chest and pick on one day).
    const W = await weekly();
    const start = W.weekStart();
    const two = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: [], claimed: ['rounds25', 'payouts5'] } } });
    await open(two, t.base, '#/progress');
    t.check('two weekly claims do not unlock Weekly sweep', !((await state(two)).achievements || {})['weekly-3']);
    t.check('the Progress page shows 2 of 3 challenges', ((await two.locator('.pg-achs').textContent()) || '').includes('2 of 3 challenges'));
    const three = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: [], claimed: ['rounds25', 'payouts5', 'arcade5'] } } });
    await open(three, t.base, '#/');
    t.check('three weekly claims in one week unlock Weekly sweep', !!((await state(three)).achievements || {})['weekly-3']);
    const memOk = await t.page({ seed: { arcade: { best: { memory: 108 }, plays: 1, counts: { memory: 1 } } } });
    await open(memOk, t.base, '#/');
    t.check('108 in Gem Pairs (11 attempts) unlocks Flawless pairs', !!((await state(memOk)).achievements || {})['memory-120']);
    const memShort = await t.page({ seed: { arcade: { best: { memory: 104 }, plays: 1, counts: { memory: 1 } } } });
    await open(memShort, t.base, '#/progress');
    const memState = await state(memShort);
    t.check('104 in Gem Pairs does not, and shows 104 of 108 points', !(memState.achievements || {})['memory-120'] && ((await memShort.locator('.pg-achs').textContent()) || '').includes('104 of 108 points'));
    const sameDay = await t.page({ seed: { chestDay: '2026-01-05', pickDay: '2026-01-05' } });
    await open(sameDay, t.base, '#/');
    t.check('a chest and a pick on the same day unlock Lucky day', !!((await state(sameDay)).achievements || {})['lucky-day']);
    const otherDay = await t.page({ seed: { chestDay: '2026-01-05', pickDay: '2026-01-06' } });
    await open(otherDay, t.base, '#/');
    t.check('a chest and a pick on different days do not', !((await state(otherDay)).achievements || {})['lucky-day']);
  },

  async achgroups(t) {
    // The Progress page counts achievements by group: three seeded Arcade unlocks show "Arcade 3 of 15" and the rest show their own counts.
    const page = await t.page({ seed: { achievements: { 'whack-30': 1700000000000, 'stack-10': 1700000000000, 'catch-150': 1700000000000 } } });
    await open(page, t.base, '#/progress');
    const line = ((await page.locator('.pg-ach-groups').textContent()) || '').trim();
    t.check('three Arcade unlocks show "Arcade 3 of 15"', line.includes('Arcade 3 of 15'), line);
    t.check('the other groups show none, Floor out of 13', line.includes('Floor 0 of 13') && line.includes('Daily 0 of 6') && line.includes('Weekly 0 of 1') && !line.includes('Other'), line);
  },

  async picktile(t) {
    // Only today's pick tile carries the "Today's pick" pill, on its picture, and the pill sits inside the picture.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pick = pickModule.dailyPickId(today);
    const page = await t.page();
    await open(page, t.base, '#/');
    const tagged = await page.locator('a.tile .tile-pick').evaluateAll((els) => els.map((e) => e.closest('a.tile').getAttribute('href')));
    t.check('only today\'s pick tile carries the pill', JSON.stringify(tagged) === JSON.stringify([`#/${pick}`]), JSON.stringify(tagged));
    const inside = await page.evaluate((id) => {
      const tile = document.querySelector(`a.tile[href="#/${id}"]`);
      const pill = tile.querySelector('.tile-pick').getBoundingClientRect();
      const frame = tile.querySelector('.tile-frame').getBoundingClientRect();
      return pill.left >= frame.left && pill.right <= frame.right && pill.top >= frame.top && pill.bottom <= frame.bottom;
    }, pick);
    t.check('the pill sits inside the picture', inside);
  },

  async weekplayed(t) {
    // The Arcade week row names the mini-games played this week. The row only shows in weeks when Arcade week is one of the three,
    // so the clock is set to the first week in the next twelve that has it.
    const W = await weekly();
    let when = null;
    for (let i = 0; i < 12 && !when; i++) {
      const d = new Date();
      d.setDate(d.getDate() + 7 * i);
      if (W.challengesFor(W.weekStart(d)).some((c) => c.id === 'arcade5')) when = d;
    }
    t.check('a week in the next twelve has Arcade week to test with', !!when);
    if (!when) return;
    const start = W.weekStart(when);
    const page = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: ['whack', 'stack', 'memory', 'reaction'], claimed: [] } } });
    await page.clock.setFixedTime(when);
    await open(page, t.base, '#/progress');
    const text = ((await page.locator('.pg-weekly-row[data-id="arcade5"] .pg-week-played').textContent()) || '').trim();
    t.check('the Arcade week row names the four games played', text === 'Played: Whack-a-Gem, Stack Tower, Gem Pairs, Quick Draw', text);
  },

  async arcadepicks(t) {
    // The Arcade page gives the lifetime count of daily picks claimed, as the Progress page does.
    const page = await t.page({ seed: { stats: { picks: 6 } } });
    await open(page, t.base, '#/arcade');
    const text = ((await page.locator('.arcade-picks').textContent()) || '').trim();
    t.check('six picks claimed shows "6 picks claimed."', text === '6 picks claimed.', text);
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    t.check('with none the line says 0 picks claimed.', ((await fresh.locator('.arcade-picks').textContent()) || '').trim() === '0 picks claimed.');
  },

  async unlockedonly(t) {
    // The Unlocked only box hides the locked rows in place; ticking it unticks Locked only.
    const page = await t.page({ seed: { achievements: { 'first-round': 1700000000000 } } });
    await open(page, t.base, '#/progress');
    const all = await page.locator('.pg-achs li.pg-ach').count();
    const shown = () => page.locator('.pg-achs li.pg-ach:not([hidden])').count();
    await page.locator('.pg-unlocked-box').check();
    t.check('with Unlocked only on, just the one unlocked row shows', (await shown()) === 1, `${await shown()} of ${all}`);
    await page.locator('.pg-locked-box').check();
    t.check('ticking Locked only unticks Unlocked only, so the locked rows show', !(await page.locator('.pg-unlocked-box').isChecked()) && (await shown()) === all - 1, `${await shown()} of ${all}`);
    await page.locator('.pg-locked-box').uncheck();
    t.check('unticking both brings every row back', (await shown()) === all, `${await shown()} of ${all}`);
  },

  async nextfraction(t) {
    // The lobby card's Next line gives the fraction for a count of several steps, and none for a single step: a new
    // player's next is First round, which says itself; with the two first ones unlocked, Big hit shows money so far.
    const page = await t.page();
    await open(page, t.base, '#/');
    const text = ((await page.locator('.pg-next').textContent()) || '').trim();
    t.check('a one-step goal has no fraction: "Next: First round. Play your first round."', text === 'Next: First round. Play your first round.', text);
    const later = await t.page({ seed: { achievements: { 'first-round': 1, 'first-win': 2 }, stats: { rounds: 3, won: 900, biggestWin: 900 } } });
    await open(later, t.base, '#/');
    const big = ((await later.locator('.pg-next').textContent()) || '').trim();
    t.check('a count of several steps shows its fraction', big === 'Next: Big hit. Win ₿50.00 or more in one round. ₿9.00 of ₿50.00.', big);
  },

  async digtable(t) {
    // Gem Dig scores 30 a gem, so the table says how many: 60 is two of three gems, 90 is all three.
    const cell = async (page) => ((await page.locator('.arcade-page tr[data-id="dig"] td.num > span').first().textContent()) || '').trim();
    const two = await t.page({ seed: { arcade: { best: { dig: 60 }, plays: 1, counts: { dig: 1 } } } });
    await open(two, t.base, '#/arcade');
    t.check('a Gem Dig best of 60 reads as two of three gems', (await cell(two)) === '60 points (2 of 3 gems)', await cell(two));
    const three = await t.page({ seed: { arcade: { best: { dig: 90 }, plays: 1, counts: { dig: 1 } } } });
    await open(three, t.base, '#/arcade');
    t.check('a Gem Dig best of 90 reads as three of three gems', (await cell(three)) === '90 points (3 of 3 gems)', await cell(three));
    const none = await t.page();
    await open(none, t.base, '#/arcade');
    t.check('an unplayed Gem Dig still says Not played', (await cell(none)) === 'Not played', await cell(none));
  },

  async pickpillstate(t) {
    // The pick pill says its XP until the day's bonus is in, then "claimed"; at phone width it does not cover the badge.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pick = pickModule.dailyPickId(today);
    const fresh = await t.page({ phone: true });
    await open(fresh, t.base, '#/');
    const pill = () => fresh.evaluate((id) => document.querySelector(`a.tile[href="#/${id}"] .tile-pick`).textContent, pick);
    t.check('the pill says its XP before the bonus is in', ((await pill()) || '') === "Today's pick · +10 XP", await pill());
    const overlap = await fresh.evaluate((id) => {
      const tile = document.querySelector(`a.tile[href="#/${id}"]`);
      const b = tile.querySelector('.badge').getBoundingClientRect();
      const p = tile.querySelector('.tile-pick').getBoundingClientRect();
      return p.left < b.right && b.left < p.right && p.top < b.bottom && b.top < p.bottom;
    }, pick);
    t.check('at phone width the pill does not cover the badge', !overlap);
    const played = await t.page({ seed: { pickDay: today } });
    await open(played, t.base, '#/');
    t.check('after the bonus the pill says claimed', ((await played.evaluate((id) => document.querySelector(`a.tile[href="#/${id}"] .tile-pick`).textContent, pick)) || '') === "Today's pick · claimed");
  },

  async progressnotes(t) {
    // The Progress page's bests use the Arcade table's notes: Lockpick's guesses, Gem Dig's gems, Quick Draw's milliseconds.
    const page = await t.page({ seed: { arcade: { best: { lockpick: 80, dig: 60, reaction: 300 }, plays: 3, counts: { lockpick: 1, dig: 1, reaction: 1 } } } });
    await open(page, t.base, '#/progress');
    const texts = await page.locator('.pg-bests tr').evaluateAll((rows) => rows.map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
    const has = (s) => texts.some((r) => r.includes(s));
    t.check('Lockpick 80 shows its guesses on the Progress page', has('80 points (3 guesses)'), JSON.stringify(texts));
    t.check('Gem Dig 60 shows its gems on the Progress page', has('60 points (2 of 3 gems)'), JSON.stringify(texts));
    t.check('Quick Draw 300 shows its milliseconds on the Progress page', has('300 points (about 300 ms)'), JSON.stringify(texts));
  },

  async arcadenext(t) {
    // The Arcade page names the next arcade achievement with its fraction. A new player's is Arcade regular (0 of 10 games);
    // with ten plays that one is done, so the next is Quick hands (0 of 30 points).
    const fresh = await t.page();
    await open(fresh, t.base, '#/arcade');
    const line = async (p) => ((await p.locator('.arcade-next-ach').textContent()) || '').trim();
    t.check('a new player is pointed at Arcade regular, 0 of 10 games', (await line(fresh)) === 'Next in the arcade: Arcade regular, 0 of 10 games.', await line(fresh));
    const played = await t.page({ seed: { arcade: { best: {}, plays: 10, counts: {} } } });
    await open(played, t.base, '#/arcade');
    t.check('ten plays move it on to Quick hands, 0 of 30 points', (await line(played)) === 'Next in the arcade: Quick hands, 0 of 30 points.', await line(played));
  },

  async tablelinks(t) {
    // The Progress page's tables name each game with a link to it: Your games (table games) and the arcade bests.
    const page = await t.page({ seed: { games: { dice: { rounds: 5, wagered: 1000, won: 500, biggest: 300 } }, arcade: { best: { whack: 42 }, plays: 1, counts: { whack: 1 } } } });
    await open(page, t.base, '#/progress');
    const diceHref = await page.locator('.pg-games tbody a').first().getAttribute('href');
    t.check('the Your games row for dice links to it', diceHref === '#/dice', String(diceHref));
    const whackHref = await page.locator('.pg-bests tbody a', { hasText: 'Whack-a-Gem' }).first().getAttribute('href');
    t.check('the arcade bests row for Whack-a-Gem links to it', whackHref === '#/whack', String(whackHref));
  },

  async newbestmargin(t) {
    // A new best names the margin over the old one. recordArcade returns the old best; the heading helper adds the difference.
    const page = await t.page({ seed: { arcade: { best: { whack: 40 }, plays: 1, counts: { whack: 1 } } } });
    await open(page, t.base, '#/');
    const r = await page.evaluate(async () => { const m = await import('/js/store.js'); return m.recordArcade('whack', 52, 10); });
    t.check('recordArcade returns the old best', r.previous === 40 && r.newBest === true, JSON.stringify({ previous: r.previous, newBest: r.newBest }));
    const heading = await page.evaluate(async (res) => { const f = await import('/js/minigames/frame.js'); return f.newBestHeading(res, 52); }, r);
    t.check('the heading names the margin: "New best, +12"', heading === 'New best, +12', heading);
  },

  async weekxpcard(t) {
    // The lobby card says how much XP this week's claimed challenges have paid: two claims of 40 and 40 make +80; a new week +0.
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, games: [], claimed: ['rounds25', 'payouts5'] } } });
    await open(page, t.base, '#/');
    const line = async (p) => ((await p.locator('.pg-week-xp').textContent()) || '').trim();
    t.check('two claims this week show +80 XP on the card', (await line(page)) === 'This week: +80 XP from challenges.', await line(page));
    const fresh = await t.page({ seed: { week: { start: W.weekStart(new Date(Date.now() - 8 * 864e5)), rounds: 0, payouts: 0, wagered: 0, games: [], claimed: ['rounds25'] } } });
    await open(fresh, t.base, '#/');
    t.check('a new week shows +0 XP', (await line(fresh)) === 'This week: +0 XP from challenges.', await line(fresh));
  },

  async chestweek(t) {
    // Chest week: five daily chests this week. Five unlock it; four show "4 of 5 chests" on the Progress page.
    const W = await weekly();
    const start = W.weekStart();
    const five = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: [], claimed: [], chests: 5 } } });
    await open(five, t.base, '#/');
    t.check('five chests this week unlock Chest week', !!((await state(five)).achievements || {})['chest-week']);
    const four = await t.page({ seed: { week: { start, rounds: 0, payouts: 0, wagered: 0, games: [], claimed: [], chests: 4 } } });
    await open(four, t.base, '#/progress');
    t.check('four chests do not, and the page shows 4 of 5 chests', !((await state(four)).achievements || {})['chest-week'] && ((await four.locator('.pg-achs').textContent()) || '').includes('4 of 5 chests'));
  },

  async arcadegroup(t) {
    // The Arcade page gives the arcade achievements' count, the same count as the Progress page's Arcade group.
    const page = await t.page({ seed: { achievements: { 'whack-30': 1700000000000, 'stack-10': 1700000000000, 'catch-150': 1700000000000 } } });
    await open(page, t.base, '#/arcade');
    const text = ((await page.locator('.arcade-group').textContent()) || '').trim();
    t.check('three arcade unlocks show "Arcade 3 of 15 achievements."', text === 'Arcade 3 of 15 achievements.', text);
  },

  async chestcardweek(t) {
    // The lobby card's chest line adds this week's count once there is one: "Chest waiting: 10 to 50 XP · 3 this week".
    const W = await weekly();
    const page = await t.page({ seed: { week: { start: W.weekStart(), rounds: 0, payouts: 0, wagered: 0, games: [], claimed: [], chests: 3 } } });
    await open(page, t.base, '#/');
    const line = ((await page.locator('.pg-chest-card').textContent()) || '').trim();
    t.check('three chests this week show on the card', line === 'Chest waiting: 10 to 50 XP · 3 this week', line);
    const none = await t.page();
    await open(none, t.base, '#/');
    t.check('no chests this week adds no count', ((await none.locator('.pg-chest-card').textContent()) || '').trim() === 'Chest waiting: 10 to 50 XP');
  },

  async gpattempts(t) {
    // The Gem Pairs board shows the attempts so far: one wrong pair turned over is "1 attempt".
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await start(page);
    const srcs = await page.locator('.gp-card .gp-front img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src')));
    const other = srcs.findIndex((s) => s !== srcs[0]);
    t.check('the board has a card that differs from the first', other > 0, JSON.stringify(srcs.slice(0, 4)));
    const cards = page.locator('.gp-card');
    await cards.nth(0).click();
    await cards.nth(other).click();
    await page.waitForTimeout(1200);
    t.check('one wrong pair shows "1 attempt" in the Time stat', ((await page.locator('.mg-time').textContent()) || '').trim() === '1', await page.locator('.mg-time').textContent());
    t.check('the board has no extra attempts line', (await page.locator('.gp-attempts').count()) === 0);
    t.check('the Score stat names the top: 120 of 120 at the start', ((await page.locator('.mg-score').textContent()) || '').trim() === '120 of 120', await page.locator('.mg-score').textContent());
  },

  async gppick(t) {
    // On a day when Gem Pairs is the daily pick, a finished board names the bonus once in its result overlay.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const pad = (n) => String(n).padStart(2, '0');
    let when = null;
    for (let i = 0; i < 12 && !when; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (pickModule.dailyPickId(day) === 'memory') when = d;
    }
    t.check('a day in the next twelve has Gem Pairs as the pick', !!when);
    if (!when) return;
    const page = await t.page();
    await page.clock.setFixedTime(when);
    await open(page, t.base, '#/memory');
    await start(page);
    await solvePairs(page, false);
    await page.waitForFunction(
      () => {
        const o = document.querySelector('.mg-overlay');
        return !!o && !o.hidden && !!o.querySelector('h3');
      },
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(300);
    const overlayAll = await page.locator('.mg-overlay').innerText();
    const named = overlayAll.match(/Today's pick/g) || [];
    t.check(
      'a finished Gem Pairs board on its pick day names the bonus once in the result',
      named.length === 1 && /Today's pick: \+10 XP\./.test(overlayAll),
      JSON.stringify({ named: named.length, overlayAll: overlayAll.slice(0, 240) }),
    );
  },

  async qdpick(t) {
    // On a day when Quick Draw is the daily pick, a finished five-round game names the bonus once in its result overlay.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const pad = (n) => String(n).padStart(2, '0');
    let when = null;
    for (let i = 0; i < 12 && !when; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (pickModule.dailyPickId(day) === 'reaction') when = d;
    }
    t.check('a day in the next twelve has Quick Draw as the pick', !!when);
    if (!when) return;
    const page = await t.page();
    await page.clock.setFixedTime(when);
    await open(page, t.base, '#/reaction');
    await start(page);
    for (let round = 0; round < 5; round++) {
      await page.waitForFunction(() => /TAP/.test(document.querySelector('.qd-label')?.textContent || ''), null, { timeout: 20000 });
      await page.waitForTimeout(150);
      await page.locator('.qd-pad').click({ force: true });
      await page.waitForTimeout(250);
    }
    await page.waitForFunction(
      () => {
        const o = document.querySelector('.mg-overlay');
        return !!o && !o.hidden && !!o.querySelector('h3');
      },
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(300);
    const overlayAll = await page.locator('.mg-overlay').innerText();
    const named = overlayAll.match(/Today's pick/g) || [];
    t.check(
      'a finished Quick Draw game on its pick day names the bonus once in the result',
      named.length === 1 && /Today's pick: \+10 XP\./.test(overlayAll),
      JSON.stringify({ named: named.length, overlayAll: overlayAll.slice(0, 240) }),
    );
  },

  async qdround(t) {
    // Quick Draw names the round on its pad: "Round 1 of 5. Wait for green…", then "Round 2 of 5" after the first timed tap.
    const page = await t.page();
    await open(page, t.base, '#/reaction');
    t.check('the start screen has no label behind its text', ((await page.locator('.qd-label').textContent()) || '') === '');
    await start(page);
    await page.waitForTimeout(150);
    const label = () => page.locator('.qd-label').textContent();
    t.check('the first round is named on the pad', /^Round 1 of 5\. Wait for green/.test((await label()) || ''), await label());
    await page.waitForFunction(() => /TAP/.test(document.querySelector('.qd-label')?.textContent || ''), null, { timeout: 15000 });
    await page.waitForTimeout(150);
    await page.locator('.qd-pad').click({ force: true });
    await page.waitForFunction(() => /ms/.test(document.querySelector('.qd-label')?.textContent || ''), null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1200);
    t.check('after one timed tap the next round is named', /^Round 2 of 5\. Wait for green/.test((await label()) || ''), await label());
    // The stat's label now says "Round" (the UI lane's timeLabel), so the value reads "2 of 5".
    t.check('the Time stat names round 2 of 5', ((await page.locator('.mg-time').textContent()) || '').trim() === '2 of 5', await page.locator('.mg-time').textContent());
  },

  async stackbest(t) {
    // Stack Tower's header names its best in slabs, the way the Arcade table does: "10 slabs" (and "1 slab" for one).
    const page = await t.page({ seed: { arcade: { best: { stack: 10 }, plays: 1, counts: { stack: 1 } } } });
    await open(page, t.base, '#/stack');
    t.check('a best of 10 reads "10 slabs" before any play', ((await page.locator('.mg-best').textContent()) || '').trim() === '10 slabs', await page.locator('.mg-best').textContent());
    const one = await t.page({ seed: { arcade: { best: { stack: 1 }, plays: 1, counts: { stack: 1 } } } });
    await open(one, t.base, '#/stack');
    t.check('a best of 1 reads "1 slab"', ((await one.locator('.mg-best').textContent()) || '').trim() === '1 slab', await one.locator('.mg-best').textContent());
  },

  async reactionlabel(t) {
    // Quick Draw's header names its best with the average: 515 is about 85 ms.
    const page = await t.page({ seed: { arcade: { best: { reaction: 515 }, plays: 1, counts: { reaction: 1 } } } });
    await open(page, t.base, '#/reaction');
    t.check('a best of 515 reads "515 (about 85 ms)" before any play', ((await page.locator('.mg-best').textContent()) || '').trim() === '515 (about 85 ms)', await page.locator('.mg-best').textContent());
  },

  async lockpicklabel(t) {
    // Lockpick's header names its best with the guesses behind it: 80 is three guesses.
    const page = await t.page({ seed: { arcade: { best: { lockpick: 80 }, plays: 1, counts: { lockpick: 1 } } } });
    await open(page, t.base, '#/lockpick');
    t.check('a best of 80 reads "80 (3 guesses)" before any play', ((await page.locator('.mg-best').textContent()) || '').trim() === '80 (3 guesses)', await page.locator('.mg-best').textContent());
    await start(page);
    t.check('the Score stat names the top: 0 of 100 at the start', ((await page.locator('.mg-score').textContent()) || '').trim() === '0 of 100', await page.locator('.mg-score').textContent());
  },

  async daysonfloor(t) {
    // Each new local day the floor is opened adds one day on the floor. Seeded five with today's day shows five; seeded five with an
    // older day shows six once the floor opens.
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const same = await t.page({ seed: { day: today, stats: { days: 5 } } });
    await open(same, t.base, '#/progress');
    t.check('the same day adds nothing: 5 days on the floor', ((await same.locator('.pg-days').textContent()) || '').trim() === '5 days on the floor.', await same.locator('.pg-days').textContent());
    const older = await t.page({ seed: { day: '2020-01-01', stats: { days: 5 } } });
    await open(older, t.base, '#/progress');
    t.check('a new day adds one: 6 days on the floor', ((await older.locator('.pg-days').textContent()) || '').trim() === '6 days on the floor.', await older.locator('.pg-days').textContent());
  },

  async floorcard(t) {
    // The lobby card names the days on the floor, the same count the Progress page gives.
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const page = await t.page({ seed: { day: today, stats: { days: 12 } } });
    await open(page, t.base, '#/');
    t.check('the lobby card says 12 days on the floor', ((await page.locator('.pg-floor').textContent()) || '').trim() === '12 days on the floor.', await page.locator('.pg-floor').textContent());
  },

  async daysach(t) {
    // Week on the floor (seven days) and Month on the floor (thirty days): six days shows "6 of 7 days" and does not unlock.
    const seven = await t.page({ seed: { stats: { days: 7 } } });
    await open(seven, t.base, '#/progress');
    const got = (await state(seven)).achievements || {};
    t.check('seven days unlock Week on the floor', !!got['days-7'] && !got['days-30'], JSON.stringify(Object.keys(got)));
    const six = await t.page({ seed: { stats: { days: 6 } } });
    await open(six, t.base, '#/progress');
    t.check('six days do not, and the page shows 6 of 7 days', !((await state(six)).achievements || {})['days-7'] && ((await six.locator('.pg-achs').textContent()) || '').includes('6 of 7 days'));
    const thirty = await t.page({ seed: { stats: { days: 30 } } });
    await open(thirty, t.base, '#/');
    t.check('thirty days unlock Month on the floor', !!((await state(thirty)).achievements || {})['days-30']);
  },

  async hudtime(t) {
    // A Time stat with no text hides, so Score and Best share the row (every game now shows a count; this guards a future one).
    // Whack-a-Gem keeps all three stats while its timer runs.
    const page = await t.page();
    await open(page, t.base, '#/memory');
    await page.evaluate(() => { document.querySelector('.mg-time').textContent = ''; });
    t.check('an empty Time stat hides', !(await page.locator('.mg-time').locator('xpath=..').isVisible()));
    const whack = await t.page();
    await open(whack, t.base, '#/whack');
    t.check('Whack-a-Gem keeps its Time stat', await whack.locator('.mg-time').locator('xpath=..').isVisible());
  },

  async hudcounts(t) {
    // Dig's and Lockpick's Time stat is the count left under its label: after one dig, "11"; after one guess, "9".
    const dig = await t.page();
    await open(dig, t.base, '#/dig');
    t.check('the dig game starts with 12 digs left', ((await dig.locator('.mg-time').textContent()) || '').trim() === '12', await dig.locator('.mg-time').textContent());
    await start(dig);
    t.check('the Score stat names the target: 0 of 90', ((await dig.locator('.mg-score').textContent()) || '').trim() === '0 of 90', await dig.locator('.mg-score').textContent());
    await dig.locator('.gd-cell:not([disabled])').first().click();
    await dig.waitForTimeout(150);
    t.check('after one dig the Time stat reads 11 digs left', ((await dig.locator('.mg-time').textContent()) || '').trim() === '11', await dig.locator('.mg-time').textContent());
    const lock = await t.page();
    await open(lock, t.base, '#/lockpick');
    await start(lock);
    await lock.locator('.lp-try').click();
    await lock.waitForTimeout(150);
    t.check('after one guess the Time stat reads 9 under Guesses', ((await lock.locator('.mg-time').textContent()) || '').trim() === '9', await lock.locator('.mg-time').textContent());
    t.check('one guess counts once over all rounds', (await state(lock)).stats.guesses === 1, JSON.stringify((await state(lock)).stats.guesses));
  },

  async hudingame(t) {
    // Every mini-game's stat values fit their boxes once the game has started, at 320 and 390 px. The arcade-hud tool measures
    // before Start, so a value that only appears in play (Lockpick's guesses) needs this check.
    const games = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    for (const width of [320, 390]) {
      for (const g of games) {
        const page = await t.page({ width });
        await open(page, t.base, '#/' + g);
        const start = page.locator('.mg-overlay button', { hasText: 'Start' });
        if ((await start.count()) > 0) await start.first().click();
        await page.waitForTimeout(400);
        const over = await page.evaluate(() =>
          Array.from(document.querySelectorAll('.mg-stat'))
            .map((box) => {
              const strong = box.querySelector('strong');
              if (!strong) return null;
              const b = box.getBoundingClientRect();
              const r = document.createRange();
              r.selectNodeContents(strong);
              const text = r.getBoundingClientRect();
              return { label: (box.querySelector('span')?.textContent || '').trim(), value: strong.textContent.trim(), px: Math.round(text.right - (b.right - 2)) };
            })
            .filter((row) => row && row.px > 0),
        );
        t.check(`${g} at ${width} px: every stat value fits its box in play`, over.length === 0, JSON.stringify(over));
      }
    }
  },

  async resultfit(t) {
    // A result overlay names the outcome, the score and the XP, with its buttons. The longest results the games give must stay
    // inside the stage at 320 and 390 px, with no sideways scroll. The overlay is built by the shared frame on a real game's stage.
    const results = [
      ['New best, +1200', 'You stacked 40 slabs and earned 50 XP, the most this tower has held.'],
      ['Out of guesses', 'The code was 9 4 7. You ran out of guesses after ten tries, so the round scores nothing.'],
      ['Five swings done', 'You scored 150 points and earned 50 XP. The middle of the gauge scores the most.'],
    ];
    for (const width of [320, 390]) {
      const page = await t.page({ width });
      await open(page, t.base, '#/whack');
      for (const [heading, text] of results) {
        const problems = await page.evaluate(
          async ([heading, text]) => {
            const f = await import('/js/minigames/frame.js');
            const stage = document.querySelector('.mg-stage');
            const fr = f.frame({ title: 'Probe', rules: 'r' });
            stage.append(fr.el);
            fr.hide(); // as after a round: the card then carries the level, star and next-goal lines
            fr.show(heading, text, [
              { label: 'Play again', primary: true, onClick() {} },
              { label: 'Lobby', onClick() {} },
            ]);
            const ov = fr.el.querySelector('.mg-overlay');
            const ob = ov.getBoundingClientRect();
            const sb = stage.getBoundingClientRect();
            const bad = [];
            if (ob.left < sb.left - 0.5 || ob.right > sb.right + 0.5) bad.push(`overlay ${Math.round(ob.left)}-${Math.round(ob.right)} outside the stage ${Math.round(sb.left)}-${Math.round(sb.right)}`);
            for (const el of ov.querySelectorAll('h3, p, button')) {
              const r = el.getBoundingClientRect();
              if (!el.getClientRects().length) continue; // the next goal is left off the narrowest cards
              if (r.right > ob.right + 0.5 || r.left < ob.left - 0.5) bad.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').slice(0, 18)}" outside the overlay`);
            }
            if (document.documentElement.scrollWidth > window.innerWidth) bad.push('sideways scroll');
            fr.el.remove();
            return bad;
          },
          [heading, text],
        );
        t.check(`a "${heading}" result fits the stage at ${width} px`, problems.length === 0, problems.join('; '));
      }
      await page.close();
    }
  },

  async resulttall(t) {
    // After a round the card also holds the level bar, the stars and the next goal: on every mini-game's own stage its
    // buttons must still be inside the card at 320, 390 and 1280 px.
    for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
      const page = await t.page({ seed: { arcade: { best: { whack: 40, stack: 12, memory: 100, reaction: 250, catch: 60, echo: 60, strike: 110, lockpick: 55, dig: 60 }, plays: 9, counts: {} } } });
      await page.setViewportSize({ width, height });
      const bad = [];
      for (const id of ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig']) {
        await open(page, t.base, '#/' + id);
        const problem = await page.evaluate(async () => {
          const f = await import('/js/minigames/frame.js');
          // a second frame laid over the game's own stage, so the card has the room that game gives it
          const stage = document.querySelector('.mg-stage');
          const fr = f.frame({ title: 'Probe', rules: 'r' });
          fr.stage.style.cssText = 'position:absolute;inset:0;margin:0';
          stage.append(fr.stage);
          fr.hide();
          fr.show('Out of guesses', 'The code was 9 4 7. You ran out of guesses after ten tries, so the round scores nothing.', [{ label: 'Play again', primary: true, onClick() {} }, { label: 'Lobby', onClick() {} }]);
          const ov = fr.stage.querySelector('.mg-overlay');
          const box = ov.getBoundingClientRect();
          const out = [...ov.querySelectorAll('h3, p, button')].filter((e) => e.getClientRects().length).filter((e) => { const r = e.getBoundingClientRect(); return r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5; });
          const scrolls = ov.scrollHeight > ov.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(ov).overflowY);
          const found = out.length || scrolls ? `${out.map((e) => e.textContent.slice(0, 14)).join(' / ')} (card ${Math.round(box.height)} px, content ${ov.scrollHeight})` : '';
          fr.dispose();
          fr.stage.remove();
          return found;
        });
        if (problem) bad.push(`${id}: ${problem}`);
      }
      t.check(`at ${width}x${height} every mini-game's result card holds its lines and buttons`, bad.length === 0, bad.join('; '));
      await page.context().close();
    }
  },

  async stackperfect(t) {
    // The Time stat counts the perfect drops: it matches the blocks the game marks as perfect, and a new game reads "0 perfect".
    const page = await t.page();
    await open(page, t.base, '#/stack');
    t.check('a new game reads 0 perfect', ((await page.locator('.mg-time').textContent()) || '').trim() === '0 perfect', await page.locator('.mg-time').textContent());
    await start(page);
    for (let i = 0; i < 6; i++) {
      await page.locator('.mg-stage').click({ position: { x: 150, y: 200 }, force: true });
      await page.waitForTimeout(350);
    }
    await page.waitForTimeout(800);
    const stat = ((await page.locator('.mg-time').textContent()) || '').trim();
    const marked = await page.locator('.st-block.st-perfect').count();
    t.check('the Time stat counts the perfect drops the tower shows', stat === `${marked} perfect`, JSON.stringify({ stat, marked }));
  },

  async cardlatest(t) {
    // The lobby card names the newest unlock of any group: "Latest: Lucky day."; nothing before the first unlock.
    const page = await t.page({ seed: { achievements: { 'whack-30': 1600000000000, 'lucky-day': 1700000000000 } } });
    await open(page, t.base, '#/');
    t.check('the card names the newest unlock', ((await page.locator('.pg-latest').textContent()) || '').trim() === 'Latest: Lucky day.', await page.locator('.pg-latest').textContent());
    const fresh = await t.page();
    await open(fresh, t.base, '#/');
    t.check('before any unlock the card says nothing', ((await fresh.locator('.pg-latest').textContent()) || '').trim() === '');
  },

  async stackpick(t) {
    // On a day when Stack Tower is the daily pick, its result names the bonus; a second game that day does not.
    const pickModule = await import(require('url').pathToFileURL(path.join(ROOT, 'js', 'features', 'pick.js')).href);
    const pad = (n) => String(n).padStart(2, '0');
    let when = null;
    for (let i = 0; i < 12 && !when; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (pickModule.dailyPickId(day) === 'stack') when = d;
    }
    t.check('a day in the next twelve has Stack Tower as the pick', !!when);
    if (!when) return;
    const page = await t.page();
    await page.clock.setFixedTime(when);
    await open(page, t.base, '#/stack');
    await start(page);
    const playToEnd = async () => {
      for (let i = 0; i < 150; i++) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(240);
        if ((await page.locator('.mg-overlay:not([hidden]) h3').count()) > 0) break;
      }
      await page.waitForTimeout(900);
      return overlayText(page);
    };
    const first = await playToEnd();
    // The shared result overlay names the bonus once: the bonus line is its own paragraph, so read it directly.
    const picks = await page.locator('.mg-overlay .mg-pick').allTextContents();
    t.check('the pick play names its bonus on the result, once', picks.length === 1 && picks[0].trim() === "Today's pick: +10 XP.", JSON.stringify({ picks, first: first.slice(0, 80) }));
    // Every line of the result overlay, as a player reads it, names the bonus once.
    const overlayAll = await page.locator('.mg-overlay').innerText();
    const named = (overlayAll.match(/Today's pick/g) || []).length;
    t.check('the pick bonus is named once in the whole result overlay', named === 1, JSON.stringify({ named, overlayAll: overlayAll.slice(0, 240) }));
    await page.locator('.mg-overlay button', { hasText: /Try again/ }).click();
    await page.waitForTimeout(300);
    const second = await playToEnd();
    t.check('a second game that day does not name the bonus again', !second.includes("Today's pick"), second.slice(0, 200));
  },

  async dailybonus(t) {
    const page = await t.page();
    await open(page, t.base, '#/progress');
    const before = (await state(page)) || { xp: 0, balance: 10000 };
    await page.locator('button', { hasText: 'Claim 25 XP' }).click();
    await page.waitForTimeout(200);
    const after = await state(page);
    t.check('adds exactly 25 XP', after.xp === before.xp + 25, `${before.xp} -> ${after.xp}`);
    t.check('leaves the tokens alone', after.balance === before.balance, `${before.balance} -> ${after.balance}`);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('stays claimed after a reload', await page.locator('button', { hasText: 'Claimed today' }).isDisabled());
  },

  async pgtoday(t) {
    // The Progress page: a Today card, the long lists folded until asked for, and focus that survives a re-render.
    const page = await t.page({ seed: { xp: 127, roundsToday: 10, day: today(), claimedDay: today(), history: Array.from({ length: 20 }, (_, i) => ({ t: Date.now() - i * 1000, k: 'bet', a: 100, g: 'dice', b: 9000 })) } });
    await open(page, t.base, '#/progress');
    t.check('the Today card counts its four rows', /^\d of 4 done$/.test(((await page.locator('.pg-today-count').textContent()) || '').trim()));
    const shownRows = () => page.locator('.pg-history tbody tr:visible').count();
    const before = await shownRows();
    await page.locator('button', { hasText: 'Show all 20 moves' }).click();
    t.check('history opens from 8 rows to all 20', before === 8 && (await shownRows()) === 20, `${before} then ${await shownRows()}`);
    t.check('the achievement list starts folded', !(await page.locator('.pg-achs').isVisible()));
    await page.locator('.pg-ach-tools .pg-more').click();
    t.check('"Show all" opens the achievement list', await page.locator('.pg-achs').isVisible());
    await page.locator('.pg-filter', { hasText: 'Bets' }).click();
    const focused = () => page.evaluate(() => document.activeElement?.dataset?.k || document.activeElement?.tagName);
    t.check('a re-render keeps focus on the filter that was pressed', (await focused()) === 'filter-bet', await focused());
    t.check('and leaves the achievement list open', await page.locator('.pg-achs').isVisible());
    await page.locator('.pg-locked-box').check();
    await page.locator('.pg-filter', { hasText: 'All' }).click();
    t.check('"Locked only" stays ticked across a re-render', await page.locator('.pg-locked-box').isChecked());
    await page.locator('.pg-today button', { hasText: 'Claim 30 XP' }).click();
    await page.waitForTimeout(200);
    const where = await page.evaluate(() => [document.activeElement?.closest('.pg-row')?.querySelector('h3')?.textContent || document.activeElement?.tagName]);
    t.check('a claimed button hands focus to its row', where[0] === 'Table challenge', String(where[0]));
    const fill = await page.locator('.pg-today button', { hasText: 'Done today' }).evaluate((b) => getComputedStyle(b).backgroundImage);
    t.check('a spent button is flat, not gold', fill === 'none', fill);
    await page.locator('.pg-jump button', { hasText: 'Settings' }).click();
    const settings = await page.evaluate(() => { const h2 = [...document.querySelectorAll('.pg-page h2')].find((x) => x.textContent === 'Settings'); const r = h2.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight, hash: location.hash }; });
    t.check('a jump button scrolls to its part and keeps the address', settings.top >= 0 && settings.bottom <= settings.vh && settings.hash === '#/progress', JSON.stringify(settings));
    const chooser = page.waitForEvent('filechooser', { timeout: 3000 }).then(() => true, () => false);
    await page.locator('button', { hasText: 'Import progress' }).focus();
    await page.keyboard.press('Enter');
    t.check('Import progress opens the file picker from the keyboard', await chooser);
  },

  async arcadecards(t) {
    // The Arcade page: one h1, a card per game with its cover and stars, links that look like links, and no sideways scroll.
    const page = await t.page({ width: 390, seed: { arcade: { plays: 3, best: { whack: 34, lockpick: 90 }, counts: { whack: 2, lockpick: 1 } } } });
    await open(page, t.base, '#/arcade');
    t.check('the page has one h1', (await page.locator('#view h1, .view h1').count()) === 1);
    await page.waitForFunction(() => [...document.querySelectorAll('.arcade-card img')].every((i) => i.complete), null, { timeout: 15000 });
    const loaded = await page.locator('.arcade-card img').evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth > 0).length);
    t.check('nine cards, each with its cover', (await page.locator('a.arcade-card').count()) === 9 && loaded === 9, `${loaded} covers`);
    const first = await page.locator('a.arcade-card').first().evaluate((el) => el.getBoundingClientRect().bottom);
    t.check('the first row of cards is on the first screen', first <= 844, String(first));
    const stars = (id) => page.locator(`a.arcade-card[data-id="${id}"] .arcade-stars i.on`).count();
    t.check('a best of 34 in Whack-a-Gem shows two stars, a Lockpick 90 three, an unplayed game none', (await stars('whack')) === 2 && (await stars('lockpick')) === 3 && (await stars('catch')) === 0, `${await stars('whack')}, ${await stars('lockpick')}, ${await stars('catch')}`);
    const overlap = await page.locator('.pg-arcade tbody tr').evaluateAll((trs) => trs.filter((tr) => {
      const text = tr.querySelector('td:first-child div').getBoundingClientRect();
      return text.bottom > tr.children[1].getBoundingClientRect().top + 1;
    }).length);
    t.check('on a phone no description runs into its numbers', overlap === 0, `${overlap} rows`);
    t.check('"Try next" says a once-played game was played once', !/played 1 times/.test(await page.locator('.arcade-page').textContent()));
    const plain = await page.locator('.arcade-page :is(.arcade-next, .arcade-continue, .arcade-achs, .arcade-level) a').evaluateAll((as) => as.filter((a) => getComputedStyle(a).textDecorationLine !== 'underline').length);
    t.check('the links in the page\'s sentences are underlined', plain === 0, String(plain));
    for (const width of [320, 390, 600, 768, 900, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(150);
      const wide = await page.evaluate(() => { const w = document.querySelector('.pg-arcade'); return { wrap: w.scrollWidth - w.clientWidth, page: document.documentElement.scrollWidth - innerWidth }; });
      t.check(`at ${width}px neither the table nor the page scrolls sideways`, wide.wrap <= 0 && wide.page <= 0, JSON.stringify(wide));
    }
  },

  async challenge(t) {
    const seed = (rounds) => ({ day: today(), claimedDay: today(), roundsToday: rounds, xp: 0 });
    let page = await t.page({ seed: seed(9) });
    await open(page, t.base, '#/progress');
    t.check('9 rounds: claim is disabled', await page.locator('button', { hasText: 'Claim 30 XP' }).isDisabled());
    page = await t.page({ seed: seed(10) });
    await open(page, t.base, '#/progress');
    await page.locator('button', { hasText: 'Claim 30 XP' }).click();
    await page.waitForTimeout(200);
    const st = await state(page);
    t.check('10 rounds: claim adds exactly 30 XP', st.xp === 30 && st.challengeDay === today(), `xp=${st.xp}`);
    t.check('claim leaves the tokens alone', st.balance === 10000, String(st.balance));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    t.check('stays claimed after a reload, and says so', await page.locator('.pg-today button', { hasText: 'Done today' }).isDisabled());
  },

  async achievements(t) {
    let page = await t.page();
    await open(page, t.base, '#/dice');
    await page.locator('.chip.c500').first().click({ timeout: 5000 }).catch(() => {});
    await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
    const seen = await toastsFor(page, 4000);
    t.check('first round shows its toast', seen.some((x) => /Achievement unlocked: First round/.test(x)), JSON.stringify(seen));
    t.check('first round is recorded', !!(await state(page)).achievements['first-round']);
    await page.reload({ waitUntil: 'load' });
    t.check('no toast repeats after a reload', (await toastsFor(page, 1200)).every((x) => !/Achievement unlocked/.test(x)));

    page = await t.page({ seed: { settings: { reducedEffects: false, quietToasts: true } } });
    await open(page, t.base, '#/dice');
    await page.locator('.chip.c500').first().click({ timeout: 5000 }).catch(() => {});
    await page.locator('button', { hasText: /^\s*Roll\s*$/i }).first().click({ timeout: 5000 });
    const quiet = await toastsFor(page, 4000);
    t.check('quiet setting: no achievement toast', quiet.every((x) => !/Achievement unlocked/.test(x)), JSON.stringify(quiet));
    t.check('quiet setting: still recorded', !!(await state(page)).achievements['first-round']);
  },

  async level(t) {
    const page = await t.page({ seed: { xp: 24 } });
    await open(page, t.base, '#/');
    t.check('level 1 at 24 XP', ((await page.locator('.pg-level').textContent()) || '').includes('Level 1'));
    await rollDice(page, t.base);
    await open(page, t.base, '#/');
    t.check('level 2 after one more round', ((await page.locator('.pg-level').textContent()) || '').includes('Level 2'));
    // 24 XP seeded, +1 for the round, plus the XP of every achievement the round unlocked (First round is always one; First win
    // only if the roll won, so the exact total depends on the dice).
    const after = await state(page);
    const unlocked = Object.keys(after.achievements).reduce((sum, id) => sum + (ACH_XP[id] || 0), 0);
    t.check('XP is 24 + 1 for the round + the XP of what it unlocked', after.xp === 25 + unlocked && unlocked >= 10, `xp=${after.xp} unlocked=${unlocked}`);
  },

  async settings(t) {
    const page = await t.page();
    await open(page, t.base, '#/progress');
    await page.locator('.pg-setting input[type=checkbox]').first().check();
    await page.waitForTimeout(150);
    await open(page, t.base, '#/whack');
    t.check('reduced effects on: the frame is calm', (await page.locator('.mg.calm').count()) === 1);
    await open(page, t.base, '#/progress');
    await page.locator('.pg-setting input[type=checkbox]').first().uncheck();
    await page.waitForTimeout(150);
    await open(page, t.base, '#/stack');
    t.check('reduced effects off: the frame is not calm', (await page.locator('.mg.calm').count()) === 0);
  },

  async reset(t) {
    const page = await t.page({ seed: { xp: 80, roundCap: 150, balance: 4200, games: { dice: { rounds: 7, wagered: 700, won: 300, biggest: 200 } }, achievements: { 'first-round': 5 }, history: [{ t: 1, k: 'bet', g: 'dice', a: 100, b: 4200 }], arcade: { best: { whack: 30 }, plays: 2, counts: { whack: 2 } }, dailyBonusDay: today(), day: today(), claimedDay: today() } });
    await open(page, t.base, '#/progress');
    await page.locator('button', { hasText: 'Reset progress' }).first().click();
    await page.locator('.modal button', { hasText: 'Reset progress' }).click();
    await page.waitForTimeout(300);
    const st = await state(page);
    t.check('clears XP, history, bests and the bonus day', st.xp === 0 && st.history.length === 0 && Object.keys(st.arcade.best).length === 0 && st.dailyBonusDay === null, JSON.stringify({ xp: st.xp, h: st.history.length, best: st.arcade.best }));
    t.check('keeps balance and achievements', st.balance === 4200 && !!st.achievements['first-round'], JSON.stringify({ b: st.balance }));
    t.check('keeps the per-game lifetime tallies', st.games.dice.rounds === 7, JSON.stringify(st.games));
  },

  async touch(t) {
    const page = await t.page({ phone: true, touch: true });
    await open(page, t.base, '#/whack');
    await page.locator('.mg-overlay button', { hasText: 'Start' }).tap();
    await page.waitForTimeout(START_GUARD);
    let taps = 0;
    // a gem can be gone again before a busy machine taps it, so this goes on until one tap has scored
    const scored = async () => Number(await page.locator('.mg-score').textContent()) > 0;
    for (const began = Date.now(); Date.now() - began < 6000 || (Date.now() - began < 20000 && !(await scored()));) {
      const up = page.locator('.wg-hole.up');
      for (let i = 0, n = await up.count(); i < n; i++) await up.nth(i).tap({ timeout: 1500, force: true }).then(() => taps++).catch(() => {});
      await page.waitForTimeout(60);
    }
    // The score can trail the last tap by a frame when many pages run at once, so wait briefly for it.
    await page.waitForFunction(() => Number(document.querySelector('.mg-score')?.textContent) > 0, null, { timeout: 3000 }).catch(() => {});
    t.check('whack: taps score', taps > 0 && Number(await page.locator('.mg-score').textContent()) !== 0, `taps=${taps}`);

    await open(page, t.base, '#/stack');
    await page.locator('.mg-overlay button', { hasText: 'Start' }).tap();
    await page.waitForTimeout(START_GUARD);
    await page.waitForTimeout(200);
    const board = await page.locator('.st-board').boundingBox();
    await page.touchscreen.tap(board.x + board.width / 2, board.y + board.height / 2);
    await page.waitForTimeout(700);
    t.check('stack: a tap drops the slab', (await page.locator('.st-block').count()) >= 2 || (await page.locator('.mg-overlay:not([hidden]) h3').count()) > 0);

    await open(page, t.base, '#/memory');
    await page.locator('.mg-overlay button', { hasText: 'Start' }).tap();
    await page.waitForTimeout(START_GUARD);
    await page.waitForTimeout(200);
    await solvePairs(page, true);
    t.check('memory: taps finish a game', /in 8 attempts/.test(await overlayText(page)));

    await open(page, t.base, '#/reaction');
    await page.locator('.mg-overlay button', { hasText: 'Start' }).tap();
    await page.waitForTimeout(START_GUARD);
    await page.waitForTimeout(100);
    // Before the green it shows as early, after it as a timed hit; a loaded machine can land either side.
    await page.evaluate(() => {
      window.__tapped = 0;
      const pad = document.querySelector('.qd-pad');
      new MutationObserver(() => { if (pad.matches('.early, .hit')) window.__tapped += 1; }).observe(pad, { attributes: true, attributeFilter: ['class'] });
    });
    await page.locator('.qd-pad').tap({ force: true });
    t.check('reaction: a tap registers', await page.waitForFunction(() => window.__tapped > 0, null, { timeout: 4000 }).then(() => true, () => false));

    await open(page, t.base, '#/catch');
    await page.locator('.mg-overlay button', { hasText: 'Start' }).tap();
    await page.waitForTimeout(START_GUARD);
    await page.waitForTimeout(150);
    const field = await page.locator('.gc-field').boundingBox();
    const was = await page.locator('.gc-basket').evaluate((e) => e.style.transform);
    await page.touchscreen.tap(field.x + 20, field.y + field.height - 30);
    await page.waitForTimeout(100);
    t.check('catch: a touch moves the basket', was !== (await page.locator('.gc-basket').evaluate((e) => e.style.transform)));
  },

  async nostorage(t) {
    const page = await t.page({ phone: true, blockStorage: true });
    await open(page, t.base, '#/');
    t.check('lobby renders with storage blocked', (await page.locator('.pg-card').count()) === 1 && (await page.locator('a.tile').count()) > 5);
    await open(page, t.base, '#/whack');
    await start(page);
    await page.waitForTimeout(300);
    t.check('a mini-game starts with storage blocked', (await page.locator('.wg-hole').count()) === 9);
    await open(page, t.base, '#/progress');
    t.check('Progress renders with storage blocked', (await page.locator('.pg-page').count()) === 1);
  },

  async landscape(t) {
    // A phone held sideways: every board's controls are on screen during play, at 44 px or more, with no sideways scroll.
    const controls = { whack: '.wg-hole', stack: '.st-board', memory: '.gp-card', reaction: '.qd-pad', catch: '.gc-field', echo: '.ge-pad', strike: '.hs-gauge', lockpick: '.lp-digit, .lp-row button', dig: '.gd-cell' };
    for (const [w, ht] of [[844, 390], [667, 375]]) {
      const page = await t.page({ width: w });
      await page.setViewportSize({ width: w, height: ht });
      for (const [id, sel] of Object.entries(controls)) {
        await open(page, t.base, '#/' + id);
        // the pointer left where the last Start was can sit on this one's bottom edge: the 1px hover lift then never settles
        await page.mouse.move(0, 0);
        await start(page);
        await page.waitForTimeout(150);
        const boxes = await page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right), Math.round(Math.min(r.width, r.height))]; }));
        const off = boxes.filter(([top, bottom, left, right]) => top < 0 || bottom > ht + 1 || left < 0 || right > w + 1);
        t.check(`${id} at ${w} by ${ht}: every control is on screen`, boxes.length > 0 && off.length === 0, JSON.stringify({ count: boxes.length, off: off.slice(0, 3) }));
        t.check(`${id} at ${w} by ${ht}: controls are 44 px or more`, boxes.every((b) => b[4] >= 44), JSON.stringify(boxes.map((b) => b[4]).slice(0, 4)));
        const over = await overflow(page);
        t.check(`${id} at ${w} by ${ht}: no sideways scroll`, over <= 0, `overflow ${over}px`);
      }
    }
  },

  async mgpress(t) {
    // The mini-games act on the press, not the release, and a press cannot be timed without looking.
    const strike = await t.page();
    await open(strike, t.base, '#/strike');
    await start(strike);
    const box = await strike.locator('.hs-gauge').boundingBox();
    await strike.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await strike.mouse.down();
    t.check('strike: the marker stops while the button is still down', (await strike.locator('.hs-gauge').getAttribute('data-live')) === '0');
    const at = await strike.locator('.hs-gauge').getAttribute('data-pos');
    await strike.waitForTimeout(300);
    await strike.mouse.up();
    t.check('strike: releasing later changes nothing', (await strike.locator('.hs-gauge').getAttribute('data-pos')) === at);
    t.check('a first play is headed without a margin', await (async () => {
      for (let i = 0; i < 4; i++) {
        await strike.waitForSelector('.hs-gauge[data-live="1"]', { timeout: 6000 });
        await strike.locator('.hs-gauge').click({ force: true });
      }
      await finished(strike, 6000);
      return !/[+]/.test((await strike.locator('.mg-overlay h3').textContent()) || '');
    })(), await strike.locator('.mg-overlay h3').textContent());

    // With the random start pinned a quarter of a period in, the marker starts at the top: tapping at once is no longer 30 points.
    const blind = await t.page();
    await open(blind, t.base, '#/strike');
    // Start and read the marker in one step: a quarter period in, it is at the top
    const pos = await blind.evaluate(() => {
      Math.random = () => 0.25;
      document.querySelector('.mg-overlay button').click();
      return parseFloat(document.querySelector('.hs-marker').style.bottom);
    });
    t.check('strike: a swing does not start in the middle', pos > 65, String(pos));

    // Whack: a touch counts without waiting for a click, so two thumbs both count.
    const whack = await t.page();
    await open(whack, t.base, '#/whack');
    await whack.evaluate(() => { Math.random = () => 0.1; });
    await start(whack);
    await whack.locator('.wg-hole.up').first().dispatchEvent('pointerdown', { button: 0 });
    t.check('whack: the press alone scores', Number(await whack.locator('.mg-score').textContent()) > 0, await whack.locator('.mg-score').textContent());

    // Quick Draw: nothing is scored before a tap, and a tap in the same instant as the green is a guess.
    const quick = await t.page();
    await open(quick, t.base, '#/reaction');
    await start(quick);
    t.check('quick draw: the score is 0 before any tap', ((await quick.locator('.mg-score').textContent()) || '') === '0', await quick.locator('.mg-score').textContent());
    await watchEarly(quick);
    await quick.evaluate(() => {
      const pad = document.querySelector('.qd-pad');
      new MutationObserver((_, o) => {
        if (!pad.classList.contains('go')) return;
        o.disconnect();
        pad.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
      }).observe(pad, { attributes: true, attributeFilter: ['class'] });
    });
    const early = await quick.waitForFunction(() => window.__early > 0, null, { timeout: 8000 }).then(() => true, () => false);
    t.check('quick draw: under 100 ms is too early', early && !(await state(quick))?.stats?.taps);
  },

  async mgpause(t) {
    // A round waits while a dialog is over it or the tab is hidden.
    const cover = (page) => page.evaluate(() => { const d = document.createElement('div'); d.className = 'modal-backdrop'; document.body.append(d); });
    const uncover = (page) => page.evaluate(() => document.querySelector('.modal-backdrop').remove());
    const hide = (page, hidden) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    const read = (page) => page.evaluate(() => JSON.stringify({ time: document.querySelector('.mg-time').textContent, items: [...document.querySelectorAll('.gc-item')].map((e) => e.style.transform), up: document.querySelectorAll('.wg-hole.up').length }));

    for (const [id, away, back] of [['catch', cover, uncover], ['whack', (p) => hide(p, true), (p) => hide(p, false)]]) {
      const page = await t.page();
      await open(page, t.base, '#/' + id);
      await start(page);
      await page.waitForTimeout(700);
      await away(page);
      await page.waitForTimeout(100);
      const before = await read(page);
      await page.waitForTimeout(2500);
      const during = await read(page);
      t.check(`${id}: nothing moves while the player is away`, during === before, `${before} -> ${during}`);
      await back(page);
      let after = during;
      for (const until = Date.now() + 4000; after === during && Date.now() < until;) {
        await page.waitForTimeout(100);
        after = await read(page);
      }
      t.check(`${id}: the round carries on after`, after !== during, after);
    }

    const quick = await t.page();
    await open(quick, t.base, '#/reaction');
    await start(quick);
    await cover(quick);
    await quick.waitForTimeout(4600); // longer than the longest wait for the green
    t.check('quick draw: no green behind a dialog', (await quick.locator('.qd-pad.go').count()) === 0);
    await uncover(quick);
    await quick.waitForSelector('.qd-label:has-text("Round 1 of 5")', { timeout: 4000 }).catch(() => {}); // after the get-ready beat
    t.check('quick draw: the round starts again', /Round 1 of 5/.test((await quick.locator('.qd-label').textContent()) || ''), await quick.locator('.qd-label').textContent());

    const echo = await t.page();
    await open(echo, t.base, '#/echo');
    // Start and the dialog in one step, so the sequence is still being shown however busy the machine is
    await echo.evaluate(() => {
      document.querySelector('.mg-overlay button').click();
      const d = document.createElement('div');
      d.className = 'modal-backdrop';
      document.body.append(d);
    });
    await echo.waitForTimeout(1500);
    t.check('echo: the sequence stops behind a dialog', (await echo.locator('.ge-pad.on').count()) === 0 && !/your turn/.test((await echo.locator('.ge-status').textContent()) || ''));
    await echo.evaluate(() => {
      window.__relit = 0;
      new MutationObserver((ms) => { window.__relit += ms.filter((m) => m.target.classList.contains('on')).length; })
        .observe(document.querySelector('.ge-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await uncover(echo);
    await echo.waitForSelector('.ge-status:has-text("your turn")', { timeout: 6000 }).catch(() => {});
    t.check('echo: the sequence plays again', (await echo.evaluate(() => window.__relit)) === 1, String(await echo.evaluate(() => window.__relit)));

    const basket = await t.page();
    await open(basket, t.base, '#/catch');
    await start(basket);
    await basket.keyboard.down('ArrowRight');
    await basket.waitForTimeout(100);
    await basket.evaluate(() => window.dispatchEvent(new Event('blur')));
    const held = await basket.locator('.gc-basket').evaluate((e) => e.style.transform);
    await basket.waitForTimeout(300);
    t.check('catch: a window that loses focus lets go of the arrow key', (await basket.locator('.gc-basket').evaluate((e) => e.style.transform)) === held, held);
    await basket.keyboard.up('ArrowRight');
  },

  async mgreveal(t) {
    // The answer is seen before the result card covers it.
    const dig = await t.page();
    await open(dig, t.base, '#/dig');
    await start(dig);
    for (let i = 0; i < 25; i++) {
      const cell = dig.locator('.gd-cell').nth(i);
      if (await cell.isDisabled()) break;
      await cell.focus();
      await dig.keyboard.press('Enter');
    }
    const plays = (await state(dig)).arcade.counts.dig;
    await dig.waitForTimeout(350);
    t.check('dig: the field is still in view after the last dig', (await dig.locator('.mg-overlay:not([hidden])').count()) === 0);
    t.check('dig: the score is recorded at once', plays === 1, String(plays));
    await finished(dig, 4000);
    t.check('dig: the keyboard lands on the result card', await dig.evaluate(() => document.activeElement?.classList.contains('mg-overlay')));

    const echo = await t.page();
    await open(echo, t.base, '#/echo');
    await echo.evaluate(() => { Math.random = () => 0; }); // the first gem is the ruby
    await start(echo);
    await echo.waitForSelector('.ge-status:has-text("your turn")', { timeout: 6000 });
    await echo.locator('.ge-pad').nth(2).click();
    await echo.waitForTimeout(400);
    t.check('echo: after a wrong tap the right gem is shown', (await echo.locator('.ge-ruby.answer').count()) === 1 && (await echo.locator('.ge-topaz.wrong').count()) === 1 && (await echo.locator('.mg-overlay:not([hidden])').count()) === 0);
    await finished(echo, 4000);
    await echo.locator('.mg-overlay button', { hasText: 'Play again' }).click();
    t.check('echo: the marks are gone in the next game', (await echo.locator('.ge-pad.answer, .ge-pad.wrong').count()) === 0);
  },

  async mgfocus(t) {
    // Start by keyboard carries on to the board; a held key does not press it again; a double tap on Start spends no turn.
    for (const id of ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig']) {
      const page = await t.page();
      await open(page, t.base, '#/' + id);
      await page.locator('.mg-overlay button', { hasText: 'Start' }).focus();
      await page.keyboard.press('Enter');
      t.check(`${id}: Enter on Start puts focus on the board`, await page.evaluate(() => !!document.activeElement?.closest('.mg-board')), await page.evaluate(() => document.activeElement?.className));
      if (id === 'lockpick') {
        await page.locator('.lp-try').focus();
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        t.check('lockpick: a held Enter guesses once', (await page.locator('.lp-history li').count()) === 1, String(await page.locator('.lp-history li').count()));
      }
    }
    const dig = await t.page();
    await open(dig, t.base, '#/dig');
    // in one step, so both halves of the double tap land within the guard however busy the machine is
    await dig.evaluate(() => {
      // made before Start is handled, as a second tap already on its way would be
      const down = new PointerEvent('pointerdown', { button: 0, bubbles: true });
      const click = new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true });
      document.querySelector('.mg-overlay button').click();
      const cell = document.querySelectorAll('.gd-cell')[7];
      cell.dispatchEvent(down);
      cell.dispatchEvent(click);
    });
    t.check('dig: the second half of a double tap digs nothing', ((await dig.locator('.mg-time').textContent()) || '') === '12', await dig.locator('.mg-time').textContent());

    // A pick bonus whose card never showed is not carried to the next game's start card.
    const page = await t.page();
    await open(page, t.base, '#/dig');
    const stray = await page.evaluate(async () => {
      const store = await import('/js/store.js');
      const { dailyPickId } = await import('/js/features/pick.js');
      const { frame } = await import('/js/minigames/frame.js');
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const paid = store.recordArcade(dailyPickId(day), 1, 1).pick;
      const fr = frame({ title: 'x', rules: 'x' });
      fr.show('x', 'x', []);
      const seen = !!fr.el.querySelector('.mg-pick');
      fr.dispose();
      return { paid, seen };
    });
    t.check('a stale pick bonus is not shown on another game', stray.paid > 0 && !stray.seen, JSON.stringify(stray));
  },

  async mgnarrow(t) {
    // On a narrow or short phone the whole board is on screen, and every value stays inside its box.
    const inside = (page, sel) => page.evaluate((s) => {
      const a = document.querySelector(s).getBoundingClientRect();
      const b = document.querySelector('.mg-stage').getBoundingClientRect();
      return { ok: a.left >= b.left - 0.5 && a.right <= b.right + 0.5, a: [Math.round(a.left), Math.round(a.right)], b: [Math.round(b.left), Math.round(b.right)] };
    }, sel);
    const best = { reaction: 415, lockpick: 80, catch: 1040, whack: 1250, echo: 204 };
    for (const [w, h] of [[320, 640], [360, 640], [390, 844]]) {
      const page = await t.page({ width: w, seed: { arcade: { best, plays: 5, counts: { reaction: 1, lockpick: 1, catch: 1, whack: 1, echo: 1 } } } });
      await page.setViewportSize({ width: w, height: h });
      const spill = () => page.$$eval('.mg-stat strong', (els) => els.filter((e) => e.offsetParent).filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      for (const id of Object.keys(best)) {
        await open(page, t.base, '#/' + id);
        const before = await spill();
        await start(page);
        await page.waitForTimeout(150);
        const after = await spill();
        t.check(`${id} at ${w}: the stat values fit their boxes`, before.length === 0 && after.length === 0, JSON.stringify({ before, after }));
      }
      for (const [id, sel, foot] of [['catch', '.gc-field', '.gc-basket'], ['stack', '.st-board', '.st-board'], ['strike', '.hs-gauge', '.hs-gauge']]) {
        await open(page, t.base, '#/' + id);
        await start(page);
        await page.waitForTimeout(150);
        const fit = await inside(page, sel);
        t.check(`${id} at ${w}: the board is inside the stage`, fit.ok, JSON.stringify(fit));
        const low = await page.locator(foot).evaluate((e) => [Math.round(e.getBoundingClientRect().bottom), window.innerHeight]);
        t.check(`${id} at ${w} by ${h}: Start leaves the foot of the board on screen`, low[0] <= low[1], JSON.stringify(low));
        const top = await page.evaluate(() => ({ stage: document.querySelector('.mg-stage').getBoundingClientRect().top, header: document.querySelector('.topbar').getBoundingClientRect().bottom, scrolled: window.scrollY, height: document.querySelector('.topbar').offsetHeight }));
        t.check(`${id} at ${w}: the stage top stays below the header`, top.stage >= top.header - 1, JSON.stringify(top));
      }
      // Start from a page scrolled past the board's top: the board comes back below the header
      await open(page, t.base, '#/stack');
      await page.evaluate(() => { window.scrollTo({ top: 300, behavior: 'instant' }); document.querySelector('.mg-overlay button').click(); });
      t.check(`stack at ${w}: a scrolled page comes back to the board`, await page.evaluate(() => document.querySelector('.mg-stage').getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1));
      await open(page, t.base, '#/catch');
      await start(page);
      await page.locator('.gc-field').dispatchEvent('pointerdown', { clientX: 2000, clientY: 0 });
      const b = await inside(page, '.gc-basket');
      t.check(`catch at ${w}: the basket cannot leave the stage`, b.ok, JSON.stringify(b));
      await open(page, t.base, '#/lockpick');
      await start(page);
      const dials = await page.$$eval('.lp-digit', (els) => els.map((e) => { const cs = getComputedStyle(e); return [Math.round(e.getBoundingClientRect().top), e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)]; }));
      t.check(`lockpick at ${w}: three dials on one row, each with room for its digit`, new Set(dials.map((d) => d[0])).size === 1 && dials.every((d) => d[1] >= 10), JSON.stringify(dials));
    }
  },

  async mgcard(t) {
    // The result card: nothing shows through it, it says where the player stands, and the newest hint is in view.
    const page = await t.page();
    await open(page, t.base, '#/lockpick');
    t.check('the start card shows no level bar', (await page.locator('.mg-standing').count()) === 0);
    await page.evaluate(() => { Math.random = () => 0.999; }); // the code is 999, so guesses of 0 never crack it
    await start(page);
    const guess = async () => {
      for (let i = 0; i < 3; i++) await page.locator('.lp-digit').nth(i).selectOption('0');
      await page.locator('.lp-try').click();
    };
    for (let g = 0; g < 7; g++) await guess();
    const shown = await page.evaluate(() => {
      const list = document.querySelector('.lp-history').getBoundingClientRect();
      const last = document.querySelector('.lp-history li:last-child').getBoundingClientRect();
      return last.top >= list.top - 1 && last.bottom <= list.bottom + 1;
    });
    t.check('lockpick: the newest hint is in view', shown);
    for (let g = 0; g < 3; g++) await guess();
    await finished(page, 5000);
    t.check('lockpick: the count reads 0 when the guesses run out', (await page.locator('.mg-time').textContent()) === '0', await page.locator('.mg-time').textContent());
    t.check('lockpick: the list does not show through the card', (await page.locator('.lp-history').evaluate((e) => getComputedStyle(e).visibility)) === 'hidden');
    const bar = await page.evaluate(async () => {
      const store = await import('/js/store.js');
      const st = store.getState();
      const level = store.levelFor(st.xp);
      const want = ((st.xp - store.xpForLevel(level)) / (store.xpForLevel(level + 1) - store.xpForLevel(level))) * 100;
      return { got: parseFloat(document.querySelector('.mg-overlay .mg-xp i')?.style.width), want, next: document.querySelector('.mg-overlay .mg-next')?.textContent || '' };
    });
    t.check('the result card shows the level bar and the next goal', Math.abs(bar.got - bar.want) <= 1 && /^Next: ./.test(bar.next), JSON.stringify(bar));

    // the frame is light like the rest of the site; only the stage keeps its dark art
    const light = await page.evaluate(() => ({ frame: document.querySelector('.mg').hasAttribute('data-isle'), stage: document.querySelector('.mg-stage').hasAttribute('data-isle'), ink: getComputedStyle(document.querySelector('.mg-head h2')).color }));
    t.check('the title and stats sit on the light page, the stage stays dark', !light.frame && light.stage && light.ink === 'rgb(42, 22, 80)', JSON.stringify(light));

    // Gem Catch says what happened: a catch, then a miss
    const gc = await t.page();
    await open(gc, t.base, '#/catch');
    await gc.evaluate(() => { Math.random = () => 0.5; }); // gems, falling to the middle
    await start(gc);
    await gc.waitForSelector('.gc-pop.good', { timeout: 9000 }).catch(() => {});
    t.check('catch: a caught gem shows +10', ((await gc.locator('.gc-pop.good').first().textContent().catch(() => '')) || '') === '+10');
    await gc.locator('.gc-field').dispatchEvent('pointerdown', { clientX: -500, clientY: 0 }); // the basket to the left wall
    // the flash lasts 350 ms, which a busy machine can miss, so it is recorded as it happens
    await gc.evaluate(() => {
      window.__hurt = null;
      const field = document.querySelector('.gc-field');
      new MutationObserver(() => { if (field.classList.contains('gc-hurt')) window.__hurt = field.querySelectorAll('.gc-pop.bad').length; }).observe(field, { attributes: true, attributeFilter: ['class'] });
    });
    const flashed = await gc.waitForFunction(() => window.__hurt !== null, null, { timeout: 9000 }).then(() => true, () => false);
    t.check('catch: a lost life flashes the field and says so', flashed && (await gc.evaluate(() => window.__hurt)) >= 1);
    await gc.waitForSelector('.gc-field:not(.gc-hurt)', { timeout: 2000 }).catch(() => {});
    t.check('catch: the flash clears', (await gc.locator('.gc-field.gc-hurt').count()) === 0);

    // "Fewer flashes and shakes" keeps the coins and glows off the view
    for (const calm of [true, false]) {
      const p = await t.page({ seed: { settings: { reducedEffects: calm } } });
      await open(p, t.base, '#/memory');
      await p.evaluate(() => {
        window.__coins = [];
        new MutationObserver(() => { const l = document.querySelector('.fx-chip-layer'); if (l) window.__coins.push(getComputedStyle(l).display); }).observe(document.body, { childList: true, subtree: true });
      });
      await start(p);
      await solvePairs(p, false);
      const seen = await p.evaluate(() => [...new Set(window.__coins)]);
      t.check(calm ? 'calm: the coins are not shown' : 'without the setting the coins fly', seen.length === 1 && (seen[0] === 'none') === calm, JSON.stringify(seen));
    }
  },

  async cardontop(t) {
    // The start card covers the board: nothing a board draws (the whack holes' rims) may paint over it.
    const page = await t.page();
    for (const id of ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig']) {
      await open(page, t.base, '#/' + id);
      await page.waitForSelector('.mg-overlay:not([hidden])');
      await page.waitForTimeout(300); // the skins load with the board
      // hit testing follows paint order, so let every board layer be hit and see what is on top of the card
      await page.addStyleTag({ content: '.mg-board, .mg-board *, .mg-board *::before, .mg-board *::after { pointer-events: auto !important; }' });
      const stray = await page.locator('.mg-overlay').evaluate((o) => {
        const r = o.getBoundingClientRect();
        const found = [];
        for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
          const x = r.left + (r.width * i) / 12;
          const y = r.top + (r.height * j) / 12;
          if (y < 0 || y > innerHeight) continue;
          const el = document.elementFromPoint(x, y);
          if (el && !o.contains(el)) found.push(el.className || el.tagName);
        }
        return [...new Set(found)];
      });
      t.check(`${id}: nothing from the board paints over the start card`, stray.length === 0, JSON.stringify(stray.slice(0, 4)));
      // Tab from the back link goes to the card's button, not to the controls the card covers
      await page.locator('.mg-back').focus();
      await page.keyboard.press('Tab');
      const next = await page.evaluate(() => ({ inCard: !!document.activeElement.closest('.mg-overlay'), what: document.activeElement.className }));
      t.check(`${id}: Tab skips the covered board and reaches the card`, next.inCard, next.what);
    }
    // a board that had focus gives it to the result card, and gets it back on Play again
    await open(page, t.base, '#/dig');
    await start(page);
    const cells = page.locator('.gd-cell');
    for (let i = 0; i < 25 && !(await page.locator('.mg-overlay:not([hidden]) h3').count()); i++) { await cells.nth(i).focus(); await page.keyboard.press('Enter'); }
    await finished(page, 5000);
    t.check('the result card takes focus from the covered board', await page.evaluate(() => document.activeElement.classList.contains('mg-overlay')));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    t.check('Tab then Enter on the result plays again, with the board usable', (await page.locator('.mg-overlay').isHidden()) && !(await page.evaluate(() => document.querySelector('.mg-board').inert)));
  },

  async phonewidth(t) {
    const page = await t.page({ phone: true, seed: { history: [{ t: Date.now(), k: 'bet', g: 'dice', a: 500, b: 9500 }], arcade: { best: { whack: 42 }, plays: 1, counts: { whack: 1 } }, games: { dice: { rounds: 120, wagered: 1234500, won: 1200000, biggest: 250000 }, europeanroulette: { rounds: 40, wagered: 400000, won: 380000, biggest: 90000 } } } });
    for (const hash of ['#/progress', '#/arcade', ...MINIGAMES.map((id) => '#/' + id)]) {
      await open(page, t.base, hash);
      const over = await overflow(page);
      t.check(`no sideways scroll at 390px on ${hash}`, over <= 0, `overflow ${over}px`);
    }
    await open(page, t.base, '#/progress');
    for (const cls of ['pg-games', 'pg-bests', 'pg-history']) {
      const over = await page.locator('.' + cls).evaluate((w) => w.scrollWidth - w.clientWidth);
      t.check(`${cls} table fits without its own scroll`, over <= 0, `overflow ${over}px`);
    }
  },
};

// ---- the nine free-play games during a break ------------------------------------------------------
// Each entry: the ways to play, and `prep` (run before the break starts) where a press needs something chosen first.
const press = (name) => ({ name, act: (page) => page.locator('.game button', { hasText: new RegExp(`^${name}$`) }).click() });
const spaceKey = { name: 'Space', act: async (page) => { await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('Space'); } };
const tapCanvas = { name: 'a tap on the board', act: (page) => page.locator('canvas.gs-canvas').click({ position: { x: 100, y: 100 } }) };
const tapFirst = (selector) => ({ name: `a tap on ${selector}`, act: (page) => page.locator(selector).first().click() });
const manualDab = async (page) => {
  await page.locator('.bg-toggle input').uncheck();
  await press('Call').act(page);
};
const FREE_GAMES = {
  bingo: { plays: [press('Call'), press('Auto call'), spaceKey, press('New card'), { ...tapFirst('.bg-cell'), prep: manualDab }, { ...tapFirst('.bg-toggle input'), prep: manualDab }] },
  coinpusher: { physics: true, plays: [press('Drop a coin'), spaceKey, tapCanvas] },
  gembreaker: { physics: true, plays: [press('Launch'), spaceKey, tapCanvas] },
  gemstack: { physics: true, plays: [press('Drop'), spaceKey, tapCanvas] },
  gemswap: { plays: [tapFirst('.gw-cell'), press('Hint'), spaceKey, press('New board')] },
  lottery: { prep: (page) => press('Quick pick').act(page), plays: [press('Draw'), spaceKey] },
  marbles: { physics: true, prep: (page) => page.locator('.mb-pick').first().click(), plays: [press('Start race'), spaceKey] },
  pachinko: { physics: true, plays: [press('Drop a ball'), spaceKey, tapCanvas] },
  penalty: { plays: [tapFirst('.pen-zone')] },
};
// Everything a play would change on the screen: its words, its controls and the balls it has drawn.
const screenNow = () => {
  const game = document.querySelector('.game');
  return JSON.stringify([game.innerText, [...game.querySelectorAll('button')].map((b) => [b.disabled, b.className, b.getAttribute('aria-pressed')]), [...game.querySelectorAll('input')].map((i) => i.checked), game.querySelectorAll('.lt-ball, .bg-chip').length]);
};
const breakNow = async (page) => page.evaluate(`(async () => { const s = await import('/js/store.js'); s.startBreak(30); return (${screenNow})(); })()`);
const lockSaid = async (page) => {
  await page.waitForSelector('.modal', { timeout: 2000 }).catch(() => {});
  return (await page.locator('.modal').count()) === 1 && /on a break/.test((await page.locator('.modal').textContent()) || '');
};
async function freeGame(t, id, seed, { clock } = {}) {
  const page = await t.page({ seed });
  if (clock) await page.clock.install();
  await open(page, t.base, `#/${id}`);
  await page.waitForSelector(`.game.${id}`);
  if (FREE_GAMES[id].physics) {
    await page.waitForFunction(() => window.Matter);
    await page.waitForTimeout(300);
  }
  return page;
}
// Starts a break with the game already open, then plays: the lock must be up and the screen as it was.
async function closedWhenOpen(t, id, play, prep = play.prep || FREE_GAMES[id].prep, o = {}) {
  const page = await freeGame(t, id, {}, o);
  if (prep) await prep(page);
  await page.waitForTimeout(200);
  const before = await breakNow(page);
  await play.act(page);
  if (o.clock) await page.clock.runFor(500);
  await page.waitForTimeout(400);
  const ok = (await lockSaid(page)) && (await page.evaluate(screenNow)) === before;
  await page.context().close();
  return ok ? '' : `${id}: ${play.name}`;
}
// Gem Stack is over after a gem at one end of the swing and a second at the other.
const toppleStack = async (page) => {
  const again = page.locator('.game button', { hasText: 'Play again' });
  for (let i = 0; i < 6 && !(await again.isVisible()); i++) {
    await page.waitForFunction((left) => { const x = Number(document.querySelector('.gs-canvas').dataset.aim); return left ? x <= 125 : x >= 235; }, i % 2 === 0, { timeout: 15000 });
    await press('Drop').act(page);
    await page.waitForFunction(() => [...document.querySelectorAll('.game button')].some((b) => (b.textContent === 'Drop' && !b.disabled) || (b.textContent === 'Play again' && !b.hidden)), null, { timeout: 15000 });
  }
};
// Gem Breaker is over after three balls are lost, with the paddle parked at the side. The page's clock is run forward.
const loseBreaker = async (page) => {
  await page.locator('canvas.gs-canvas').hover({ position: { x: 2, y: 300 } });
  const again = page.locator('.game button', { hasText: 'New game' });
  for (let i = 0; i < 60 && !(await again.isVisible()); i++) {
    await spaceKey.act(page);
    await page.clock.runFor(5000);
  }
};
async function freeGamesOnBreak(t) {
  const ids = Object.keys(FREE_GAMES);
  // a break already running: the load says so, and each game says so again at its first play
  const page = await t.page({ seed: { breakUntil: Date.now() + 3600000 } });
  await open(page, t.base, '#/');
  await page.locator('.modal button', { hasText: 'Back to lobby' }).click();
  const running = [];
  for (const id of ids) {
    await page.evaluate((g) => { location.hash = `#/${g}`; }, id);
    await page.waitForSelector(`.game.${id}`);
    if (FREE_GAMES[id].physics) {
      await page.waitForFunction(() => window.Matter);
      await page.waitForTimeout(300);
    }
    if (FREE_GAMES[id].prep) await FREE_GAMES[id].prep(page);
    const before = await page.evaluate(screenNow);
    await FREE_GAMES[id].plays[0].act(page);
    await page.waitForTimeout(400);
    if (!(await lockSaid(page)) || (await page.evaluate(screenNow)) !== before) running.push(id);
    await page.locator('.modal button', { hasText: 'Back to lobby' }).click({ timeout: 2000 }).catch(() => {});
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForFunction(() => !document.querySelector('.modal') && !document.querySelector('.game'));
  }
  await page.context().close();
  t.check('all nine free-play games are closed during a break', running.length === 0, running.join(', '));

  const open_ = [];
  for (let i = 0; i < ids.length; i += 3) {
    await Promise.all(ids.slice(i, i + 3).map(async (id) => {
      for (const play of FREE_GAMES[id].plays) open_.push(await closedWhenOpen(t, id, play).catch((e) => `${id}: ${play.name} (${e.message.split('\n')[0]})`));
    }));
  }
  open_.push(await closedWhenOpen(t, 'gemstack', press('Play again'), toppleStack));
  open_.push(await closedWhenOpen(t, 'gembreaker', press('New game'), loseBreaker, { clock: true }));
  const leaks = open_.filter(Boolean);
  t.check('a break that starts with a free-play game open stops every way to play it', leaks.length === 0, leaks.join(', '));

  // Bingo's auto caller plays with no press: its next tick shows the lock, calls nothing and stops
  const auto = await freeGame(t, 'bingo', {});
  await press('Auto call').act(auto);
  const called = () => `${document.querySelector('.bingo .gs-score').textContent} balls, ${document.querySelectorAll('.bg-chip').length} chips`;
  const before = await auto.evaluate(`(async () => { const s = await import('/js/store.js'); s.startBreak(30); return (${called})(); })()`);
  await auto.waitForTimeout(2600);
  const after = await auto.evaluate(called);
  const stopped = (await auto.locator('.bingo button[aria-pressed="true"]').count()) === 0;
  t.check('Bingo’s auto caller stops at the break', (await lockSaid(auto)) && after === before && stopped, `${before} then ${after}, stopped ${stopped}`);
  await auto.context().close();

  // an empty purse is no break: nothing here stakes tokens
  const shut = [];
  for (const id of ids) {
    const poor = await freeGame(t, id, { balance: 0 });
    if (FREE_GAMES[id].prep) await FREE_GAMES[id].prep(poor);
    const was = await poor.evaluate(screenNow);
    await FREE_GAMES[id].plays[0].act(poor);
    await poor.waitForTimeout(400);
    if ((await poor.locator('.modal').count()) || (await poor.evaluate(screenNow)) === was) shut.push(id);
    await poor.context().close();
  }
  t.check('an empty purse does not stop the nine free-play games', shut.length === 0, shut.join(', '));
}

// ---- runner -------------------------------------------------------------------------------------
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = {};
  let failed = 0;
  try {
    // a name used twice keeps only the later scenario, silently: two were never run that way (2026-12-23)
    const declared = [...fs.readFileSync(__filename, 'utf8').matchAll(/^  async ([A-Za-z0-9_]+)\(t\)/gm)].map((m) => m[1]);
    const twice = declared.filter((n, k) => declared.indexOf(n) !== k);
    if (twice.length) throw new Error(`scenario names used twice: ${twice.join(', ')}`);
    const [part, parts] = (process.env.FEATURE_PART || '1/1').split('/').map(Number);
    if (!(part >= 1 && part <= parts)) throw new Error(`FEATURE_PART must read like 1/2, not ${process.env.FEATURE_PART}`);
    const names = Object.keys(scenarios).filter((n) => !ONLY.length || ONLY.includes(n)).filter((_, i) => i % parts === part - 1);
    const queue = [...names];
    const took = []; // [seconds, scenario]: the slowest are named at the end, so the run stays inside ten minutes
    const worker = async () => {
      while (queue.length) {
        const name = queue.shift();
        const checks = [];
        const errors = [];
        const contexts = [];
        const scratch = fs.mkdtempSync(path.join(require('os').tmpdir(), 'features-'));
        const t = {
          base,
          scratch,
          check: (label, ok, detail = '') => checks.push(ok ? `PASS ${label}` : `FAIL ${label}${detail ? ' :: ' + detail : ''}`),
          page: async (o = {}) => {
            const ctx = await browser.newContext({ viewport: o.width ? { width: o.width, height: 844 } : o.phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: !!o.touch, ...(o.zone ? { timezoneId: o.zone } : {}), ...(o.locale ? { locale: o.locale } : {}), isMobile: !!o.touch });
            contexts.push(ctx);
            if (o.seed || o.rawSeed) {
              await ctx.addInitScript(([k, s, raw]) => { // seed once, before the app loads; later loads keep what the app saved
                if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem(k, raw ? s : JSON.stringify(s)); }
              }, [KEY, o.seed, !!o.rawSeed]);
            }
            if (o.blockStorage) {
              await ctx.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); }, configurable: true }));
            }
            if (BREAK) {
              await ctx.route('**/js/store.js', async (route) => {
                let body = fs.readFileSync(path.join(ROOT, 'js', 'store.js'), 'utf8');
                if (BREAK === 'best') body = body.replace('state.arcade.best[gameId] = Math.max(prev, score);', '');
                await route.fulfill({ contentType: 'text/javascript', body });
              });
            }
            if (BREAK === 'layout') {
              await ctx.route('**/css/minigames.css', async (route) => {
                const css = fs.readFileSync(path.join(ROOT, 'css', 'minigames.css'), 'utf8');
                await route.fulfill({ contentType: 'text/css', body: css.replace(/\/\* Phone held sideways[\s\S]*$/, '').replace(/\n\s*isolation: isolate;[^\n]*/, '') });
              });
            }
            const page = await ctx.newPage();
            plainText(page);
            page.on('pageerror', (e) => errors.push(e.message));
            return page;
          },
        };
        const began = Date.now();
        try {
          await scenarios[name](t);
        } catch (e) {
          checks.push(`FAIL scenario stopped: ${e.message.split('\n')[0]}`);
        }
        if (errors.length) checks.push(`FAIL page errors: ${errors.slice(0, 3).join(' | ')}`);
        await Promise.all(contexts.map((c) => c.close().catch(() => {})));
        failed += checks.filter((c) => c.startsWith('FAIL')).length;
        report[name] = checks;
        took.push([Math.round((Date.now() - began) / 1000), name]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    const total = took.reduce((sum, [s]) => sum + s, 0);
    console.error(`${took.length} scenarios, ${total} s of scenario time; slowest: ${took.sort((a, b) => b[0] - a[0]).slice(0, 15).map(([s, n]) => `${n} ${s}s`).join(', ')}`);
  } catch (e) {
    report.fatal = e.message;
    failed += 1;
  } finally {
    await browser.close();
    server.close();
    console.log(JSON.stringify(report, null, 1));
    console.log(failed ? `FAILED: ${failed} check(s)` : 'ALL PASSED');
    process.exitCode = failed ? 1 : 0;
  }
});
