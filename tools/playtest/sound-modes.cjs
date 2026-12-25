// The sound modes and the second sound bank (js/sound-modes.js, js/audio-extra.js; art lane, 2026-12-14, the owner: "make tons of new sounds based on
// different modes of the game like jackpot ... the music is just too monotonous").
//
//   node tools/playtest/sound-modes.cjs        (about 45 seconds)
//
// It plays real rounds through the store (placeBet, payout, finishRound) and reads the loop the engine plays:
//   - WORLDS: each of the nine small slots starts its own world's loop, boosts included; the twenty new loops are well formed (eight bars of sixteen
//     steps, notes in range, a chord for each bar).
//   - STREAKS: five losses change nothing, the sixth plays "Late Night" (lowkey); one win ends it; three wins in a row play "On Fire" (hotstreak) and a
//     loss ends it.
//   - STAKES: a stake of 25 plays "High Stakes" (highroller) and a small stake ends it.
//   - WINS: ten times the stake plays "Big Win Party" and, nine seconds later, the screen's own loop is back; thirty times adds the mega-win stinger,
//     a hundred times plays "Jackpot Parade" and the grand jackpot stinger.
//   - SOUNDS ASKED FOR: the bonus sound plays "Free Spins Frenzy", the tension sound plays "The Wire".
//   - SCREENS: a new screen ends a mode; Gumdrop Falls and Vault Rush (which direct their own music) are left alone; the Gem Rush machines and Girls get the modes.
//   - REMAPPING: a reel stop in the vegas slot is that world's stop, a die roll is the dice cup, a chip never sounds the same twice in a row.
//   - EFFECTS: every effect in the table plays without a page error.
// Exit 1 on any failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);
const WORLDS = [
  ['triple', 'Neon Lights Swing'], ['tripleboost', 'Neon Lights Swing'], ['nudge', 'Midnight Highway'], ['wildtriple', 'Palace Gavotte'], ['bellbonus', 'Dusty Piano Rag'],
  ['stardouble', 'Orbit'], ['tworeel', 'Blue Hole'], ['lucky5', 'Clover Reel'], ['cherryscatter', 'Petal Rain'], ['clusterpop', 'Magma Works'],
];
// the puzzle and logic games: four quiet loops, a game and its Boost on the same one (a sample of routes that had no loop before)
const PUZZLES = ['tangle', 'tangleboost', 'waterjugs', 'slidepuzzle', 'mirrormaze', 'hailstone', 'packrip', 'rollingdieboost', 'zigzag', 'oddone'];
const PUZZLE_TITLES = ['Thinking Cap', 'Clockwork', 'Quiet Tiles', 'Brain Gym'];
const MODES = { jackpot: 'Jackpot Parade', bigwin: 'Big Win Party', hotstreak: 'On Fire', lowkey: 'Late Night', highroller: 'High Stakes', suspense: 'The Wire', bonusrush: 'Free Spins Frenzy' };

let prevTangle = null;
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await page.evaluate(async () => { const A = await import('/js/audio.js'); A.setMusic(true); A.setSoundOn(true); window.__sfxLog = []; });
    const go = async (route, ms = 700) => { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await page.waitForTimeout(ms); };
    const now = () => page.evaluate(async () => { const A = await import('/js/audio.js'); return { mode: A.getMode(), track: A.getState().track }; });
    // one finished round through the store, then a moment for the director's check
    const round = async (stake, ret, wait = 220) => {
      await page.evaluate(async ([s, r]) => {
        const S = await import('/js/store.js');
        if (S.getState().balance < s + 500) S.topUp();
        S.placeBet(s);
        if (r > 0) S.payout(r);
        S.finishRound();
      }, [stake, ret]);
      await page.waitForTimeout(wait);
      return now();
    };

    // ---- the worlds ----
    for (const [route, title] of WORLDS) {
      await go(route, 600);
      const n = await now();
      if (n.track !== title) fail(`${route}: plays "${n.track}", expected "${title}"`);
    }
    ok(`worlds: ${WORLDS.length} slot routes start their own loop`);
    const seen = new Set();
    for (const route of PUZZLES) {
      await go(route, 500);
      const n = await now();
      if (!PUZZLE_TITLES.includes(n.track)) fail(`${route}: plays "${n.track}", expected one of the four puzzle loops`);
      seen.add(n.track);
      if (route === 'tangleboost' && n.track !== prevTangle) fail(`tangleboost plays "${n.track}", its base game played "${prevTangle}"`);
      if (route === 'tangle') prevTangle = n.track;
    }
    if (seen.size < 3) fail(`the ${PUZZLES.length} sampled puzzle routes use only ${seen.size} of the four loops`);
    ok(`puzzles: ${PUZZLES.length} routes with no loop before play ${seen.size} of the four puzzle loops, a Boost with its game`);
    const shape = await page.evaluate(async (modes) => {
      const A = await import('/js/audio.js');
      const bad = [];
      const names = ['thinkcap', 'clockwork', 'quiettiles', 'braingym', 'vegas', 'neon', 'royal', 'saloon', 'cosmos', 'deepsea', 'emerald', 'blossom', 'forge', ...Object.keys(modes)];
      for (const k of names) {
        const d = A.TRACK_DEFS[k];
        if (!d) { bad.push(`${k}: missing`); continue; }
        if (d.bars !== 8 || d.chords.length !== 8 || d.melody.length !== 8) bad.push(`${k}: not eight bars`);
        if (!d.melody.every((b) => b.length === 16)) bad.push(`${k}: a melody bar is not 16 steps`);
        if (!d.melody.flat().every((e) => e === null || (Number.isFinite(e.m) && e.m >= 36 && e.m <= 108 && e.len >= 1))) bad.push(`${k}: a melody note is out of range`);
        if (!(d.gain > 0.2 && d.gain < 2) || !(d.bpm >= 60 && d.bpm <= 160)) bad.push(`${k}: gain or tempo`);
        if (d.melody.flat().filter(Boolean).length < 3) bad.push(`${k}: almost no melody`);
        if (modes[k] && d.title !== modes[k]) bad.push(`${k}: title ${d.title}`);
        // the second tune: the same shape, a different set of notes, and the engine's melody reads it on the odd repeat
        const mb = d.melodyB;
        if (!mb || mb.length !== 8 || !mb.every((b) => b.length === 16)) { bad.push(`${k}: no second tune of eight bars of sixteen`); continue; }
        const flat = (m) => JSON.stringify(m.map((b) => Array.from(b)));
        d.bass(d.chords[0], d.chords[1], 0, 0, 0);
        const a0 = flat(d.melody);
        d.bass(d.chords[0], d.chords[1], 0, 0, 1);
        const a1 = flat(d.melody);
        d.bass(d.chords[0], d.chords[1], 0, 0, 2);
        const a2 = flat(d.melody);
        if (a1 !== flat(mb)) bad.push(`${k}: the odd repeat does not play the second tune`);
        if (a0 !== a2) bad.push(`${k}: the even repeats differ`);
        if (a0 === a1) bad.push(`${k}: both tunes are the same`);
      }
      return bad;
    }, MODES);
    for (const b of shape) fail('loop: ' + b);
    // the older loops (the feel lane's) have a second tune derived from the first: same rhythm, other notes, inside the first tune's range; the machines' own signature tunes are left alone
    const older = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const SIGNATURE = /^(candy|candyfree|gem|gemhd|gemcrown|gemjackpot|gemstomp|gemvelvet|vault|vaultbonus)$/;
      const NEW = new Set(['vegas', 'neon', 'royal', 'saloon', 'cosmos', 'deepsea', 'emerald', 'blossom', 'forge', 'jackpot', 'bigwin', 'hotstreak', 'lowkey', 'highroller', 'suspense', 'bonusrush', 'thinkcap', 'clockwork', 'quiettiles', 'braingym']);
      const bad = []; let count = 0;
      for (const [k, d] of Object.entries(A.TRACK_DEFS)) {
        if (NEW.has(k)) continue;
        if (SIGNATURE.test(k)) { if (d.melodyB) bad.push(`${k}: a signature tune was given a second tune`); continue; }
        count++;
        const mb = d.melodyB;
        if (!mb || mb.length !== 8 || !mb.every((b) => b.length === 16)) { bad.push(`${k}: no second tune`); continue; }
        const flat = (m) => JSON.stringify(m.map((b) => Array.from(b)));
        d.bass(d.chords[0], d.chords[1] ?? d.chords[0], 0, 0, 0);
        const a0 = flat(d.melody);
        d.bass(d.chords[0], d.chords[1] ?? d.chords[0], 0, 0, 1);
        const a1 = flat(d.melody);
        if (a1 !== flat(mb)) bad.push(`${k}: the odd repeat does not play the second tune`);
        if (a0 === a1) bad.push(`${k}: both tunes are the same`);
        const A0 = JSON.parse(a0).flat().filter(Boolean);
        const B0 = mb.flat().filter(Boolean);
        if (A0.length !== B0.length) bad.push(`${k}: the second tune has ${B0.length} notes, the first ${A0.length}`);
        const lo = Math.min(...A0.map((e) => e.m)); const hi = Math.max(...A0.map((e) => e.m));
        if (!B0.every((e) => e.m >= lo && e.m <= hi && e.len >= 1)) bad.push(`${k}: a note of the second tune is outside the first tune's range`);
        const diff = B0.filter((e, i) => e.m !== A0[i].m).length;
        if (diff < Math.max(3, A0.length * 0.25)) bad.push(`${k}: only ${diff} of ${A0.length} notes differ`);
      }
      return { bad, count };
    });
    for (const b of older.bad) fail('older loop: ' + b);
    ok(`older loops: ${older.count} loops have a derived second tune, the signature tunes are left alone`);
    ok('loops: twenty new loops are well formed, each with a second tune for its odd repeat');

    // ---- streaks and stakes ----
    await go('dice');
    let n = await now();
    if (n.mode) fail(`dice starts in mode ${n.mode}`);
    for (let i = 0; i < 5; i++) n = await round(100, 0);
    if (n.mode) fail(`after five losses the mode is ${n.mode}`);
    n = await round(100, 0);
    if (n.mode !== 'lowkey' || n.track !== MODES.lowkey) fail(`six losses: mode ${n.mode}, track ${n.track}`);
    n = await round(100, 200);
    if (n.mode) fail(`a win after the losses leaves mode ${n.mode}`);
    n = await round(100, 200);
    if (n.mode) fail(`two wins play mode ${n.mode}`);
    n = await round(100, 200);
    if (n.mode !== 'hotstreak' || n.track !== MODES.hotstreak) fail(`three wins: mode ${n.mode}, track ${n.track}`);
    n = await round(100, 0);
    if (n.mode) fail(`a loss after the streak leaves mode ${n.mode}`);
    ok('streaks: six losses, three wins and what ends them');
    n = await round(3000, 0);
    if (n.mode !== 'highroller' || n.track !== MODES.highroller) fail(`a stake of 30: mode ${n.mode}, track ${n.track}`);
    n = await round(100, 0);
    if (n.mode) fail(`a small stake after high stakes leaves mode ${n.mode}`);
    ok('stakes: a large stake plays High Stakes until a small one');

    // ---- wins ----
    n = await round(100, 1000);
    if (n.mode !== 'bigwin' || n.track !== MODES.bigwin) fail(`ten times: mode ${n.mode}, track ${n.track}`);
    await page.waitForTimeout(9400);
    n = await now();
    if (n.mode) fail(`nine seconds after a big win the mode is still ${n.mode}`);
    if (n.track !== 'Dice Hall') fail(`after the big win the screen's loop did not come back (${n.track})`);
    await page.evaluate(() => { window.__sfxLog.length = 0; });
    n = await round(100, 3000);
    await page.waitForTimeout(1500);
    const log30 = await page.evaluate(() => window.__sfxLog.map((e) => e.name));
    if (n.mode !== 'bigwin') fail(`thirty times: mode ${n.mode}`);
    if (!log30.includes('megawin')) fail(`thirty times: no mega-win stinger (${log30.join(',')})`);
    if (!log30.includes('countup')) fail(`thirty times: no count-up while the banner rolls its amount (${log30.join(',')})`);
    await go('hilo');
    await page.evaluate(() => { window.__sfxLog.length = 0; });
    n = await round(100, 10000);
    await page.waitForTimeout(1500);
    const log100 = await page.evaluate(() => window.__sfxLog.map((e) => `${e.name}`));
    if (n.mode !== 'jackpot' || n.track !== MODES.jackpot) fail(`a hundred times: mode ${n.mode}, track ${n.track}`);
    if (!log100.includes('jackpot')) fail(`a hundred times: no jackpot stinger (${log100.join(',')})`);
    ok('wins: big win, mega win and jackpot play their loop and stinger, and the big win ends');

    // ---- sounds asked for ----
    await go('dice');
    await page.evaluate(async () => { const A = await import('/js/audio.js'); A.sfx('bonus'); });
    await page.waitForTimeout(300);
    n = await now();
    if (n.mode !== 'bonusrush' || n.track !== MODES.bonusrush) fail(`the bonus sound: mode ${n.mode}, track ${n.track}`);
    await go('craps');
    await page.evaluate(async () => { const A = await import('/js/audio.js'); A.sfx('tension', 3000); });
    await page.waitForTimeout(300);
    n = await now();
    if (n.mode !== 'suspense' || n.track !== MODES.suspense) fail(`the tension sound: mode ${n.mode}, track ${n.track}`);
    ok('sounds asked for: bonus and tension change the loop');

    // ---- screens ----
    await go('dice');
    n = await round(100, 10000);
    if (n.mode !== 'jackpot') fail(`setup for the screen change: mode ${n.mode}`);
    await go('blackjack', 500);
    n = await now();
    if (n.mode) fail(`a new screen kept mode ${n.mode}`);
    if (n.track !== 'Card Room') fail(`the new screen's own loop is not playing (${n.track})`);
    await go('gumdropfalls', 900);
    n = await round(100, 10000);
    if (n.mode) fail(`Gumdrop Falls, which directs its own music, got mode ${n.mode}`);
    await go('vaultrush', 900);
    n = await round(100, 10000);
    if (n.mode) fail(`Vault Rush, which directs its own music, got mode ${n.mode}`);
    // the Gem Rush machines and Girls keep one tune for the whole visit, so a big win changes their music (and a jackpot plays its stinger)
    for (const route of ['slots', 'gem3d', 'gemhd', 'girls']) {
      await go(route, 900);
      n = await round(100, 10000);
      if (n.mode !== 'jackpot') fail(`${route}: a 100x win gave mode ${n.mode}, expected jackpot`);
      if (n.track !== 'Jackpot Parade') fail(`${route}: a 100x win plays "${n.track}", expected Jackpot Parade`);
    }
    ok('screens: a new screen ends a mode, Gumdrop Falls and Vault Rush are left alone, the Gem Rush machines and Girls get the modes');

    // ---- a new level plays its flourish (a fresh page: the daily bonus's 25 XP takes level 1 to level 2) ----
    {
      const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
      p2.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
      await p2.goto(base + '#/dice', { waitUntil: 'load' });
      await p2.waitForTimeout(800);
      await p2.evaluate(async () => { const A = await import('/js/audio.js'); A.setSoundOn(true); window.__sfxLog = []; });
      const lv = await p2.evaluate(async () => {
        const S = await import('/js/store.js');
        const before = S.levelFor(S.getState().xp);
        S.claimDailyBonus();
        return { before, after: S.levelFor(S.getState().xp) };
      });
      if (!(lv.after > lv.before)) fail(`the level-up setup did not raise a level (${lv.before} to ${lv.after})`);
      await p2.waitForTimeout(3200);
      const lvLog = await p2.evaluate(() => window.__sfxLog.map((e) => e.name));
      if (!lvLog.includes('levelup')) fail(`a new level played no flourish (${lvLog.join(',')})`);
      await p2.close();
      ok('level up: a new level plays its flourish');
    }

    // ---- a level reached by a round that also earns a stinger: the flourish waits for the stinger instead of being dropped ----
    {
      const p3 = await browser.newPage({ viewport: { width: 390, height: 844 } });
      p3.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
      await p3.goto(base + '#/dice', { waitUntil: 'load' });
      await p3.waitForTimeout(800);
      await p3.locator('h1').first().click(); // a gesture, so the audio runs and effects are really played
      await p3.evaluate(async () => {
        const A = await import('/js/audio.js'), S = await import('/js/store.js');
        A.setSoundOn(true);
        window.__heard = [];
        S.placeBet(100);
        S.payout(10000);
        S.finishRound();
        S.claimDailyBonus();
        // what is playing, sampled: a dropped effect never shows here, though it is asked for
        setInterval(() => { const now = A.effectState(); if (now && window.__heard.at(-1) !== now.name) window.__heard.push(now.name); }, 50);
      });
      // both effects run on the audio clock, which can be behind the page's, so this waits for the flourish rather than a set time
      await p3.waitForFunction(() => window.__heard.includes('levelup'), null, { timeout: 12000 }).catch(() => {});
      const heard = await p3.evaluate(() => window.__heard);
      if (!(heard.indexOf('jackpot') >= 0 && heard.indexOf('levelup') > heard.indexOf('jackpot'))) fail(`a level reached with a jackpot: heard ${heard.join(',')}, expected the jackpot stinger and then the flourish`);
      await p3.close();
      ok('level up: the flourish follows a jackpot stinger');
    }

    // ---- remapping ----
    const rm = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const X = await import('/js/audio-extra.js');
      const table = Object.fromEntries(A.sfxNames().map((k) => [k, 1]));
      const at = (route) => { location.hash = '#/' + route; };
      const out = {};
      at('triple'); out.tick = X.remapSfx('tick', table); out.spin = X.remapSfx('spin', table); out.win = X.remapSfx('win', table); out.lose = X.remapSfx('lose', table);
      at('nudgeboost'); out.boost = X.remapSfx('tick', table);
      at('craps'); out.dice = X.remapSfx('dice', table);
      at('dice'); out.plain = X.remapSfx('lose', table);
      at('craps'); out.crapsLose = X.remapSfx('lose', table); out.crapsPoint = X.remapSfx('chime', table);
      at('coinflip'); out.flip = X.remapSfx('flip', table);
      at('minesboost'); out.mineBust = X.remapSfx('bust', table); out.mineTile = X.remapSfx('tick', table);
      at('crash'); out.crashBust = X.remapSfx('bust', table);
      at('dice'); out.diceBust = X.remapSfx('bust', table); out.diceFlip = X.remapSfx('flip', table);
      const seq = [];
      for (let i = 0; i < 24; i++) seq.push(X.remapSfx('chip', table));
      out.chips = [...new Set(seq)];
      out.chipRepeat = seq.some((v, i) => i && v === seq[i - 1]);
      const cs = [];
      for (let i = 0; i < 24; i++) cs.push(X.remapSfx('cashout', table));
      out.cash = [...new Set(cs)];
      at('hilo'); const cards = []; for (let i = 0; i < 24; i++) cards.push(X.remapSfx('card', table)); out.cards = [...new Set(cards)];
      out.unknown = X.remapSfx('nope', table);
      return out;
    });
    if (rm.tick !== 'w_vegas_stop' || rm.spin !== 'w_vegas_spin' || rm.win !== 'w_vegas_win' || rm.lose !== 'w_vegas_lose') fail(`vegas remap ${JSON.stringify(rm)}`);
    if (rm.boost !== 'w_neon_stop') fail(`a boost does not use its base slot's world (${rm.boost})`);
    if (rm.dice !== 'dicecup') fail(`a die roll is ${rm.dice}`);
    if (rm.crapsLose !== 'sevenout' || rm.crapsPoint !== 'dicepoint') fail(`craps remap: ${rm.crapsLose}, ${rm.crapsPoint}`);
    if (rm.flip !== 'coinflip') fail(`coin flip remap: ${rm.flip}`);
    if (rm.mineBust !== 'mineboom' || rm.mineTile !== 'gemget') fail(`mines remap: ${rm.mineBust}, ${rm.mineTile}`);
    if (rm.crashBust !== 'boom') fail(`crash remap: ${rm.crashBust}`);
    if (rm.diceBust !== 'bust' || rm.diceFlip !== 'flip') fail(`another screen's sounds were remapped (${rm.diceBust}, ${rm.diceFlip})`);
    if (rm.plain !== 'lose') fail(`a plain screen's loss sound changed to ${rm.plain}`);
    if (rm.chips.length < 3 || rm.chipRepeat) fail(`chips: ${rm.chips.join(',')} repeat ${rm.chipRepeat}`);
    if (rm.cash.length < 4) fail(`cash-outs: ${rm.cash.join(',')}`);
    if (rm.cards.length < 3) fail(`card deals: ${rm.cards.join(',')}`);
    if (rm.unknown !== 'nope') fail(`an unknown name is remapped to ${rm.unknown}`);
    ok('remapping: world sounds, dice cup, craps, coin flip, mines, crash, rotating chips, cash-outs and deals');

    // ---- every effect plays ----
    const played = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      let n = 0;
      for (const name of A.sfxNames()) { A.sfx(name, 3); n++; }
      await new Promise((r) => setTimeout(r, 400));
      return n;
    });
    if (played < 120) fail(`only ${played} effects in the table`);
    ok(`effects: ${played} play without error`);
    if (errs.length) fail(`page error ${errs[0]}`);
  } catch (e) {
    fail('crashed: ' + e.message);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures.length ? `\nFAILED: ${failures.length}` : '\nsound-modes: ok');
  process.exit(failures.length ? 1 : 0);
});
