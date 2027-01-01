// Wallet, stats, self-limits and player progress. Everything lives in this browser's localStorage:
// there is no account, no purchase and no cash-out. Coins come from the daily tokens and the Add button under DAILY_COINS.
// Progress (XP, level, achievements, chip history, arcade bests, daily bonus) never adds dollar tokens.

const KEY = 'freeplay.v1';
export const DAILY_COINS = 10000;
export const TOP_UP_COINS = 10000; // the Add button adds this much (₿100.00) at once, while the purse is under DAILY_COINS
export const MIN_BET = 100;
export const DAILY_BONUS_XP = 25;
export const HISTORY_MAX = 200;
export const CHALLENGE_ROUNDS = 10;
export const CHALLENGE_XP = 30;

const pad = (n) => String(n).padStart(2, '0');
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const nextMidnight = () => {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.getTime();
};

/** Level L starts at 25 × (L−1)² XP: level 2 at 25, level 3 at 100, level 5 at 400, level 10 at 2025. */
export const levelFor = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 25)) + 1;
export const xpForLevel = (level) => 25 * (level - 1) ** 2;

import { weekStart, weekValue } from './features/weekly.js';
import { dailyPickId, PICK_XP } from './features/pick.js';

const freshWeek = () => ({ start: weekStart(), rounds: 0, payouts: 0, wagered: 0, chests: 0, xpClaimed: 0, games: [], plays: {}, claimed: [] });

const fresh = () => ({
  balance: DAILY_COINS,
  day: today(),
  claimedDay: today(),
  roundsToday: 0,
  realityMinutes: 20,
  breakUntil: 0,
  quickAllowed: true, // master switch for Turbo and Auto spins; switching it back ON only applies tomorrow
  nextQuickAllowed: null,
  turbo: false,
  // won: every token paid back, stakes included. wins: rounds that paid more than they took. biggestWin: the most one won.
  stats: { wagered: 0, won: 0, wins: 0, rounds: 0, seconds: 0, biggestWin: 0, fastRounds: 0, autoRounds: 0, dailyClaims: 0, chests: 0, chestXp: 0, picks: 0, days: 0, gems: 0, pairs: 0, taps: 0, cracks: 0, crowns: 0, slabs: 0, perfects: 0, guesses: 0, echoRounds: 0, memoryGames: 0, catchGames: 0, reactionGames: 0, lockpickGames: 0, quickest: 0, chestBest: 0, bonuses: 0, digFull: 0 },
  xp: 0,
  achievements: {}, // id -> unlock time; achievements are never removed
  history: [], // chip ledger, oldest first: { t, k: 'bet' | 'win' | 'claim', g: game id, a: amount, b: balance after }
  historyCut: false, // true once the cap has dropped a move, so the oldest kept day may be missing some (a full ledger alone does not say so)
  arcade: { best: {}, plays: 0, counts: {}, recent: {}, xp: 0, lastPlayed: {}, bestOn: {} }, // best score, play count, the last five scores, lifetime mini-game XP, the day each game was last played and the day its best was set
  arcadeSort: null, // the Arcade table's sort: { key: 'best' | 'plays', dir: 'asc' | 'desc' }, or null for the list order
  dailyBonusDay: null, // the day the XP daily bonus was last claimed
  challengeDay: null, // the day today's challenge was claimed
  chestDay: null, // the day the daily chest was opened
  lastGame: null, // the mini-game played most recently, for the lobby's Continue link
  pickDay: null, // the day today's arcade pick bonus was claimed
  chestCounted: null, // the day a progress reset took chestDay away: that day's chest is already in the counts
  bonusCounted: null, // the same for dailyBonusDay
  pickCounted: null, // the same for pickDay
  week: freshWeek(), // this calendar week's counters for the weekly challenges, and the ids already claimed
  lastWeek: null, // what the last week with any play came to (see rollover)
  games: {}, // lifetime tallies per game id: { rounds, wagered, won, biggest }. Lifetime stats, so reset progress keeps them.
  settings: { reducedEffects: false, quietToasts: false }, // mini-games: fewer flashes and shakes (the system reduce-motion setting is always honoured too)
});

function rollover(s) {
  if (!s.week || s.week.start !== weekStart()) {
    // what the week just ended came to, for the Progress page to look back on; a week with no play leaves the one before
    const w = s.week;
    if (w?.start && (w.rounds > 0 || w.games?.length)) s.lastWeek = { start: w.start, rounds: w.rounds || 0, games: (w.games || []).length, xp: w.xpClaimed || 0 };
    s.week = freshWeek();
  }
  if (s.day !== today()) {
    s.day = today();
    s.roundsToday = 0;
    s.stats.days = Math.max(1, s.stats.days || 0) + 1; // days on the floor: each new local day, the first one included
    if (s.nextQuickAllowed != null) {
      s.quickAllowed = s.nextQuickAllowed;
      s.nextQuickAllowed = null;
    }
  }
  return s;
}

// A saved value is kept only if it has the right shape. Anything else falls back to its default, field by field, so one
// damaged field does not throw away the rest of the save. Nothing here can make a number into a string or add up a list.
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, d, lo = 0, hi = Infinity) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const flag = (v, d) => (typeof v === 'boolean' ? v : d);
/** A real calendar date as YYYY-MM-DD: "9999-99-99" has the shape and is no day. */
const day = (v, d) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return d;
  const t = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(v) ? v : d;
};
// Upper limits no real player reaches: past them a save was damaged, and the screens would print 1e+300 or Invalid Date.
const TOTAL_MAX = 1e12;
const SCORE_MAX = 999999; // no mini-game reaches a million, and the Best box holds six digits
const TIME_MAX = 4102444800000; // the year 2100 in milliseconds
const KINDS = new Set(['bet', 'win', 'claim']);

function sanitize(raw, base) {
  const out = { ...base };
  out.balance = Math.floor(num(raw.balance, base.balance, 0, 1e12));
  out.day = day(raw.day, base.day);
  out.claimedDay = day(raw.claimedDay, base.claimedDay);
  out.roundsToday = Math.floor(num(raw.roundsToday, 0, 0, 1e6));
  out.realityMinutes = Math.floor(num(raw.realityMinutes, base.realityMinutes, 0, 1440));
  out.breakUntil = num(raw.breakUntil, 0, 0);
  out.quickAllowed = flag(raw.quickAllowed, base.quickAllowed);
  out.nextQuickAllowed = raw.nextQuickAllowed === true ? true : null;
  out.turbo = flag(raw.turbo, false);
  out.xp = Math.floor(num(raw.xp, 0, 0, 1e12));
  out.dailyBonusDay = raw.dailyBonusDay == null ? null : day(raw.dailyBonusDay, null);
  out.challengeDay = raw.challengeDay == null ? null : day(raw.challengeDay, null);
  out.chestDay = raw.chestDay == null ? null : day(raw.chestDay, null);
  out.lastGame = typeof raw.lastGame === 'string' && raw.lastGame.length < 40 ? raw.lastGame : null;
  out.pickDay = raw.pickDay == null ? null : day(raw.pickDay, null);
  out.chestCounted = raw.chestCounted == null ? null : day(raw.chestCounted, null);
  out.bonusCounted = raw.bonusCounted == null ? null : day(raw.bonusCounted, null);
  out.pickCounted = raw.pickCounted == null ? null : day(raw.pickCounted, null);
  out.stats = { ...base.stats };
  if (isObj(raw.stats)) for (const k of Object.keys(base.stats)) out.stats[k] = num(raw.stats[k], base.stats[k], 0, TOTAL_MAX);
  out.arcade = { best: {}, plays: 0, counts: {}, recent: {}, xp: 0, lastPlayed: {}, bestOn: {} };
  if (isObj(raw.arcade)) out.arcade.xp = Math.floor(num(raw.arcade.xp, 0, 0, 1e9));
  if (isObj(raw.arcade)) {
    out.arcade.plays = Math.floor(num(raw.arcade.plays, 0, 0, TOTAL_MAX));
    for (const key of ['lastPlayed', 'bestOn']) {
      if (isObj(raw.arcade[key])) for (const [id, v] of Object.entries(raw.arcade[key])) if (day(v, null) && id.length < 40) out.arcade[key][id] = v;
    }
    if (isObj(raw.arcade.best)) for (const [id, v] of Object.entries(raw.arcade.best)) out.arcade.best[id] = num(v, 0, 0, SCORE_MAX);
    if (isObj(raw.arcade.counts)) for (const [id, v] of Object.entries(raw.arcade.counts)) out.arcade.counts[id] = Math.floor(num(v, 0, 0, TOTAL_MAX));
    if (isObj(raw.arcade.recent)) for (const [id, list] of Object.entries(raw.arcade.recent)) {
      if (Array.isArray(list)) out.arcade.recent[id] = list.map((v) => num(v, null, 0, SCORE_MAX)).filter((v) => v !== null).slice(-5);
    }
  }
  out.arcadeSort = isObj(raw.arcadeSort) && ['best', 'plays', 'name', 'week'].includes(raw.arcadeSort.key) && ['asc', 'desc'].includes(raw.arcadeSort.dir) ? { key: raw.arcadeSort.key, dir: raw.arcadeSort.dir } : null;
  out.settings = { ...base.settings };
  if (isObj(raw.settings)) for (const k of Object.keys(base.settings)) out.settings[k] = flag(raw.settings[k], base.settings[k]);
  out.achievements = {};
  // An unlock time of 0 or less (or junk) is no unlock: kept, it would read as locked and pay its XP again.
  // A time that is no date stays an unlock (dropped, it would pay its XP again): it counts as unlocked now.
  if (isObj(raw.achievements)) for (const [id, t] of Object.entries(raw.achievements)) if (num(t, 0, 0) > 0) out.achievements[id] = num(t, Date.now(), 0, TIME_MAX);
  // Only well-formed ledger entries; the newest HISTORY_MAX are kept, however many were saved.
  const ledger = Array.isArray(raw.history) ? raw.history.filter((e) => isObj(e) && num(e.t, null, 0, TIME_MAX) !== null && KINDS.has(e.k) && num(e.a, null, 0) !== null) : [];
  // A save or export from before the flag was kept has no boolean: a full ledger then may have dropped moves, so it counts as cut.
  const cut = typeof raw.historyCut === 'boolean' ? raw.historyCut : ledger.length >= HISTORY_MAX;
  out.historyCut = cut || ledger.length > HISTORY_MAX;
  out.history = ledger.slice(-HISTORY_MAX).map((e) => ({ t: e.t, k: e.k, g: typeof e.g === 'string' ? e.g : null, a: e.a, b: num(e.b, 0, 0) }));
  const w = isObj(raw.week) ? raw.week : {};
  out.week = { start: day(w.start, null), chests: Math.floor(num(w.chests, 0, 0, 1e6)), xpClaimed: Math.floor(num(w.xpClaimed, 0, 0, 1e7)), rounds: Math.floor(num(w.rounds, 0, 0, 1e7)), payouts: Math.floor(num(w.payouts, 0, 0, 1e7)), wagered: Math.floor(num(w.wagered, 0, 0, 1e12)), games: Array.isArray(w.games) ? w.games.filter((x) => typeof x === 'string' && x.length < 40).slice(0, 20) : [], plays: isObj(w.plays) ? Object.fromEntries(Object.entries(w.plays).filter(([id, v]) => id.length < 40 && Number.isFinite(v) && v > 0).slice(0, 40).map(([id, v]) => [id, Math.floor(num(v, 0, 0, 1e7))])) : {}, claimed: Array.isArray(w.claimed) ? w.claimed.filter((x) => typeof x === 'string').slice(0, 20) : [] };
  const l = raw.lastWeek;
  out.lastWeek = isObj(l) && day(l.start, null) ? { start: day(l.start, null), rounds: Math.floor(num(l.rounds, 0, 0, 1e7)), games: Math.floor(num(l.games, 0, 0, 100)), xp: Math.floor(num(l.xp, 0, 0, 1e7)) } : null;
  out.games = {};
  if (isObj(raw.games)) {
    for (const [id, g] of Object.entries(raw.games)) {
      if (isObj(g)) out.games[id] = { rounds: num(g.rounds, 0, 0, TOTAL_MAX), wagered: num(g.wagered, 0, 0, TOTAL_MAX), won: num(g.won, 0, 0, TOTAL_MAX), biggest: num(g.biggest, 0, 0, TOTAL_MAX) };
    }
  }
  return out;
}

// Every tab of this browser shares one save. `seen` is the text this tab last read or wrote: when the stored text differs,
// another tab has saved since, and this tab takes that copy (sync): on the storage event, once a second, on coming back,
// and before it saves as it closes.
let seen = null;
// The browser refused the last write (blocked site data, full storage): progress lives only in this page.
let unsaved = false;
export const isUnsaved = () => unsaved;

function load() {
  const base = fresh();
  // A new floor has been opened on one day already, today. (fresh() itself says 0, the default for a save without the count.)
  const started = () => {
    base.stats.days = 1;
    return base;
  };
  let raw;
  try {
    raw = localStorage.getItem(KEY);
    seen = raw;
    if (!raw) return rollover(started());
    const parsed = JSON.parse(raw);
    // A save that is not an object (a number, a string, null) is treated as no save.
    if (!isObj(parsed)) return rollover(started());
    const saved = sanitize(parsed, base);
    // A saved floor has been open on one day at least: a save from before the count began on the first day says 0.
    saved.stats.days = Math.max(1, saved.stats.days);
    return rollover(saved);
  } catch {
    // Truncated or unreadable JSON: start fresh, as before. Storage being blocked lands here too.
    return started();
  }
}

let state = load();
let currentGame = null; // which game or mini-game is open, so chip history can say where a bet was placed
const listeners = new Set();
const session = { wagered: 0, won: 0, rounds: 0, seconds: 0, lastRealityAt: 0, fast: 0, auto: 0, minis: 0 };
// The XP at the start of this visit, so the lobby can say what this visit has added. A reload starts it again.
let sessionStartXp = state.xp;
let unsavedSeconds = 0;
// The round in play: what placeBet has taken and payout has given back since the last round closed. It is not saved.
// `left` is set on leaving the screen: a round that was never closed is dropped by the next bet.
let pot = { stake: 0, back: 0, left: false };
let drawnDay = today(); // the day the screens were last drawn for (tickSecond redraws them when it changes)

// A page that settled a round on its way out can be shown again from the browser's back/forward cache with that round still on screen.
// It is about to reload (js/games/owed.js); until then it must not move or save any tokens, so those writes are refused.
let frozen = false;
export function freeze() {
  frozen = true;
}

function save() {
  if (frozen) return;
  try {
    const text = JSON.stringify(state);
    localStorage.setItem(KEY, text);
    seen = text;
    unsaved = false;
  } catch {
    unsaved = true; // keep playing in memory, and say so
  }
}
// Said from the start, before anything has been saved.
try {
  localStorage.setItem(KEY + '.probe', '1');
  localStorage.removeItem(KEY + '.probe');
} catch {
  unsaved = true;
}
// The save as the screens show it, in one key order: all but the time played, which another tab saves every 15 seconds.
const shown = (s) => JSON.stringify(s, (k, v) => (k === 'seconds' ? 0 : isObj(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
/** Another tab saved since this one last did: take its copy. Returns true when it did. A stored text that is not a save is
 *  left alone. With `redraw` the listeners are told, unless only the time played moved on: a screen that rebuilt itself
 *  for that would drop keyboard focus every 15 seconds. */
function sync(redraw = false) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || raw === seen || !isObj(JSON.parse(raw))) return false;
  } catch {
    return false;
  }
  const xp = state.xp;
  const before = redraw ? shown(state) : '';
  state = load();
  sessionStartXp = Math.max(0, sessionStartXp + state.xp - xp); // XP made in another tab is not this visit's
  if (redraw && shown(state) !== before) emit(true);
  return true;
}
/** `remote` is true when the change came from another tab: a listener may redraw then, and must not write. */
function emit(remote = false) {
  listeners.forEach((fn) => fn(state, remote));
}
function log(k, a) {
  state.history.push({ t: Date.now(), k, g: currentGame, a, b: state.balance });
  if (state.history.length > HISTORY_MAX) {
    state.history.splice(0, state.history.length - HISTORY_MAX);
    state.historyCut = true;
  }
}

export const getState = () => rollover(state);
export const getSession = () => ({ ...session, net: session.won - session.wagered });
/** XP added since this page loaded (never negative: a reset starts the count again). */
export const sessionXp = () => Math.max(0, state.xp - sessionStartXp);
/** Calls fn(state, remote) on every change; `remote` marks a change made in another tab (see emit). */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The lobby, a game or a mini-game calls this on open, so chip history records where each bet was placed. */
/** The tally for the game that is open, created on first use. Null in the lobby and on other pages. */
function tally() {
  if (!currentGame) return null;
  return (state.games[currentGame] ||= { rounds: 0, wagered: 0, won: 0, biggest: 0 });
}

export function setCurrentGame(id) {
  currentGame = id || null;
  pot.left = true;
}

export const canClaimDaily = () => rollover(state).claimedDay !== today();

/** Daily coins top the balance up to DAILY_COINS (never adds on top of a bigger balance). */
export function claimDaily() {
  if (!canClaimDaily()) return 0;
  const gained = Math.max(0, DAILY_COINS - state.balance);
  state.balance += gained;
  state.claimedDay = today();
  state.stats.dailyClaims += 1;
  if (gained > 0) log('claim', gained);
  save();
  emit();
  return gained;
}


/** The Add button: while the purse is under DAILY_COINS (₿100.00) it adds TOP_UP_COINS at once, at any time, so the purse can go above ₿100.00. */
export const canTopUp = () => rollover(state).balance < DAILY_COINS;
export function topUp() {
  if (!canTopUp()) return 0;
  state.balance += TOP_UP_COINS;
  log('claim', TOP_UP_COINS);
  save();
  emit();
  return TOP_UP_COINS;
}

export function lockReason() {
  rollover(state);
  const now = Date.now();
  if (state.breakUntil > now) {
    return { kind: 'break', until: state.breakUntil, title: 'You are on a break', text: 'You asked for a break, so the tables are closed until the timer runs out.' };
  }
  if (state.balance < MIN_BET) {
    return { kind: 'broke', until: 0, title: 'Out of crypto tokens', text: 'Add tokens to keep playing. Daily tokens are collected once a day, in the lobby.' };
  }
  return null;
}

/** Take a stake out of the balance. Returns false if it is not allowed. */
export function placeBet(amount) {
  if (frozen || lockReason() || amount < MIN_BET || amount > state.balance) return false;
  if (pot.left) pot = { stake: 0, back: 0, left: false };
  pot.stake += amount;
  state.balance -= amount;
  state.stats.wagered += amount;
  session.wagered += amount;
  rollover(state);
  state.week.wagered += amount;
  const g = tally();
  if (g) g.wagered += amount;
  log('bet', amount);
  save();
  emit();
  return true;
}

/** Tokens paid back: a win, a push or part of a stake. Whether the round was won is settled by finishRound. */
export function payout(amount) {
  amount = Math.round(amount); // whole hundredths: line and bonus pays can be fractions of one
  if (frozen || amount <= 0) return;
  pot.back += amount;
  state.balance += amount;
  state.stats.won += amount;
  rollover(state);
  session.won += amount;
  const g = tally();
  if (g) g.won += amount;
  log('win', amount);
  save();
  emit();
}

/** A round is won only when it paid back more than it took, so a push counts for nothing here: not for Winner or Big hit,
 *  the biggest win, or the weekly payout challenges. `stake` is the closing round's own, when more than one is open. */
function settle(stake = pot.stake) {
  const profit = Math.round(pot.back - stake); // whole cents: a float's last digit must not turn a push into a win
  pot.stake = Math.max(0, pot.stake - stake);
  pot.back = 0;
  if (profit <= 0) return;
  state.stats.wins += 1;
  state.stats.biggestWin = Math.max(state.stats.biggestWin, profit);
  state.week.payouts += 1;
  const g = tally();
  if (g) g.biggest = Math.max(g.biggest, profit);
}

/** kind = { fast, auto }: lets "Your numbers" show how much of your play was on Turbo or Auto spins.
 *  kind.stake: this round's stake, for a game with several rounds in flight at once (Plinko's balls). */
export function finishRound(kind = {}) {
  if (frozen) return;
  rollover(state);
  settle(kind.stake);
  state.roundsToday += 1;
  state.stats.rounds += 1;
  state.xp += 1; // one XP per round
  state.week.rounds += 1;
  const g = tally();
  if (g) g.rounds += 1;
  session.rounds += 1;
  if (kind.fast) {
    state.stats.fastRounds += 1;
    session.fast += 1;
  }
  if (kind.auto) {
    state.stats.autoRounds += 1;
    session.auto += 1;
  }
  save();
  emit();
}

/** Turbo and Auto spins are on only while the master switch is on. Turning it OFF is immediate; turning it back ON waits for tomorrow. */
export const quickAllowed = () => rollover(state).quickAllowed;
export function setQuickAllowed(on) {
  rollover(state);
  if (!on) {
    state.quickAllowed = false;
    state.nextQuickAllowed = null;
    state.turbo = false;
  } else if (!state.quickAllowed) {
    state.nextQuickAllowed = true;
  }
  save();
  emit();
  return { allowed: state.quickAllowed, pending: state.nextQuickAllowed === true };
}
export const turboOn = () => rollover(state).quickAllowed && state.turbo;
export function setTurbo(on) {
  if (on && !quickAllowed()) return false;
  state.turbo = !!on;
  save();
  emit();
  return state.turbo;
}

export function setRealityMinutes(m) {
  state.realityMinutes = m;
  save();
  emit();
}

/** Starts a break, or leaves the running one if it ends later: a new choice never shortens a break. Returns false then. */
export function startBreak(minutes) {
  sync(); // another tab may have saved a longer one
  const until = minutes === 'day' ? nextMidnight() : Date.now() + minutes * 60000;
  const longerRuns = state.breakUntil > until;
  if (!longerRuns) state.breakUntil = until;
  save();
  emit();
  return !longerRuns;
}

/** js/main.js calls this once a second while the page is visible. */
export function tickSecond() {
  sync(true); // a tab whose storage events were held back catches up here
  // Midnight passed, or the computer slept through it, with this tab open: start the new day and redraw, so the claims open
  // again. A tab nobody is looking at rolls over when it is next seen. (No midnight timer: it would drift through sleep.)
  if (drawnDay !== today()) {
    drawnDay = today();
    rollover(state);
    save();
    emit();
  }
  state.stats.seconds += 1;
  session.seconds += 1;
  if (++unsavedSeconds >= 15) {
    unsavedSeconds = 0;
    save();
  }
}
export const realityDue = () =>
  state.realityMinutes > 0 && session.seconds - session.lastRealityAt >= state.realityMinutes * 60;
export const ackReality = () => {
  session.lastRealityAt = session.seconds;
};

// ---- player progress (XP, achievements, daily bonus, arcade) -------------------------------------

export const hasAchievement = (id) => !!state.achievements[id];

/** Unlocks an achievement once and grants its XP. Returns true only the first time. */
export function unlockAchievement(id, xp = 0) {
  if (state.achievements[id]) return false;
  state.achievements[id] = Date.now();
  state.xp += xp;
  save();
  emit();
  return true;
}

export const canClaimDailyBonus = () => state.dailyBonusDay !== today();

/** The daily bonus is XP, not tokens. Returns the XP granted (0 if already claimed today). */
export function claimDailyBonus() {
  if (!canClaimDailyBonus()) return 0;
  state.dailyBonusDay = today();
  if (state.bonusCounted !== today()) state.stats.bonuses = (state.stats.bonuses || 0) + 1; // XP bonuses claimed
  state.xp += DAILY_BONUS_XP;
  save();
  emit();
  return DAILY_BONUS_XP;
}

/** Records a finished mini-game: best score per game, play count and XP. Mini-games never touch the balance. */
/** XP for the first time each mini-game is played. A progress reset clears the play counts, so it is paid again after one. */
export const FIRST_PLAY_XP = 15;

// The pick bonus of the last play, handed once to the result overlay that follows it (see takePickXp).
let pendingPickXp = 0;
/** Returns the pick bonus of the last mini-game play once, then 0. The result overlay shows it as "Today's pick: +10 XP." */
export function takePickXp() {
  const v = pendingPickXp;
  pendingPickXp = 0;
  return v;
}

/** Adds to a lifetime counter in stats (gems found on Gem Dig, pairs matched in Gem Pairs). Kept across a progress reset. */
export function addLifetime(key, n) {
  state.stats[key] = (state.stats[key] || 0) + n;
  save();
  emit();
}

/** Keeps the quickest timed tap ever made on Quick Draw, in whole milliseconds. */
export function noteTap(ms) {
  if (state.stats.quickest && ms >= state.stats.quickest) return;
  state.stats.quickest = Math.round(ms);
  save();
  emit();
}

export function recordArcade(gameId, score, xp) {
  rollover(state);
  // Distinct mini-games this week: the Arcade week challenge counts them, and a repeat play does not.
  if (!(state.week.games || []).includes(gameId)) state.week.games = [...(state.week.games || []), gameId];
  state.week.plays = { ...(state.week.plays || {}), [gameId]: ((state.week.plays || {})[gameId] || 0) + 1 }; // this week's plays per mini-game
  const prev = state.arcade.best[gameId] ?? 0;
  const first = !((state.arcade.counts || {})[gameId] > 0);
  state.lastGame = gameId;
  const pickBonus = gameId === dailyPickId(today()) && rollover(state).pickDay !== today() ? PICK_XP : 0;
  if (pickBonus) {
    state.pickDay = today();
    if (state.pickCounted !== today()) state.stats.picks = (state.stats.picks || 0) + 1; // lifetime: days the pick bonus was claimed
  }
  const bonus = first ? FIRST_PLAY_XP : 0;
  const newBest = score > prev;
  state.arcade.best[gameId] = Math.max(prev, score);
  if (newBest && score > 0) state.arcade.bestOn = { ...(state.arcade.bestOn || {}), [gameId]: today() };
  state.arcade.plays += 1;
  session.minis += 1;
  state.arcade.counts = { ...(state.arcade.counts || {}), [gameId]: ((state.arcade.counts || {})[gameId] || 0) + 1 };
  state.arcade.recent = { ...(state.arcade.recent || {}), [gameId]: [...((state.arcade.recent || {})[gameId] || []), score].slice(-5) };
  pendingPickXp = pickBonus;
  state.xp += xp + bonus + pickBonus;
  state.arcade.xp = (state.arcade.xp || 0) + xp + bonus + pickBonus; // lifetime XP from the mini-games
  state.arcade.lastPlayed = { ...(state.arcade.lastPlayed || {}), [gameId]: today() };
  save();
  emit();
  return { newBest, best: state.arcade.best[gameId], previous: prev, first, bonus, pick: pickBonus };
}

/** Empties the Last five scores of every mini-game. Bests, play counts and the sort are kept. */
export function clearRecentScores() {
  state.arcade.recent = {};
  save();
  emit();
}

/** Remembers the Arcade table's sort (see arcadeSort above). */
export function setArcadeSort(sort) {
  state.arcadeSort = sort && ['best', 'plays', 'name', 'week'].includes(sort.key) && ['asc', 'desc'].includes(sort.dir) ? { key: sort.key, dir: sort.dir } : null;
  save();
  emit();
}

export function setSetting(key, value) {
  state.settings = { ...state.settings, [key]: value };
  save();
  emit();
}

/** Clears XP and level, chip history, arcade bests and the daily bonus day. Keeps the balance, limits, breaks,
 *  lifetime stats and achievements, so this cannot be used to get around the self-limits. */
export function resetProgress() {
  sessionStartXp = 0;
  state.xp = 0;
  state.history = [];
  state.historyCut = false;
  state.arcade = { best: {}, plays: 0, counts: {}, recent: {}, xp: state.arcade.xp || 0, lastPlayed: {}, bestOn: {} }; // the lifetime XP total survives a reset
  state.lastWeek = null;
  state.lastGame = null;
  // The pick and the chest open again after a reset, and pay their XP again, but their day is not counted twice.
  state.pickCounted = state.pickDay || state.pickCounted;
  state.chestCounted = state.chestDay || state.chestCounted;
  state.bonusCounted = state.dailyBonusDay || state.bonusCounted;
  state.pickDay = null;
  state.dailyBonusDay = null;
  state.challengeDay = null;
  state.chestDay = null;
  save();
  emit();
}

/** The daily chest: once a day, a random 10 to 50 XP. Never tokens. Returns the XP added (0 if already opened today). */
export const CHEST_MIN_XP = 10;
export const CHEST_MAX_XP = 50;
export const canOpenChest = () => rollover(state).chestDay !== today();
export function openChest() {
  if (!canOpenChest()) return 0;
  const xp = CHEST_MIN_XP + Math.floor(Math.random() * (CHEST_MAX_XP - CHEST_MIN_XP + 1));
  state.chestDay = today();
  if (state.chestCounted !== today()) {
    state.stats.chests += 1;
    state.week.chests = (state.week.chests || 0) + 1; // this week's chests
    state.stats.chestXp = (state.stats.chestXp || 0) + xp; // counted with the chest, so "XP a chest" stays a true average
    state.stats.chestBest = Math.max(state.stats.chestBest || 0, xp); // the biggest chest so far
  }
  state.xp += xp;
  save();
  emit();
  return xp;
}

/** Today's challenge: play CHALLENGE_ROUNDS table rounds in one day for CHALLENGE_XP. Once a day. */
export function challenge() {
  const s = rollover(state);
  const done = s.challengeDay === today();
  return { rounds: s.roundsToday, goal: CHALLENGE_ROUNDS, done, ready: !done && s.roundsToday >= CHALLENGE_ROUNDS };
}
export function claimChallenge() {
  if (!challenge().ready) return 0;
  state.challengeDay = today();
  state.xp += CHALLENGE_XP;
  save();
  emit();
  return CHALLENGE_XP;
}

export const getHistory = () => [...state.history].reverse();

/** Progress this week toward one challenge, and whether it is claimable. */
export function weeklyProgress(challenge) {
  const w = rollover(state).week;
  const value = weekValue(w, challenge);
  return { value, goal: challenge.goal, done: value >= challenge.goal, claimed: w.claimed.includes(challenge.id) };
}

/** Claims a weekly challenge once: adds its XP when its goal is met. Returns the XP added (0 if not claimable). */
export function claimWeekly(challenge) {
  const p = weeklyProgress(challenge);
  if (!p.done || p.claimed) return 0;
  state.week.claimed.push(challenge.id);
  state.week.xpClaimed = (state.week.xpClaimed || 0) + challenge.xp; // this week's XP from weekly challenges
  state.xp += challenge.xp;
  save();
  emit();
  return challenge.xp;
}

// ---- export and import of progress ------------------------------------------------------------
// A progress file carries only what the features lane owns: XP, achievements, arcade bests and plays, per-game tallies,
// chip history, the bonus and challenge days and this week's challenge counters. It never carries the balance, the round
// limit, the reality-check interval or breaks, and an import never reads or changes them. That keeps the self-limits intact.
export const PROGRESS_FORMAT = 'freeplay-progress';

export function exportProgress() {
  const s = rollover(state);
  return {
    format: PROGRESS_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    xp: s.xp,
    achievements: s.achievements,
    arcade: s.arcade,
    games: s.games,
    history: s.history,
    historyCut: s.historyCut,
    pickDay: s.pickDay,
    dailyBonusDay: s.dailyBonusDay,
    challengeDay: s.challengeDay,
    chestDay: s.chestDay,
    week: s.week,
    lastWeek: s.lastWeek, // the summary of the last week with any play
    stats: s.stats, // lifetime counters: rounds, days on the floor, picks, chests (a file never lowers them)
    day: s.day, // with the count below: today's table challenge goes on where it was
    roundsToday: s.roundsToday,
    lastGame: s.lastGame,
  };
}

/** The wagered and won totals are one record: they come whole from the side that wagered more (the one with more rounds on
 *  a tie), so the net between them is a net one browser really had. Taking the larger of each field separately invents one. */
function pickMoney(here, theirs, roundsKey = 'rounds') {
  const [h, t] = [here || {}, theirs || {}];
  const theirsMore = (t.wagered || 0) > (h.wagered || 0) || ((t.wagered || 0) === (h.wagered || 0) && (t[roundsKey] || 0) > (h[roundsKey] || 0));
  const side = theirsMore ? t : h;
  return { wagered: side.wagered || 0, won: side.won || 0 };
}

/** Merges a progress file into this browser. Nothing is ever lowered: XP, bests, counts and tallies take the larger
 *  value, achievements keep the earlier unlock, and the history is taken only if this browser has none. */
export function importProgress(raw) {
  if (!isObj(raw) || raw.format !== PROGRESS_FORMAT || raw.version !== 1) {
    return { ok: false, reason: 'That file is not a Freeplay progress export.' };
  }
  const clean = sanitize(raw, fresh()); // only the progress fields below are read from the file
  rollover(state);
  const before = shown(state);
  const xpBefore = state.xp;
  state.xp = Math.max(state.xp, clean.xp);
  sessionStartXp += state.xp - xpBefore; // XP brought in by a file was not earned this visit
  state.arcade.xp = Math.max(state.arcade.xp || 0, clean.arcade.xp);
  for (const [id, d] of Object.entries(clean.arcade.lastPlayed)) if (!(state.arcade.lastPlayed[id] >= d)) state.arcade.lastPlayed[id] = d;
  for (const [id, t] of Object.entries(clean.achievements)) {
    state.achievements[id] = state.achievements[id] ? Math.min(state.achievements[id], t) : t;
  }
  for (const id of Object.keys(clean.arcade.best)) {
    // the day a best was set goes with the best that is kept
    if (clean.arcade.best[id] > (state.arcade.best[id] || 0)) (state.arcade.bestOn ||= {})[id] = clean.arcade.bestOn[id];
    state.arcade.best[id] = Math.max(state.arcade.best[id] || 0, clean.arcade.best[id]);
  }
  for (const id of Object.keys(clean.arcade.recent)) if (!state.arcade.recent[id]) state.arcade.recent[id] = clean.arcade.recent[id];
  for (const id of Object.keys(clean.arcade.counts)) state.arcade.counts[id] = Math.max(state.arcade.counts[id] || 0, clean.arcade.counts[id]);
  state.arcade.plays = Math.max(state.arcade.plays, clean.arcade.plays);
  for (const [id, g] of Object.entries(clean.games)) {
    const here = (state.games[id] ||= { rounds: 0, wagered: 0, won: 0, biggest: 0 });
    Object.assign(here, pickMoney(here, g), { rounds: Math.max(here.rounds || 0, g.rounds), biggest: Math.max(here.biggest || 0, g.biggest) });
  }
  if (state.history.length === 0) {
    state.history = clean.history;
    state.historyCut = clean.historyCut;
  }
  // rounds played today count towards today's challenge; a file from another day says nothing about today
  if (clean.day === today()) state.roundsToday = Math.max(state.roundsToday, clean.roundsToday);
  state.lastGame ||= clean.lastGame;
  state.dailyBonusDay = [state.dailyBonusDay, clean.dailyBonusDay].filter(Boolean).sort().pop() || null;
  state.challengeDay = [state.challengeDay, clean.challengeDay].filter(Boolean).sort().pop() || null;
  state.chestDay = [state.chestDay, clean.chestDay].filter(Boolean).sort().pop() || null;
  state.pickDay = [state.pickDay, clean.pickDay].filter(Boolean).sort().pop() || null;
  // the pair is picked before the loop below raises rounds, so a tie on wagered is decided by this browser's own rounds
  const money = pickMoney(state.stats, clean.stats || {}, 'rounds');
  for (const k of Object.keys(state.stats)) {
    if (k === 'wagered' || k === 'won') continue; // one pair with the rounds, taken above
    const [here, theirs] = [state.stats[k] || 0, (clean.stats && clean.stats[k]) || 0];
    // every total keeps the larger; the quickest tap keeps the smaller of the two that exist
    state.stats[k] = k === 'quickest' && here && theirs ? Math.min(here, theirs) : Math.max(here, theirs);
  }
  Object.assign(state.stats, money);
  // the later week's summary wins; for the same week, the larger counts
  const [mine, theirs] = [state.lastWeek, clean.lastWeek];
  if (theirs && (!mine || theirs.start > mine.start)) state.lastWeek = theirs;
  else if (theirs && theirs.start === mine.start) state.lastWeek = { start: mine.start, rounds: Math.max(mine.rounds, theirs.rounds), games: Math.max(mine.games, theirs.games), xp: Math.max(mine.xp, theirs.xp) };
  if (clean.week.start && clean.week.start === state.week.start) {
    for (const k of ['rounds', 'payouts', 'wagered']) state.week[k] = Math.max(state.week[k], clean.week[k]);
    state.week.claimed = [...new Set([...state.week.claimed, ...clean.week.claimed])];
    state.week.games = [...new Set([...(state.week.games || []), ...(clean.week.games || [])])];
    state.week.chests = Math.max(state.week.chests || 0, clean.week.chests || 0);
    state.week.xpClaimed = Math.max(state.week.xpClaimed || 0, clean.week.xpClaimed || 0);
    for (const [id, v] of Object.entries(clean.week.plays || {})) state.week.plays[id] = Math.max(state.week.plays[id] || 0, v);
  }
  const changed = shown(state) !== before;
  save();
  emit();
  return { ok: true, changed, xp: state.xp, achievements: Object.keys(state.achievements).length };
}

/** Per-game lifetime tallies, most played first. */
export const getGameStats = () =>
  Object.entries(state.games)
    .map(([id, g]) => ({ id, rounds: g.rounds || 0, wagered: g.wagered || 0, won: g.won || 0, biggest: g.biggest || 0 }))
    .sort((a, b) => b.rounds - a.rounds || b.wagered - a.wagered);

window.addEventListener('pagehide', () => {
  if (!sync()) save(); // a tab left open from before never writes over a newer save
});
window.addEventListener('storage', (e) => {
  if (e.key === KEY) sync(true);
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) sync(true); // back from the back/forward cache
});
