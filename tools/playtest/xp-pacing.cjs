// XP pacing: how fast a player levels up from the store's own XP sources, and a check that the model matches the store.
// Table rounds pay 1 XP each. The daily XP bonus (25), the chest (10 to 50), the challenge (30, after 10 rounds in a day)
// and the arcade pick (10, once a day) are fixed sources. Arcade plays pay the XP each game gives, plus 15 for the first
// play of each game. The arcade XP per play is an assumption (a parameter below); the store's own numbers are what the
// check compares. No browser, no screen: about a second. Run: node tools/playtest/xp-pacing.cjs (exits 1 on a mismatch).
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
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
// One fixed day for the whole run, so the daily sources are all open once and the day never rolls over mid-check.
const RealDate = Date;
const clockMs = new RealDate(2026, 0, 5, 12).getTime();
class FixedDate extends RealDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(clockMs);
  }
  static now() {
    return clockMs;
  }
}
globalThis.Date = FixedDate;
const DAY = '2026-01-05';

let loads = 0;
async function loadModule(raw) {
  if (raw === undefined) mem.delete(KEY);
  else mem.set(KEY, raw);
  return import(`${STORE}?pacing=${++loads}`);
}

// The profiles: what one ordinary day holds. Steady state means every first-play bonus has been paid already.
const PROFILES = [
  { name: 'light', rounds: 10, plays: 2, playXp: 15 },
  { name: 'typical', rounds: 40, plays: 4, playXp: 15 },
  { name: 'heavy', rounds: 300, plays: 10, playXp: 25 },
];
const LEVELS = [5, 10, 20];

async function main() {
  const pick = await import(pathToFileURL(path.join(JS, 'features', 'pick.js')).href);
  const fresh = await loadModule(undefined);
  const base = JSON.parse(JSON.stringify(fresh.getState()));
  const CHEST_AVG = (fresh.CHEST_MIN_XP + fresh.CHEST_MAX_XP) / 2;

  // 1. One simulated first day, through the store: every source is paid once, and the XP added is the sum of the parts.
  const day = await loadModule(JSON.stringify({ ...base, xp: 0, day: DAY, claimedDay: DAY }));
  const pickId = pick.dailyPickId(DAY);
  const games = [pickId, ...pick.PICK_IDS.filter((id) => id !== pickId).slice(0, 3)];
  const start = day.getState().xp;
  const bonus = day.claimDailyBonus();
  const chest = day.openChest();
  for (let i = 0; i < 40; i++) day.finishRound();
  const challenge = day.claimChallenge();
  let arcadeXp = 0;
  const plays = [];
  for (const id of games) {
    const r = day.recordArcade(id, 10, 15);
    plays.push({ id, bonus: r.bonus, pick: r.pick });
    arcadeXp += 15 + r.bonus + r.pick;
  }
  const gained = day.getState().xp - start;
  const parts = 40 + bonus + chest + challenge + arcadeXp;

  const problems = [];
  if (bonus !== fresh.DAILY_BONUS_XP) problems.push(`daily bonus ${bonus}`);
  if (challenge !== fresh.CHALLENGE_XP) problems.push(`challenge ${challenge}`);
  if (chest < fresh.CHEST_MIN_XP || chest > fresh.CHEST_MAX_XP) problems.push(`chest ${chest}`);
  if (gained !== parts) problems.push(`the day added ${gained} XP, the parts add to ${parts}`);

  // 2. Weekly challenges: three a week. Claiming all three on a fully met week must pay the sum of their rewards.
  const weekly = await import(pathToFileURL(path.join(JS, 'features', 'weekly.js')).href);
  const thisWeek = weekly.weekStart();
  const threeChallenges = weekly.challengesFor(thisWeek);
  const fullWeek = { start: thisWeek, rounds: 1e6, payouts: 1e6, wagered: 1e6, chests: 0, xpClaimed: 0, games: ['a', 'b', 'c', 'd', 'e'], plays: {}, claimed: [] };
  const weekRun = await loadModule(JSON.stringify({ ...base, xp: 0, day: DAY, claimedDay: DAY, week: fullWeek }));
  const weekXpBefore = weekRun.getState().xp;
  const weekPaid = threeChallenges.reduce((sum, c) => sum + weekRun.claimWeekly(c), 0);
  const weekAdded = weekRun.getState().xp - weekXpBefore;
  const weekModel = threeChallenges.reduce((sum, c) => sum + c.xp, 0);
  if (weekPaid !== weekModel || weekAdded !== weekModel) {
    problems.push(`the week's three challenges paid ${weekPaid} and added ${weekAdded} XP, the rewards add to ${weekModel}`);
  }
  // The average week over seven consecutive weeks (the pool cycles), spread over seven days.
  let sevenWeeks = 0;
  for (let i = 0; i < 7; i++) {
    sevenWeeks += weekly.challengesFor(weekly.weekStart(new RealDate(2026, 0, 5 + i * 7, 12))).reduce((sum, c) => sum + c.xp, 0);
  }
  const weeklyPerDay = sevenWeeks / 7 / 7;

  // 3. Days to each level at each profile's steady daily XP. The XP needed for a level is the store's own curve.
  const daily = PROFILES.map((p) => {
    const xp = p.rounds + fresh.DAILY_BONUS_XP + (p.rounds >= fresh.CHALLENGE_ROUNDS ? fresh.CHALLENGE_XP : 0) + CHEST_AVG + p.plays * p.playXp + (p.plays > 0 ? pick.PICK_XP : 0) + weeklyPerDay;
    return { ...p, xp: Math.round(xp), days: LEVELS.map((L) => Math.ceil(fresh.xpForLevel(L) / xp)) };
  });

  console.log(`First day, through the store: ${gained} XP = ${40} rounds + ${bonus} bonus + ${chest} chest + ${challenge} challenge + ${arcadeXp} arcade (${plays.map((p) => `${p.id}${p.pick ? ' pick' : ''}`).join(', ')}).`);
  console.log('');
  console.log('Steady day (XP a day, then the days to reach each level at that pace; chest at its average):');
  console.log(`  ${'profile'.padEnd(9)}${'rounds'.padStart(8)}${'plays'.padStart(7)}${'XP a day'.padStart(10)}${LEVELS.map((L) => `  level ${L}`.padStart(10)).join('')}`);
  for (const p of daily) {
    console.log(`  ${p.name.padEnd(9)}${String(p.rounds).padStart(8)}${String(p.plays).padStart(7)}${String(p.xp).padStart(10)}${p.days.map((d) => `${d} days`.padStart(10)).join('')}`);
  }
  console.log('');
  console.log(`Weekly challenges add about ${weeklyPerDay.toFixed(1)} XP a day (three a week, averaged over seven weeks), included above.`);
  console.log(`Not counted: achievements (one-time XP) and the first-play bonus after the first day.`);

  if (problems.length) {
    console.log('');
    for (const p of problems) console.log(`FAIL  ${p}`);
    process.exitCode = 1;
  } else {
    console.log('');
    console.log('ok    the store adds up: each source pays what the model says');
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
