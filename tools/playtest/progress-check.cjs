// Progress check: the saved state and the pure weekly and pick tables. No browser; about a second.
// The save is read by js/store.js in Node with an in-memory localStorage, so each damaged save below is read the way a
// page load reads it. A damaged field must fall back to its default. It must never become a value that locks the floor.
// Run: node tools/playtest/progress-check.cjs   (exits 1 on any failure)
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');

const JS = path.join(__dirname, '..', '..', 'js');
const STORE = pathToFileURL(path.join(JS, 'store.js')).href;
const KEY = 'freeplay.v1';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => void mem.set(k, String(v)),
  removeItem: (k) => void mem.delete(k),
};
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; // store.js saves on pagehide
// achievements.js imports ui.js, which reads the DOM when it loads. This stub lets it load; nothing here draws.
const domStub = new Proxy(function () {}, {
  get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'then' ? undefined : domStub),
  apply: () => domStub,
  construct: () => domStub,
  set: () => true,
});
globalThis.document = domStub;
globalThis.MutationObserver = class { observe() {} disconnect() {} }; // ui.js watches disabled buttons as soon as it loads
// fx.js builds an Image when it loads (through achievements.js); nothing here draws, so an empty image class is enough.
globalThis.Image = class { set src(v) {} };
globalThis.addEventListener = () => {}; // module-level listeners in the imported UI files

let loads = 0;
// Each import is a fresh copy of store.js, which reads the save when it loads, as a page load does.
async function loadModule(raw) {
  if (raw === undefined) mem.delete(KEY);
  else mem.set(KEY, raw);
  return import(`${STORE}?load=${++loads}`);
}
async function load(raw) {
  return (await loadModule(raw)).getState();
}

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = ymd(new Date());
const YESTERDAY = (() => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return ymd(d);
})();

let failed = 0;
let count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n        ${detail}` : ''}`);
}

// A seeded generator, so a failing trial can be run again with the same damage.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const JUNK = [null, '', 'abc', '2026-13-45', 42, -7, 0, 0.5, 1e308, true, false, [], [1, 'x', null], {}, { a: 1 }, 'x'.repeat(200)];
const KINDS = new Set(['bet', 'win', 'claim']);

function firstNonFinite(v, at = '') {
  if (typeof v === 'number') return Number.isFinite(v) ? null : at;
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) {
      const hit = firstNonFinite(v[k], `${at}.${k}`);
      if (hit) return hit;
    }
  }
  return null;
}

// What the game needs from any state it loads, whatever the save held.
function problems(s, keys) {
  const bad = [];
  if (!Number.isInteger(s.balance) || s.balance < 0) bad.push(`balance ${s.balance}`);
  if (!Number.isInteger(s.xp) || s.xp < 0) bad.push(`xp ${s.xp}`);
  if (!Array.isArray(s.history) || s.history.some((e) => !KINDS.has(e.k))) bad.push('history');
  if (!Array.isArray(s.week.games) || !Array.isArray(s.week.claimed)) bad.push('week lists');
  for (const k of keys) if (!(k in s)) bad.push(`missing ${k}`);
  const nonFinite = firstNonFinite(s);
  if (nonFinite) bad.push(`non-finite ${nonFinite}`);
  JSON.stringify(s); // throws on a circular value
  return bad;
}

async function main() {
  const fresh = await load(undefined);
  const base = JSON.parse(JSON.stringify(fresh));
  const KEYS = Object.keys(base);

  // 1. No save: a fresh floor.
  check(
    'no save starts a fresh floor',
    fresh.balance === 10000 && !('roundCap' in fresh) && !('nextRoundCap' in fresh),
    JSON.stringify({ balance: fresh.balance, roundsToday: fresh.roundsToday, hasCap: 'roundCap' in fresh }),
  );

  // 2. A save that is not an object, or not JSON, starts fresh.
  const notSaves = ['42', '"text"', 'null', '[1,2]', 'true', '{"balance":'];
  const freshFails = [];
  for (const raw of notSaves) {
    const s = await load(raw);
    if (s.balance !== 10000) freshFails.push(`${raw} -> balance ${s.balance}`);
  }
  check('a save that is not an object or not JSON starts fresh', freshFails.length === 0, freshFails.join('; '));

  // 3. A save from before the daily round limit was removed: its old cap and any pending change are dropped on load.
  const oldCap = await load(JSON.stringify({ ...base, roundCap: 40, nextRoundCap: 300 }));
  check(
    'an old round cap and its pending change are dropped on load',
    !('roundCap' in oldCap) && !('nextRoundCap' in oldCap),
    JSON.stringify({ roundCap: oldCap.roundCap, nextRoundCap: oldCap.nextRoundCap }),
  );

  // 4. A save that still carries an old cap plays past it: the round count does not stop a bet.
  const pastOldCap = await loadModule(JSON.stringify({ ...base, xp: 0, roundCap: 10, roundsToday: 10 }));
  check(
    'a save with an old round cap still takes a bet past it',
    pastOldCap.placeBet(100) === true && pastOldCap.lockReason() === null,
    JSON.stringify({ lock: pastOldCap.lockReason() && pastOldCap.lockReason().kind }),
  );

  // 5. The round-limit setter is gone from the store.
  const setterGone = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  check('the round-limit setter is gone', typeof setterGone.setRoundCap === 'undefined', typeof setterGone.setRoundCap);

  // 5b. A new break never shortens the one running. The clock is faked, so both sides of midnight can be tried at any hour.
  const SystemDate = Date;
  const clockAt = (h, m) => {
    const d = new SystemDate();
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  let clock = clockAt(10, 0);
  globalThis.Date = class extends SystemDate {
    constructor(...args) {
      super(...(args.length ? args : [clock]));
    }
    static now() {
      return clock;
    }
  };
  try {
    const open = () => loadModule(JSON.stringify({ ...base, xp: 0 }));
    const until = (store) => store.lockReason().until;

    const day = await open();
    const dayStarted = day.startBreak('day');
    const midnight = until(day);
    const halfHour = day.startBreak(30);
    check(
      '30 minutes chosen during a rest-of-today break leaves the rest of today running',
      dayStarted === true && halfHour === false && midnight === clockAt(24, 0) && until(day) === midnight,
      JSON.stringify({ dayStarted, halfHour, midnight, until: until(day) }),
    );

    clock = clockAt(23, 0);
    const twoHours = await open();
    twoHours.startBreak(120); // ends at 01:00 tomorrow
    const dayAfter = twoHours.startBreak('day'); // ends at midnight, which is sooner
    check(
      'near midnight, rest of today does not cut a 2 hour break short',
      dayAfter === false && until(twoHours) === clock + 120 * 60000,
      JSON.stringify({ dayAfter, until: until(twoHours), want: clock + 120 * 60000 }),
    );

    const dayThen = await open();
    dayThen.startBreak('day');
    const longer = dayThen.startBreak(120);
    check(
      'near midnight, 2 hours chosen during a rest-of-today break runs on past midnight',
      longer === true && until(dayThen) === clock + 120 * 60000,
      JSON.stringify({ longer, until: until(dayThen), want: clock + 120 * 60000 }),
    );

    // another tab saved a break and this tab has not heard of it yet: there is no storage event here
    const stale = await open();
    const theirs = clock + 5 * 3600000;
    mem.set(KEY, JSON.stringify({ ...base, xp: 0, breakUntil: theirs }));
    const over = stale.startBreak(30);
    const saved = JSON.parse(mem.get(KEY)).breakUntil;
    check(
      'a longer break saved by another tab is not overwritten',
      over === false && until(stale) === theirs && saved === theirs,
      JSON.stringify({ over, saved, theirs }),
    );
  } finally {
    globalThis.Date = SystemDate;
  }

  // 6. A save from before the lifetime stats and arcade XP keeps what it had and gets zeros for the new counters.
  const older = await load(
    JSON.stringify({ balance: 5000, xp: 120, stats: { rounds: 9 }, arcade: { best: { whack: 300 }, plays: 4 } }),
  );
  check(
    'an older save keeps its progress, gets zeros for new counters and counts the day it is on',
    older.balance === 5000 &&
      older.xp === 120 &&
      older.arcade.best.whack === 300 &&
      older.arcade.plays === 4 &&
      older.stats.rounds === 9 &&
      older.stats.days === 1 &&
      older.arcade.xp === 0,
    JSON.stringify({ balance: older.balance, xp: older.xp, best: older.arcade.best, days: older.stats.days }),
  );

  // 7. Seeded damage: one or two fields of a real save replaced with junk. No trial may throw or leave a field unusable.
  const rand = rng(20261124);
  const failures = [];
  for (let i = 0; i < 400; i++) {
    const save = JSON.parse(JSON.stringify(base));
    const hits = 1 + Math.floor(rand() * 2);
    const changed = [];
    for (let h = 0; h < hits; h++) {
      const k = KEYS[Math.floor(rand() * KEYS.length)];
      save[k] = JUNK[Math.floor(rand() * JUNK.length)];
      changed.push(`${k}=${JSON.stringify(save[k]).slice(0, 30)}`);
    }
    let bad;
    try {
      bad = problems(await load(JSON.stringify(save)), KEYS);
    } catch (err) {
      bad = [`threw ${err.message}`];
    }
    if (bad.length) failures.push(`#${i} ${bad.join(', ')} after ${changed.join(', ')}`);
  }
  check('400 damaged saves load with usable fields', failures.length === 0, failures.slice(0, 4).join('\n        '));

  // 8. Weekly challenges: every one has a goal, a reward and a counter the game can read.
  const { WEEKLY_POOL, weekStart, weekValue, challengesFor } = await import(
    pathToFileURL(path.join(JS, 'features', 'weekly.js')).href
  );
  const emptyWeek = { start: null, rounds: 0, payouts: 0, wagered: 0, chests: 0, xpClaimed: 0, games: [], plays: {}, claimed: [] };
  const badChallenge = WEEKLY_POOL.filter((c) => {
    const v = weekValue(emptyWeek, c);
    return !(c.goal > 0) || !(c.xp > 0) || typeof v !== 'number' || Number.isNaN(v);
  }).map((c) => c.id);
  check('every weekly challenge has a goal, a reward and a readable counter', badChallenge.length === 0, badChallenge.join(', '));

  // 9. Each week offers three different challenges.
  const badWeeks = [];
  for (let i = 0; i < 120; i++) {
    const start = weekStart(new Date(2026, 0, 5 + i * 7, 12));
    const ids = challengesFor(start).map((c) => c.id);
    if (new Set(ids).size !== 3) badWeeks.push(`${start}: ${ids.join('/')}`);
  }
  check('each week offers three different weekly challenges', badWeeks.length === 0, badWeeks.slice(0, 3).join('; '));

  // 10. The daily pick: always one of the pick games, the same for everyone on a day, and every game comes round.
  const { PICK_IDS, dailyPickId } = await import(pathToFileURL(path.join(JS, 'features', 'pick.js')).href);
  const seen = new Set();
  const badPick = [];
  for (let i = 0; i < 400; i++) {
    const day = ymd(new Date(2026, 0, 1 + i));
    const id = dailyPickId(day);
    seen.add(id);
    if (!PICK_IDS.includes(id) || dailyPickId(day) !== id) badPick.push(day);
  }
  check('every day has a pick from the pick list, the same for everyone', badPick.length === 0, badPick.slice(0, 3).join(', '));
  check('the picks come round every pick game in 400 days', seen.size === PICK_IDS.length, `${seen.size} of ${PICK_IDS.length}`);

  // 11. An import that is not a progress export changes nothing.
  const mine = await loadModule(JSON.stringify({ ...base, balance: 5000, xp: 50 }));
  const refused = [
    { format: 'something-else', version: 1, xp: 9999 },
    { format: mine.PROGRESS_FORMAT, version: 2, xp: 9999 },
    null,
    'text',
  ].map((raw) => mine.importProgress(raw));
  const kept = mine.getState();
  check(
    'an import that is not a progress export changes nothing',
    refused.every((r) => r && r.ok === false) && kept.xp === 50 && kept.balance === 5000,
    JSON.stringify({ ok: refused.map((r) => r && r.ok), xp: kept.xp, balance: kept.balance }),
  );

  // 12. A valid export takes the larger lifetime counters, never lowers one, and never carries the balance.
  const merge = await loadModule(
    JSON.stringify({
      ...base,
      balance: 5000,
      xp: 300,
      stats: { ...base.stats, rounds: 40, days: 9 },
      arcade: { ...base.arcade, plays: 12 },
      games: { whack: { rounds: 5, wagered: 500, won: 400, biggest: 200 } },
    }),
  );
  const result = merge.importProgress({
    format: merge.PROGRESS_FORMAT,
    version: 1,
    balance: 99999,
    xp: 800,
    stats: { rounds: 10, days: 30 },
    arcade: { best: {}, plays: 3, counts: {}, recent: {}, xp: 0, lastPlayed: {} },
    games: { whack: { rounds: 2, wagered: 900, won: 100, biggest: 50 }, dice: { rounds: 7, wagered: 0, won: 0, biggest: 0 } },
    achievements: {},
    history: [],
    week: {},
  });
  const merged = merge.getState();
  check(
    'an import takes the larger counters, never lowers one, and never carries the balance',
    result.ok === true &&
      merged.xp === 800 &&
      merged.stats.rounds === 40 &&
      merged.stats.days === 30 &&
      merged.arcade.plays === 12 &&
      merged.games.whack.rounds === 5 &&
      merged.games.whack.wagered === 900 &&
      merged.games.whack.biggest === 200 &&
      merged.games.dice.rounds === 7 &&
      merged.balance === 5000,
    JSON.stringify({ ok: result.ok, xp: merged.xp, stats: merged.stats, plays: merged.arcade.plays, games: merged.games, balance: merged.balance }),
  );

  // 12a. Wagered and won are one record: an import takes them whole from the side that wagered more, per game and in the
  // lifetime stats, so the net between them is one a browser really had. The rounds and biggest wins still take the larger.
  const pairA = await loadModule(
    JSON.stringify({
      ...base,
      stats: { ...base.stats, wagered: 1000, won: 200, rounds: 10 },
      games: { whack: { rounds: 10, wagered: 1000, won: 200, biggest: 300 }, dice: { rounds: 4, wagered: 100, won: 50, biggest: 40 } },
    }),
  );
  pairA.importProgress({
    format: pairA.PROGRESS_FORMAT,
    version: 1,
    arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 0, lastPlayed: {} },
    stats: { wagered: 900, won: 900, rounds: 9 },
    games: { whack: { rounds: 9, wagered: 900, won: 900, biggest: 100 }, dice: { rounds: 2, wagered: 300, won: 0, biggest: 10 } },
    achievements: {},
    history: [],
    week: {},
  });
  const pairM = pairA.getState();
  check(
    'an import takes wagered and won as one pair from the side that wagered more, never a mix of the two',
    pairM.games.whack.wagered === 1000 &&
      pairM.games.whack.won === 200 &&
      pairM.games.whack.rounds === 10 &&
      pairM.games.whack.biggest === 300 &&
      pairM.games.dice.wagered === 300 &&
      pairM.games.dice.won === 0 &&
      pairM.games.dice.rounds === 4 &&
      pairM.stats.wagered === 1000 &&
      pairM.stats.won === 200 &&
      pairM.stats.rounds === 10,
    JSON.stringify({ games: pairM.games, wagered: pairM.stats.wagered, won: pairM.stats.won }),
  );
  const pairB = await loadModule(JSON.stringify({ ...base, stats: { ...base.stats, wagered: 100, won: 50, rounds: 3 }, games: { whack: { rounds: 3, wagered: 100, won: 50, biggest: 5 } } }));
  pairB.importProgress({
    format: pairB.PROGRESS_FORMAT,
    version: 1,
    arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 0, lastPlayed: {} },
    stats: { wagered: 900, won: 100, rounds: 2 },
    games: { whack: { rounds: 2, wagered: 900, won: 100, biggest: 0 } },
    achievements: {},
    history: [],
    week: {},
  });
  const pairBm = pairB.getState();
  check(
    'an import with more wagered takes the whole pair, including the lower won',
    pairBm.games.whack.wagered === 900 && pairBm.games.whack.won === 100 && pairBm.stats.wagered === 900 && pairBm.stats.won === 100 && pairBm.stats.rounds === 3,
    JSON.stringify({ games: pairBm.games, wagered: pairBm.stats.wagered, won: pairBm.stats.won }),
  );
  // a wagered tie is settled by rounds as they were before the import: the file has more rounds, so its won is taken
  const pairT = await loadModule(JSON.stringify({ ...base, stats: { ...base.stats, wagered: 500, won: 100, rounds: 10 } }));
  pairT.importProgress({
    format: pairT.PROGRESS_FORMAT,
    version: 1,
    arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 0, lastPlayed: {} },
    stats: { wagered: 500, won: 900, rounds: 20 },
    games: {},
    achievements: {},
    history: [],
    week: {},
  });
  const pairTm = pairT.getState();
  check(
    'a wagered tie takes the won of the side with more rounds before the import, and the rounds still take the larger',
    pairTm.stats.wagered === 500 && pairTm.stats.won === 900 && pairTm.stats.rounds === 20,
    JSON.stringify({ wagered: pairTm.stats.wagered, won: pairTm.stats.won, rounds: pairTm.stats.rounds }),
  );

  // 12b. A file carries the mini-game XP total, the days each game was last played and today's pick. Its XP is not counted as
  // earned this visit, and an unlock time of 0 or nothing neither re-locks an achievement nor adds one.
  const from = await loadModule(JSON.stringify({ ...base, xp: 200, pickDay: TODAY, arcade: { ...base.arcade, xp: 80, lastPlayed: { whack: TODAY, stack: YESTERDAY } } }));
  const file = JSON.parse(JSON.stringify(from.exportProgress()));
  const into = await loadModule(undefined);
  into.importProgress(file);
  const taken = into.getState();
  const own = await loadModule(JSON.stringify({ ...base, xp: 30, achievements: { 'first-round': 1000 }, arcade: { ...base.arcade, xp: 90, lastPlayed: { stack: TODAY } } }));
  own.importProgress({ ...file, achievements: { 'first-round': null, 'first-win': 0, 'big-hit': -5 } });
  const mixed = own.getState();
  check(
    'an import keeps the mini-game XP, last-played days and pick, adds nothing to this visit, and ignores unlock times of 0',
    taken.arcade.xp === 80 && taken.arcade.lastPlayed.whack === TODAY && taken.arcade.lastPlayed.stack === YESTERDAY && taken.pickDay === TODAY && taken.xp === 200 && into.sessionXp() === 0 &&
      mixed.arcade.xp === 90 && mixed.arcade.lastPlayed.stack === TODAY && own.sessionXp() === 0 && JSON.stringify(mixed.achievements) === '{"first-round":1000}' && own.unlockAchievement('first-round', 10) === false,
    JSON.stringify({ xp: taken.arcade.xp, lastPlayed: taken.arcade.lastPlayed, pick: taken.pickDay, visit: into.sessionXp(), mixed: mixed.arcade, achievements: mixed.achievements }),
  );

  // 13. A reset starts the floor again, and keeps the balance, the lifetime tallies and the achievements.
  const reset = await loadModule(
    JSON.stringify({
      ...base,
      balance: 5000,
      xp: 300,
      achievements: { 'first-win': 123 },
      stats: { ...base.stats, rounds: 40 },
      games: { whack: { rounds: 5, wagered: 500, won: 400, biggest: 200 } },
      arcade: { ...base.arcade, plays: 12, best: { whack: 300 }, xp: 77 },
      history: [{ t: 1, k: 'bet', g: 'whack', a: 100, b: 4900 }],
      dailyBonusDay: TODAY,
      chestDay: TODAY,
    }),
  );
  reset.resetProgress();
  const after = reset.getState();
  check(
    'a reset starts the floor again and keeps the balance, lifetime tallies and achievements',
    after.xp === 0 &&
      after.history.length === 0 &&
      Object.keys(after.arcade.best).length === 0 &&
      after.dailyBonusDay === null &&
      after.chestDay === null &&
      after.balance === 5000 &&
      after.stats.rounds === 40 &&
      after.games.whack.rounds === 5 &&
      after.arcade.xp === 77 &&
      after.achievements['first-win'] === 123,
    JSON.stringify({ xp: after.xp, history: after.history.length, best: after.arcade.best, balance: after.balance }),
  );

  // 13b. A reset opens the chest and the pick again, but a day counts once in the lifetime and weekly counts, even over a reload.
  const { dailyPickId: pickToday } = await import(pathToFileURL(path.join(JS, 'features', 'pick.js')).href);
  let farm = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  const claims = [];
  for (let i = 0; i < 6; i++) {
    claims.push(farm.openChest() > 0 && farm.recordArcade(pickToday(TODAY), 5, 5).pick > 0);
    farm.resetProgress();
    farm = await loadModule(mem.get(KEY));
  }
  const counted = farm.getState();
  check(
    'six chests and picks with resets in one day are paid each time and counted once',
    claims.every(Boolean) && counted.stats.chests === 1 && counted.week.chests === 1 && counted.stats.picks === 1 && counted.stats.chestXp >= 10 && counted.stats.chestXp <= 50,
    JSON.stringify({ claims, chests: counted.stats.chests, week: counted.week.chests, picks: counted.stats.picks, chestXp: counted.stats.chestXp }),
  );

  // 14. The level curve: each level starts where xpForLevel says, and one XP less is the level before.
  const curve = await loadModule(undefined);
  const badLevels = [];
  for (let L = 2; L <= 60; L++) {
    if (curve.levelFor(curve.xpForLevel(L)) !== L || curve.levelFor(curve.xpForLevel(L) - 1) !== L - 1) badLevels.push(L);
  }
  check('each level starts where xpForLevel says, and one XP less is the level before', badLevels.length === 0, `levels ${badLevels.slice(0, 5).join(', ')}`);

  // 15. Daily rewards: the XP bonus and the chest pay once a day, and the pick bonus pays on the first play of its day.
  const pickModule = await import(pathToFileURL(path.join(JS, 'features', 'pick.js')).href);
  const daily = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  const bonus1 = daily.claimDailyBonus();
  const bonus2 = daily.claimDailyBonus();
  const chest1 = daily.openChest();
  const chest2 = daily.openChest();
  const pickId = pickModule.dailyPickId(TODAY);
  const play1 = daily.recordArcade(pickId, 10, 5);
  const pick1 = daily.takePickXp();
  const play2 = daily.recordArcade(pickId, 10, 5);
  const pick2 = daily.takePickXp();
  const got = daily.getState();
  const expectedXp = bonus1 + chest1 + (5 + play1.bonus + play1.pick) + (5 + play2.bonus + play2.pick);
  const dailyOk =
    bonus1 === daily.DAILY_BONUS_XP &&
    bonus2 === 0 &&
    chest1 >= daily.CHEST_MIN_XP &&
    chest1 <= daily.CHEST_MAX_XP &&
    chest2 === 0 &&
    play1.pick === pickModule.PICK_XP &&
    pick1 === pickModule.PICK_XP &&
    play2.pick === 0 &&
    pick2 === 0 &&
    got.xp === expectedXp &&
    got.stats.chests === 1 &&
    got.stats.picks === 1;
  check(
    'daily rewards pay once a day: the bonus, the chest and the pick',
    dailyOk,
    JSON.stringify({ bonus1, bonus2, chest1, chest2, pick1, pick2, play1, play2, xp: got.xp, expectedXp }),
  );

  // 16. A weekly challenge pays its XP once, and only when it is done.
  const rounds25 = WEEKLY_POOL.find((c) => c.id === 'rounds25');
  const thisWeek = (rounds) => ({ start: weekStart(), rounds, payouts: 0, wagered: 0, chests: 0, xpClaimed: 0, games: [], plays: {}, claimed: [] });
  const short = await loadModule(JSON.stringify({ ...base, xp: 0, week: thisWeek(10) }));
  const unfinished = short.claimWeekly(rounds25);
  const finished = await loadModule(JSON.stringify({ ...base, xp: 0, week: thisWeek(25) }));
  const paid = finished.claimWeekly(rounds25);
  const again = finished.claimWeekly(rounds25);
  const won = finished.getState();
  const weeklyOk =
    unfinished === 0 &&
    short.getState().xp === 0 &&
    paid === rounds25.xp &&
    again === 0 &&
    won.xp === rounds25.xp &&
    won.week.xpClaimed === rounds25.xp &&
    won.week.claimed.includes(rounds25.id);
  check(
    'a weekly challenge pays its XP once, and only when it is done',
    weeklyOk,
    JSON.stringify({ unfinished, paid, again, xp: won.xp, xpClaimed: won.week.xpClaimed, claimed: won.week.claimed }),
  );

  // 17. Chip history keeps the newest HISTORY_MAX entries, oldest first. Each bet is paid back out, so the balance holds.
  const ledger = await loadModule(JSON.stringify({ ...base, history: [] }));
  let placed = 0;
  for (let i = 0; i < 125; i++) {
    if (ledger.placeBet(100)) placed++;
    ledger.payout(100);
  }
  const entries = ledger.getState().history;
  const inOrder = entries.every((e, i) => i === 0 || entries[i - 1].t <= e.t);
  const historyOk =
    placed === 125 &&
    entries.length === ledger.HISTORY_MAX &&
    entries[0].k === 'bet' &&
    entries[entries.length - 1].k === 'win' &&
    entries.every((e) => e.a === 100) &&
    inOrder &&
    ledger.getState().balance === 10000;
  check(
    'chip history keeps the newest entries, oldest first',
    historyOk,
    JSON.stringify({ placed, length: entries.length, max: ledger.HISTORY_MAX, first: entries[0] && entries[0].k, last: entries[entries.length - 1] && entries[entries.length - 1].k }),
  );

  // 18. A save the game wrote loads back unchanged, after the actions a player takes.
  // The paths where two states differ, so a failing check names the field.
  function differences(a, b, at = '') {
    if (a === b) return [];
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) {
      return [`${at || 'state'}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`];
    }
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => differences(a[k], b[k], at ? `${at}.${k}` : k));
  }
  const trip = await loadModule(JSON.stringify({ ...base, xp: 0, week: thisWeek(25) }));
  trip.placeBet(100);
  trip.payout(250);
  trip.recordArcade(pickModule.dailyPickId(TODAY), 40, 12);
  trip.claimDailyBonus();
  trip.openChest();
  trip.claimWeekly(rounds25);
  const reloaded = (await loadModule(mem.get(KEY))).getState();
  const diffs = differences(trip.getState(), reloaded);
  check('a save the game wrote loads back unchanged', diffs.length === 0, diffs.slice(0, 4).join('\n        '));

  // 19. An achievement unlocks once: a repeat unlock returns false, pays nothing and keeps the first unlock time.
  const ach = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  const first = ach.unlockAchievement('first-win', 25);
  const firstTime = ach.getState().achievements['first-win'];
  const repeatUnlock = ach.unlockAchievement('first-win', 99);
  const afterRepeat = ach.getState();
  const earlier = await loadModule(JSON.stringify({ ...base, xp: 0, achievements: { 'first-win': 1000 } }));
  const earlierAgain = earlier.unlockAchievement('first-win', 25);
  const earlierState = earlier.getState();
  const achOk =
    first === true &&
    typeof firstTime === 'number' &&
    firstTime > 0 &&
    repeatUnlock === false &&
    afterRepeat.xp === 25 &&
    afterRepeat.achievements['first-win'] === firstTime &&
    earlierAgain === false &&
    earlierState.xp === 0 &&
    earlierState.achievements['first-win'] === 1000;
  check(
    'an achievement unlocks once and keeps its first unlock time',
    achOk,
    JSON.stringify({ first, repeatUnlock, xp: afterRepeat.xp, time: afterRepeat.achievements['first-win'], earlierAgain, earlierXp: earlierState.xp }),
  );

  // 20. Arcade records: a game keeps its best, its play count and its last five scores, oldest first.
  const arcade = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  for (const score of [5, 9, 3, 12, 7, 1, 4]) arcade.recordArcade('whack', score, 0);
  const records = arcade.getState().arcade;
  const recordOk =
    records.best.whack === 12 &&
    records.counts.whack === 7 &&
    records.plays === 7 &&
    JSON.stringify(records.recent.whack) === JSON.stringify([3, 12, 7, 1, 4]);
  check(
    'an arcade game keeps its best, its play count and its last five scores',
    recordOk,
    JSON.stringify({ best: records.best.whack, counts: records.counts.whack, plays: records.plays, recent: records.recent.whack }),
  );

  // 21. Clearing recent scores empties every game's last five, and keeps the bests, play counts and lifetime XP.
  const cleared = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  cleared.recordArcade('whack', 40, 6);
  cleared.recordArcade('stack', 9, 3);
  const beforeClear = JSON.parse(JSON.stringify(cleared.getState().arcade)); // a copy: clearing edits the live object
  cleared.clearRecentScores();
  const afterClear = cleared.getState().arcade;
  const clearOk =
    JSON.stringify(beforeClear.recent.whack) === '[40]' &&
    JSON.stringify(afterClear.recent) === '{}' &&
    afterClear.best.whack === 40 &&
    afterClear.best.stack === 9 &&
    afterClear.counts.whack === 1 &&
    afterClear.plays === 2 &&
    afterClear.xp === beforeClear.xp &&
    afterClear.xp > 0;
  check(
    'clearing recent scores keeps the bests, play counts and lifetime XP',
    clearOk,
    JSON.stringify({ recentBefore: beforeClear.recent, recentAfter: afterClear.recent, best: afterClear.best, xp: afterClear.xp }),
  );

  // 23. Rounds are counted, not capped: 500 finished rounds in a day leave bets open and the lock screen shows no limit.
  const manyRounds = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  for (let i = 0; i < 500; i++) manyRounds.finishRound();
  const betAfter500 = manyRounds.placeBet(100);
  check(
    '500 rounds in a day leave bets open, with no round limit',
    manyRounds.getState().roundsToday === 500 && betAfter500 === true && manyRounds.lockReason() === null,
    JSON.stringify({ rounds: manyRounds.getState().roundsToday, betAfter500, lock: manyRounds.lockReason() && manyRounds.lockReason().kind }),
  );

  // 24. Lifetime counters add up: wagered and won sum the bets and payouts, and biggestWin is the most one round won.
  const lifeTotals = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  lifeTotals.placeBet(100);
  lifeTotals.payout(1000);
  lifeTotals.finishRound();
  lifeTotals.placeBet(300);
  lifeTotals.payout(250);
  lifeTotals.finishRound();
  const lifetime = lifeTotals.getState().stats;
  check(
    'lifetime counters add up: wagered, won and the biggest win',
    lifetime.wagered === 400 && lifetime.won === 1250 && lifetime.biggestWin === 900 && lifetime.wins === 1,
    JSON.stringify({ wagered: lifetime.wagered, won: lifetime.won, biggestWin: lifetime.biggestWin, wins: lifetime.wins }),
  );

  // 24b. A push is not a win: the stake back unlocks neither Winner nor Big hit and counts no weekly payout; a return above
  // the stake does. Two bets in one round are one stake; part of a stake back is not a win either.
  const { ACHIEVEMENTS: winDefs } = await import(pathToFileURL(path.join(JS, 'features', 'achievements.js')).href);
  const winMet = (s) => ['first-win', 'big-hit'].filter((id) => winDefs.find((a) => a.id === id).test(s)).join();
  const tbl = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 100000 }));
  const play = (bets, returns) => {
    for (const bet of bets) tbl.placeBet(bet);
    for (const ret of returns) tbl.payout(ret);
    tbl.finishRound();
    const s = tbl.getState();
    return { met: winMet(s), wins: s.stats.wins, best: s.stats.biggestWin, week: s.week.payouts };
  };
  tbl.setCurrentGame('dice');
  const push = play([5000], [5000]);
  const doubled = play([2000, 2000], [4000]); // blackjack: doubled, then a push
  const part = play([5000], [1000]);
  const slots = play([1000], [400, 600]); // two payouts that only give the stake back
  const float = play([100], [100.00000000000001]);
  const winner = play([5000], [10000]);
  const game = tbl.getState().games.dice;
  check(
    'a push or part of the stake back is not a win; a return above the stake is',
    [push, doubled, part, slots, float].every((r) => r.met === '' && r.wins === 0 && r.best === 0 && r.week === 0) &&
      winner.met === 'first-win,big-hit' && winner.wins === 1 && winner.best === 5000 && winner.week === 1 && game.biggest === 5000 && game.won === 21100.00000000000001,
    JSON.stringify({ push, doubled, part, slots, float, winner, game }),
  );

  // 24c. Several rounds in flight (Plinko's balls) are each settled against their own stake, in whatever order they land.
  const balls = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 100000 }));
  for (const bet of [1000, 200, 500]) balls.placeBet(bet);
  const land = (stake, ret) => {
    if (ret > 0) balls.payout(ret);
    balls.finishRound({ stake });
    return `${balls.getState().stats.wins}/${balls.getState().stats.biggestWin}`;
  };
  const landed = [land(200, 600), land(500, 500), land(1000, 900)];
  balls.placeBet(100);
  balls.payout(150);
  balls.finishRound();
  const afterBalls = balls.getState().stats;
  check(
    'balls in flight are each settled against their own stake',
    landed.join() === '1/400,1/400,1/400' && afterBalls.wins === 2 && afterBalls.biggestWin === 400,
    JSON.stringify({ landed, wins: afterBalls.wins, best: afterBalls.biggestWin }),
  );

  // 24d. A round left unfinished on another screen is dropped by the next bet; one that finishes late still has its stake.
  const left = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 100000 }));
  left.setCurrentGame('scratch');
  left.placeBet(5000); // left before the card was scratched
  left.setCurrentGame('dice');
  left.placeBet(100);
  left.payout(200);
  left.finishRound();
  const dropped = left.getState().stats.wins;
  left.placeBet(5000); // the screen is left during the animation, and the round finishes behind the lobby
  left.setCurrentGame(null);
  left.payout(5000);
  left.finishRound();
  const late = left.getState().stats.wins;
  check('a round left unfinished is dropped by the next bet, and a late finish still has its stake', dropped === 1 && late === 1, JSON.stringify({ dropped, late }));

  // 25. The Add button: under the daily amount it adds the top-up at once, never at or above it, and it clears the broke lock.
  const lowPurse = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 5000 }));
  const addedLow = lowPurse.topUp();
  const fullPurse = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 10000 }));
  const addedFull = fullPurse.topUp();
  const broke = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 0 }));
  const brokeBefore = broke.lockReason() && broke.lockReason().kind;
  broke.topUp();
  check(
    'the Add button adds the top-up under the daily amount, never at or above it, and clears the broke lock',
    addedLow === 10000 &&
      lowPurse.getState().balance === 15000 &&
      addedFull === 0 &&
      fullPurse.getState().balance === 10000 &&
      brokeBefore === 'broke' &&
      broke.lockReason() === null,
    JSON.stringify({ addedLow, addedFull, brokeBefore, after: broke.getState().balance }),
  );

  // 26. A break closes the tables until it ends.
  const onBreak = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  onBreak.startBreak(5);
  const betDuring = onBreak.placeBet(100);
  const reasonDuring = onBreak.lockReason();
  const breakOver = await loadModule(JSON.stringify({ ...base, xp: 0, breakUntil: Date.now() - 1000 }));
  const betAfter = breakOver.placeBet(100);
  check(
    'a break closes the tables until it ends',
    betDuring === false &&
      reasonDuring !== null &&
      reasonDuring.kind === 'break' &&
      betAfter === true &&
      breakOver.getState().balance === 9900,
    JSON.stringify({ betDuring, kind: reasonDuring && reasonDuring.kind, betAfter, balance: breakOver.getState().balance }),
  );

  // 27. The daily coins top the balance up to DAILY_COINS once a day, and never take a larger balance down.
  const coins = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 2000, claimedDay: YESTERDAY }));
  const topUp = coins.claimDaily();
  const topUpAgain = coins.claimDaily();
  const rich = await loadModule(JSON.stringify({ ...base, xp: 0, balance: 12000, claimedDay: YESTERDAY }));
  const richClaim = rich.claimDaily();
  const coinsOk =
    topUp === coins.DAILY_COINS - 2000 &&
    topUpAgain === 0 &&
    coins.getState().balance === coins.DAILY_COINS &&
    coins.getState().stats.dailyClaims === 1 &&
    richClaim === 0 &&
    rich.getState().balance === 12000;
  check(
    'the daily coins top the balance up to the daily amount once a day, and never take it down',
    coinsOk,
    JSON.stringify({ topUp, topUpAgain, balance: coins.getState().balance, richClaim, richBalance: rich.getState().balance }),
  );

  // 28. The Turbo and Auto switch: turning it off works at once and turns Turbo off; turning it back on waits until tomorrow.
  const quick = await loadModule(JSON.stringify({ ...base, xp: 0, turbo: true }));
  const offResult = quick.setQuickAllowed(false);
  const afterOff = quick.getState();
  const onResult = quick.setQuickAllowed(true);
  const afterOn = quick.getState();
  const tomorrowQuick = await loadModule(JSON.stringify({ ...base, xp: 0, day: YESTERDAY, quickAllowed: false, nextQuickAllowed: true }));
  const quickOk =
    offResult.allowed === false &&
    afterOff.quickAllowed === false &&
    afterOff.turbo === false &&
    onResult.pending === true &&
    afterOn.quickAllowed === false &&
    afterOn.nextQuickAllowed === true &&
    tomorrowQuick.getState().quickAllowed === true &&
    tomorrowQuick.getState().nextQuickAllowed === null;
  check(
    'turning Turbo and Auto off works at once, and turning them back on waits until tomorrow',
    quickOk,
    JSON.stringify({ offResult, onResult, afterOff: { quickAllowed: afterOff.quickAllowed, turbo: afterOff.turbo }, tomorrow: tomorrowQuick.getState().quickAllowed }),
  );

  // 29. A new day adds one to stats.days, clears roundsToday, and keeps the lifetime counters.
  const newDay = await loadModule(
    JSON.stringify({ ...base, xp: 0, day: YESTERDAY, roundsToday: 40, stats: { ...base.stats, days: 4, rounds: 90 } }),
  );
  const dayState = newDay.getState();
  check(
    'a new day adds one to stats.days, clears roundsToday, and keeps the lifetime counters',
    dayState.stats.days === 5 && dayState.roundsToday === 0 && dayState.stats.rounds === 90 && dayState.day === TODAY,
    JSON.stringify({ days: dayState.stats.days, roundsToday: dayState.roundsToday, rounds: dayState.stats.rounds, day: dayState.day }),
  );

  // 29b. Days on the floor counts the first day too: no save reads 1, a save from yesterday that still says 0 reads 2, and
  // the seventh day, not the eighth, meets Week on the floor.
  const { ACHIEVEMENTS: defs } = await import(pathToFileURL(path.join(JS, 'features', 'achievements.js')).href);
  const weekOnFloor = defs.find((a) => a.id === 'days-7');
  const newFloor = await loadModule(undefined);
  const day1 = newFloor.getState().stats.days;
  const stale = await load(JSON.stringify({ ...base, day: YESTERDAY, stats: { ...base.stats, days: 0 } }));
  // A save written today by code that did not count the first day: the floor has been open on one day, not none.
  const sameDay = (await load(JSON.stringify({ ...base, day: TODAY, stats: { ...base.stats, days: 0, rounds: 3 } }))).stats.days;
  newFloor.claimDailyBonus(); // writes the save
  const walk = [day1];
  const met = [weekOnFloor.test(newFloor.getState())];
  for (let d = 2; d <= 7; d++) {
    const s = await load(JSON.stringify({ ...JSON.parse(mem.get(KEY)), day: YESTERDAY })); // the next day's page load
    walk.push(s.stats.days);
    met.push(weekOnFloor.test(s));
    mem.set(KEY, JSON.stringify(s));
  }
  check(
    'days on the floor counts the first day: 1 to 7 over seven days, and Week on the floor is met on the seventh',
    day1 === 1 && sameDay === 1 && stale.stats.days === 2 && walk.join() === '1,2,3,4,5,6,7' && met.join() === 'false,false,false,false,false,false,true',
    JSON.stringify({ day1, sameDay, stale: stale.stats.days, walk, met }),
  );

  // 30. A new week clears this week's counters and claimed challenges, and keeps the lifetime stats and the arcade bests.
  const newWeek = await loadModule(
    JSON.stringify({
      ...base,
      xp: 0,
      week: { start: '2000-01-03', rounds: 25, payouts: 2, wagered: 500, chests: 1, xpClaimed: 40, games: ['whack'], plays: { whack: 3 }, claimed: ['rounds25'] },
      stats: { ...base.stats, rounds: 90 },
      arcade: { ...base.arcade, best: { whack: 300 }, plays: 3 },
    }),
  );
  const weekState = newWeek.getState();
  check(
    'a new week clears this week and keeps the lifetime stats and arcade bests',
    weekState.week.start === weekStart() &&
      weekState.week.rounds === 0 &&
      weekState.week.claimed.length === 0 &&
      weekState.week.xpClaimed === 0 &&
      weekState.stats.rounds === 90 &&
      weekState.arcade.best.whack === 300,
    JSON.stringify({ start: weekState.week.start, rounds: weekState.week.rounds, claimed: weekState.week.claimed, lifetimeRounds: weekState.stats.rounds, best: weekState.arcade.best }),
  );

  // 31. An import from this week takes the larger weekly counters and the union of claimed challenges and games;
  // a file from another week leaves this week alone.
  const thisWeekStart = weekStart();
  const weekImport = await loadModule(
    JSON.stringify({
      ...base,
      xp: 0,
      week: { start: thisWeekStart, rounds: 30, payouts: 1, wagered: 900, chests: 1, xpClaimed: 40, games: ['whack'], plays: { whack: 2 }, claimed: ['rounds25'] },
    }),
  );
  const sameWeek = weekImport.importProgress({
    format: weekImport.PROGRESS_FORMAT,
    version: 1,
    week: { start: thisWeekStart, rounds: 12, payouts: 4, wagered: 1500, chests: 0, xpClaimed: 80, games: ['dice', 'whack'], plays: { whack: 1, dice: 5 }, claimed: ['payouts5'] },
  });
  const sameState = weekImport.getState().week;
  weekImport.importProgress({
    format: weekImport.PROGRESS_FORMAT,
    version: 1,
    week: { start: '2000-01-03', rounds: 999, payouts: 99, wagered: 99999, chests: 9, xpClaimed: 999, games: ['stack'], plays: { stack: 9 }, claimed: ['arcade5'] },
  });
  const afterOther = weekImport.getState().week;
  const sorted = (list) => [...list].sort().join(',');
  const weekImportOk =
    sameWeek.ok === true &&
    sameState.rounds === 30 &&
    sameState.payouts === 4 &&
    sameState.wagered === 1500 &&
    sameState.chests === 1 &&
    sameState.xpClaimed === 80 &&
    sorted(sameState.claimed) === 'payouts5,rounds25' &&
    sorted(sameState.games) === 'dice,whack' &&
    sameState.plays.whack === 2 &&
    sameState.plays.dice === 5 &&
    afterOther.rounds === 30 &&
    afterOther.wagered === 1500 &&
    sorted(afterOther.claimed) === 'payouts5,rounds25' &&
    sorted(afterOther.games) === 'dice,whack' &&
    afterOther.plays.stack === undefined;
  check(
    'an import from this week takes the larger weekly counters; another week leaves this week alone',
    weekImportOk,
    JSON.stringify({ sameState, afterOther }),
  );

  // 32. The daily challenge: ten rounds in one day make it ready, and it pays its XP once a day.
  const short10 = await loadModule(JSON.stringify({ ...base, xp: 0, roundsToday: 9 }));
  const notReady = short10.claimChallenge();
  const ten = await loadModule(JSON.stringify({ ...base, xp: 0, roundsToday: 10 }));
  const isReady = ten.challenge().ready;
  const challengeXp = ten.claimChallenge();
  const challengeAgain = ten.claimChallenge();
  const challengeOk =
    notReady === 0 &&
    short10.getState().xp === 0 &&
    isReady === true &&
    challengeXp === ten.CHALLENGE_XP &&
    challengeAgain === 0 &&
    ten.getState().xp === ten.CHALLENGE_XP &&
    ten.challenge().done === true;
  check(
    'the daily challenge is ready at ten rounds and pays its XP once a day',
    challengeOk,
    JSON.stringify({ notReady, isReady, challengeXp, challengeAgain, xp: ten.getState().xp }),
  );

  // 33. The Arcade sort and the mini-game settings survive a reload; a value that is not valid is dropped on load.
  const prefs = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  prefs.setArcadeSort({ key: 'week', dir: 'desc' });
  prefs.setSetting('quietToasts', true);
  const reloadedPrefs = (await loadModule(mem.get(KEY))).getState();
  const invalid = (await loadModule(JSON.stringify({ ...base, xp: 0, arcadeSort: { key: 'chips', dir: 'up' }, settings: { reducedEffects: 'yes', quietToasts: true } }))).getState();
  const prefsOk =
    JSON.stringify(reloadedPrefs.arcadeSort) === '{"key":"week","dir":"desc"}' &&
    reloadedPrefs.settings.quietToasts === true &&
    invalid.arcadeSort === null &&
    invalid.settings.reducedEffects === false &&
    invalid.settings.quietToasts === true;
  check(
    'the Arcade sort and settings survive a reload; an invalid value is dropped on load',
    prefsOk,
    JSON.stringify({ sort: reloadedPrefs.arcadeSort, settings: reloadedPrefs.settings, invalid: { sort: invalid.arcadeSort, settings: invalid.settings } }),
  );

  // 34. The achievement table: unique ids, whole XP of zero or more, a test that returns a boolean on a fresh save,
  // and a group for every achievement (groupOf is never 'Other').
  const achievements = await import(pathToFileURL(path.join(JS, 'features', 'achievements.js')).href);
  const table = achievements.ACHIEVEMENTS;
  const ids = table.map((a) => a.id);
  const tableProblems = [];
  if (new Set(ids).size !== ids.length) tableProblems.push('duplicate ids');
  for (const a of table) {
    if (!Number.isInteger(a.xp) || a.xp < 0) tableProblems.push(`${a.id}: xp ${a.xp}`);
    let testOk = false;
    try {
      testOk = typeof a.test === 'function' && typeof a.test(fresh) === 'boolean';
    } catch {
      testOk = false;
    }
    if (!testOk) tableProblems.push(`${a.id}: test`);
    if (achievements.groupOf(a.id) === 'Other') tableProblems.push(`${a.id}: no group`);
  }
  check(
    'the achievement table is complete: unique ids, whole XP, a boolean test, and a group for each',
    tableProblems.length === 0,
    tableProblems.slice(0, 5).join('; '),
  );

  // 35. Level titles: every level from 1 to 60 has a title, and the title thresholds rise from level 1.
  const levels = await import(pathToFileURL(path.join(JS, 'features', 'levels.js')).href);
  const untitled = [];
  for (let L = 1; L <= 60; L++) {
    const title = levels.levelTitle(L);
    if (typeof title !== 'string' || title.trim() === '') untitled.push(L);
  }
  const thresholds = levels.LEVEL_TITLES.map(([level]) => level);
  const risingFromOne = thresholds[0] === 1 && thresholds.every((v, i) => i === 0 || v > thresholds[i - 1]);
  check(
    'every level from 1 to 60 has a title, and the thresholds rise from level 1',
    untitled.length === 0 && risingFromOne,
    `untitled: ${untitled.slice(0, 5).join(', ')}; thresholds: ${thresholds.join(', ')}`,
  );

  // 36. Every pick game is an arcade game with a name and a blurb, so the pick line can name it.
  const arcadeMod = await import(pathToFileURL(path.join(JS, 'features', 'arcade.js')).href);
  const arcadeIds = new Set(arcadeMod.ARCADE_GAMES.map((g) => g.id));
  const notArcade = pickModule.PICK_IDS.filter((id) => !arcadeIds.has(id));
  const unnamed = arcadeMod.ARCADE_GAMES.filter((g) => !g.name || !g.blurb).map((g) => g.id);
  check(
    'every pick game is an arcade game with a name and a blurb',
    notArcade.length === 0 && unnamed.length === 0,
    `not arcade: ${notArcade.join(', ')}; unnamed: ${unnamed.join(', ')}`,
  );

  // 37. The week calendar, for every day of 2026: weekStart is a Monday, daysLeftInWeek counts 7 on a Monday down to 1 on a
  // Sunday, and nextWeekStart is seven days after weekStart. Dates are read and written in local time, as the game does.
  const calendar = await import(pathToFileURL(path.join(JS, 'features', 'weekly.js')).href);
  const calendarProblems = [];
  for (let i = 0; i < 365; i++) {
    const at = new Date(2026, 0, 1 + i, 12); // noon, so no time-zone shift can move the day
    const start = calendar.weekStart(at);
    const startDay = new Date(`${start}T12:00:00`);
    if (startDay.getDay() !== 1) calendarProblems.push(`${start} is not a Monday`);
    const expectedNext = new Date(startDay);
    expectedNext.setDate(expectedNext.getDate() + 7);
    if (calendar.nextWeekStart(at) !== ymd(expectedNext)) calendarProblems.push(`next week after ${ymd(at)}`);
    const expectedLeft = at.getDay() === 0 ? 1 : 8 - at.getDay(); // Monday 7, Tuesday 6 … Saturday 2, Sunday 1
    if (calendar.daysLeftInWeek(at) !== expectedLeft) calendarProblems.push(`days left on ${ymd(at)}`);
  }
  check(
    'the week calendar agrees for every day of 2026: Monday starts, days left, and the next week',
    calendarProblems.length === 0,
    calendarProblems.slice(0, 4).join('; '),
  );

  // 38. Soak: 60 simulated days of random play through the store's own calls. Each day the saved state must load back
  // unchanged, every field must stay usable, the history must stay capped, and the lifetime counters must never fall.
  // The clock is replaced for the run (Date.now and new Date()), so each day is a real calendar day, and restored after.
  const RealDate = Date;
  let clockMs = new RealDate(2026, 0, 5, 12).getTime();
  class SoakDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(clockMs);
    }
    static now() {
      return clockMs;
    }
  }
  const soakProblems = [];
  globalThis.Date = SoakDate;
  try {
    const roll = rng(20261124);
    const pick = (list) => list[Math.floor(roll() * list.length)];
    const soak = await loadModule(JSON.stringify({ ...base, xp: 0 }));
    const soakGames = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
    const soakAchievements = ['first-win', 'big-hit', 'rounds-100'];
    let last = soak.getState();
    // What the run reached on any day (a reset can clear a figure again, so the end state is not enough).
    const reached = { history: 0, plays: false, dailyClaims: false, chests: false };
    for (let day = 0; day < 60; day++) {
      clockMs = new RealDate(2026, 0, 5 + day, 12).getTime(); // noon, one calendar day after the last
      soak.claimDaily(); // the balance top-up, once a day
      for (let n = 0; n < 40; n++) {
        const r = roll();
        if (r < 0.3) soak.placeBet(100 + Math.floor(roll() * 5) * 100);
        else if (r < 0.5) soak.payout(Math.floor(roll() * 400));
        else if (r < 0.6) soak.finishRound({ fast: roll() < 0.2, auto: roll() < 0.1 });
        else if (r < 0.7) soak.recordArcade(pick(soakGames), Math.floor(roll() * 150), Math.floor(roll() * 40));
        else if (r < 0.75) soak.claimDailyBonus();
        else if (r < 0.8) soak.openChest();
        else if (r < 0.85) soak.claimChallenge();
        else if (r < 0.9) soak.claimWeekly(pick(WEEKLY_POOL));
        else if (r < 0.94) soak.unlockAchievement(pick(soakAchievements), Math.floor(roll() * 30));
        else soak.setRealityMinutes(pick([10, 20, 30, 60]));
        // After every action, the text the game last saved must load back to the live state.
        const afterAction = (await loadModule(mem.get(KEY))).getState();
        const actionDiffs = differences(soak.getState(), afterAction);
        if (actionDiffs.length && soakProblems.length < 10) soakProblems.push(`day ${day}, action ${n}: save differs at ${actionDiffs[0]}`);
      }
      const now = soak.getState();
      reached.history = Math.max(reached.history, now.history.length);
      reached.plays ||= now.arcade.plays > 0;
      reached.dailyClaims ||= now.stats.dailyClaims > 0;
      reached.chests ||= now.stats.chests > 0;
      const reloaded = (await loadModule(mem.get(KEY))).getState();
      const diffs = differences(now, reloaded);
      if (diffs.length) soakProblems.push(`day ${day}: save differs at ${diffs[0]}`);
      const bad = problems(now, KEYS);
      if (now.history.length > soak.HISTORY_MAX) bad.push(`history ${now.history.length}`);
      if (bad.length) soakProblems.push(`day ${day}: ${bad.join(', ')}`);
      if (now.xp < last.xp || now.stats.rounds < last.stats.rounds || now.stats.wagered < last.stats.wagered || now.stats.won < last.stats.won) {
        soakProblems.push(`day ${day}: a lifetime counter fell`);
      }
      last = now;
      // Every ten days, the progress moves to a fresh browser: the receiver must end with at least the sender's lifetime figures.
      if (day % 10 === 9) {
        const sent = soak.getState();
        const exported = JSON.parse(JSON.stringify(soak.exportProgress()));
        const receiver = await loadModule(JSON.stringify({ ...base, xp: 0 }));
        const result = receiver.importProgress(exported);
        const got = receiver.getState();
        const lower = [];
        if (!result || result.ok !== true) lower.push('import refused');
        if (got.xp < sent.xp) lower.push(`xp ${got.xp} < ${sent.xp}`);
        for (const k of Object.keys(sent.stats)) if (got.stats[k] < sent.stats[k]) lower.push(`stats.${k}`);
        if (got.arcade.plays < sent.arcade.plays) lower.push('arcade.plays');
        for (const [id, g] of Object.entries(sent.games)) if ((got.games[id]?.rounds || 0) < g.rounds) lower.push(`games.${id}.rounds`);
        for (const id of Object.keys(sent.achievements)) if (!(id in got.achievements)) lower.push(`achievement ${id}`);
        if (lower.length) soakProblems.push(`day ${day}: the transfer lowered ${lower.slice(0, 3).join(', ')}`);
      }
      // Every twenty days, the progress is reset: XP and history clear, and the lifetime figures stay.
      if (day % 20 === 19) {
        const before = soak.getState();
        soak.resetProgress();
        const after = soak.getState();
        const kept =
          JSON.stringify(after.stats) === JSON.stringify(before.stats) &&
          JSON.stringify(after.games) === JSON.stringify(before.games) &&
          JSON.stringify(after.achievements) === JSON.stringify(before.achievements) &&
          after.balance === before.balance;
        if (after.xp !== 0 || after.history.length !== 0 || !kept) soakProblems.push(`day ${day}: a reset did not keep the lifetime figures`);
        last = after; // a reset lowers XP on purpose, so the counters are compared again from here
      }
    }
    // The run must reach the paths it exists to test, or a clean result proves nothing.
    if (reached.history < soak.HISTORY_MAX || !reached.plays || !reached.dailyClaims || !reached.chests) {
      soakProblems.push(
        `the soak did not reach every path: history ${reached.history}, plays ${reached.plays}, daily claims ${reached.dailyClaims}, chests ${reached.chests}`,
      );
    }
  } finally {
    globalThis.Date = RealDate;
  }
  check(
    '60 simulated days of play keep the save, the fields and the counters sound',
    soakProblems.length === 0,
    soakProblems.slice(0, 4).join('\n        '),
  );

  // 39. Games most played first, the chip ledger newest first, and session XP counts only the XP earned since this load.
  const order = await loadModule(JSON.stringify({ ...base, xp: 40 }));
  order.setCurrentGame('slots');
  order.placeBet(100);
  order.finishRound();
  order.finishRound();
  order.setCurrentGame('dice');
  for (let i = 0; i < 3; i++) {
    order.placeBet(100);
    order.finishRound();
  }
  order.setCurrentGame('keno');
  for (let i = 0; i < 3; i++) {
    order.placeBet(500);
    order.finishRound();
  }
  const gameOrder = order.getGameStats().map((g) => g.id).join(',');
  order.setCurrentGame(null);
  order.payout(250);
  const orderLedger = order.getHistory();
  const sessionBefore = order.sessionXp();
  const xpNow = order.getState().xp;
  const reloadedOrder = await loadModule(mem.get(KEY));
  const orderOk =
    gameOrder === 'keno,dice,slots' &&
    orderLedger[0].k === 'win' &&
    orderLedger[0].a === 250 &&
    orderLedger[1].k === 'bet' &&
    sessionBefore > 0 &&
    sessionBefore === xpNow - 40 &&
    reloadedOrder.sessionXp() === 0;
  check(
    'games most played first, the ledger newest first, and session XP counts only this load',
    orderOk,
    JSON.stringify({ gameOrder, newest: orderLedger[0], before: orderLedger[1] && orderLedger[1].k, sessionBefore, xpNow, reloaded: reloadedOrder.sessionXp() }),
  );

  // 40. The reality check: due after the set minutes of play, cleared when acknowledged, and never due at zero minutes.
  const reality = await loadModule(JSON.stringify({ ...base, xp: 0, realityMinutes: 20 }));
  for (let i = 0; i < 1199; i++) reality.tickSecond();
  const notYetDue = reality.realityDue();
  reality.tickSecond();
  const isDue = reality.realityDue();
  reality.ackReality();
  const clearedByAck = reality.realityDue();
  for (let i = 0; i < 1200; i++) reality.tickSecond();
  const dueAgain = reality.realityDue();
  reality.setRealityMinutes(0);
  for (let i = 0; i < 5000; i++) reality.tickSecond();
  const neverDue = reality.realityDue();
  check(
    'the reality check comes due after the set minutes, clears on acknowledgement, and never comes due at zero',
    notYetDue === false && isDue === true && clearedByAck === false && dueAgain === true && neverDue === false,
    JSON.stringify({ notYetDue, isDue, clearedByAck, dueAgain, neverDue }),
  );

  // 42. Quick Draw taps: a lifetime counter (addLifetime, one per timed tap), kept across a reload and carried by a transfer.
  const tapper = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  const tapsAtStart = tapper.getState().stats.taps;
  for (let i = 0; i < 35; i++) tapper.addLifetime('taps', 1);
  const tapsReloaded = (await loadModule(mem.get(KEY))).getState().stats.taps;
  const tapsReceiver = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  tapsReceiver.importProgress(JSON.parse(JSON.stringify(tapper.exportProgress())));
  check(
    'Quick Draw taps count over all games, stay across a reload, and travel in a transfer',
    tapsAtStart === 0 && tapper.getState().stats.taps === 35 && tapsReloaded === 35 && tapsReceiver.getState().stats.taps === 35,
    JSON.stringify({ tapsAtStart, taps: tapper.getState().stats.taps, tapsReloaded, receiver: tapsReceiver.getState().stats.taps }),
  );

  // 43. Gem Dig's fields: the hard field is 7 by 7 with five gems and twenty digs, worth 150 (on screen only once the audit
  // allows); the classic field, which players get, is unchanged.
  const digField = await import(pathToFileURL(path.join(JS, 'minigames', 'dig-field.js')).href);
  const { FIELDS, FIELD_NAME, digScore, fieldPerfect, placeGemsIn } = digField;
  const hardRules =
    FIELDS.hard.size === 7 &&
    FIELDS.hard.gems === 5 &&
    FIELDS.hard.digs === 20 &&
    fieldPerfect(FIELDS.hard) === 150 &&
    digScore(5) === 150 &&
    digScore(0) === 0;
  const classicRules = FIELD_NAME === 'classic' && FIELDS.classic.size === 5 && FIELDS.classic.gems === 3 && fieldPerfect(FIELDS.classic) === 90;
  const hardGems = [...placeGemsIn(FIELDS.hard, rng(2026))];
  const hardPlaced = hardGems.length === 5 && new Set(hardGems).size === 5 && hardGems.every((c) => Number.isInteger(c) && c >= 0 && c < 49);
  check(
    'Gem Dig: the hard field is 7 by 7 with five gems and twenty digs, worth 150; the classic field stays on screen',
    hardRules && classicRules && hardPlaced,
    JSON.stringify({ hardPerfect: fieldPerfect(FIELDS.hard), classicPerfect: fieldPerfect(FIELDS.classic), hardGems, FIELD_NAME }),
  );

  // 44. Lockpick guesses and Gem Echo rounds cleared: lifetime counters that count up, stay across a reload, and travel in a transfer.
  const lifeCount = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  for (let i = 0; i < 40; i++) lifeCount.addLifetime('guesses', 1);
  for (let i = 0; i < 12; i++) lifeCount.addLifetime('echoRounds', 1);
  const lifeReloaded = (await loadModule(mem.get(KEY))).getState().stats;
  const lifeReceiver = await loadModule(JSON.stringify({ ...base, xp: 0 }));
  lifeReceiver.importProgress(JSON.parse(JSON.stringify(lifeCount.exportProgress())));
  const lifeRecv = lifeReceiver.getState().stats;
  const lifeSent = lifeCount.getState().stats;
  check(
    'Lockpick guesses and Gem Echo rounds count up, stay across a reload, and travel in a transfer',
    lifeSent.guesses === 40 && lifeSent.echoRounds === 12 && lifeReloaded.guesses === 40 && lifeReloaded.echoRounds === 12 && lifeRecv.guesses === 40 && lifeRecv.echoRounds === 12,
    JSON.stringify({ sent: [lifeSent.guesses, lifeSent.echoRounds], reloaded: [lifeReloaded.guesses, lifeReloaded.echoRounds], receiver: [lifeRecv.guesses, lifeRecv.echoRounds] }),
  );

  const stack = await import(pathToFileURL(path.join(JS, 'minigames', 'stack.js')).href);
  // Every height's slab, moving at 60 frames a second from anywhere, is inside the perfect window on at least one frame as
  // it passes the spot.
  const steppedOver = [];
  for (let score = 0; score <= 60; score++) {
    const speed = stack.slabSpeed(score);
    const step = speed / 60;
    for (let phase = 0; phase < 1; phase += 0.05) {
      const nearest = Math.min(...Array.from({ length: 80 }, (_, k) => Math.abs((phase + k) * step - 100)));
      if (nearest > stack.perfectWindow(speed)) { steppedOver.push(score); break; }
    }
  }
  check('Stack Tower: no slab speed steps over the perfect window at 60 frames a second', steppedOver.length === 0, steppedOver.join(', '));

  // Gem Dig's hints: gems at the top left corner, the middle and the cell right of the middle of the classic field.
  const hintField = digField.FIELDS.classic;
  const hintGems = new Set([0, 12, 13]);
  const touching = [1, 6, 7, 4, 24, 12, 18].map((i) => digField.gemsTouching(hintField, hintGems, i));
  check('Gem Dig: a cell counts the gems on its sides and corners, not itself, and not across an edge', JSON.stringify(touching) === JSON.stringify([1, 2, 2, 0, 0, 1, 2]), JSON.stringify(touching));

  console.log(`\n${count - failed} of ${count} checks passed.`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
