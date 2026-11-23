// Wallet, stats, self-limits and player progress. Everything lives in this browser's localStorage:
// there is no account, no purchase, no cash-out, and no instant refill.
// Progress (XP, level, achievements, chip history, arcade bests, daily bonus) never adds dollar tokens.

const KEY = 'freeplay.v1';
export const DAILY_COINS = 10000;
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

const fresh = () => ({
  balance: DAILY_COINS,
  day: today(),
  claimedDay: today(),
  roundsToday: 0,
  roundCap: 300,
  nextRoundCap: null, // a raised cap only applies from tomorrow
  realityMinutes: 20,
  breakUntil: 0,
  quickAllowed: true, // master switch for Turbo and Auto spins; switching it back ON only applies tomorrow
  nextQuickAllowed: null,
  turbo: false,
  stats: { wagered: 0, won: 0, rounds: 0, seconds: 0, biggestWin: 0, fastRounds: 0, autoRounds: 0, dailyClaims: 0 },
  xp: 0,
  achievements: {}, // id -> unlock time; achievements are never removed
  history: [], // chip ledger, oldest first: { t, k: 'bet' | 'win' | 'claim', g: game id, a: amount, b: balance after }
  arcade: { best: {}, plays: 0, counts: {} }, // best score and play count per mini-game id
  dailyBonusDay: null, // the day the XP daily bonus was last claimed
  challengeDay: null, // the day today's challenge was claimed
  games: {}, // lifetime tallies per game id: { rounds, wagered, won, biggest }. Lifetime stats, so reset progress keeps them.
  settings: { reducedEffects: false, quietToasts: false }, // mini-games: fewer flashes and shakes (the system reduce-motion setting is always honoured too)
});

function rollover(s) {
  if (s.day !== today()) {
    s.day = today();
    s.roundsToday = 0;
    if (s.nextRoundCap != null) {
      s.roundCap = s.nextRoundCap;
      s.nextRoundCap = null;
    }
    if (s.nextQuickAllowed != null) {
      s.quickAllowed = s.nextQuickAllowed;
      s.nextQuickAllowed = null;
    }
  }
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const base = fresh();
    const s = raw ? { ...base, ...JSON.parse(raw) } : base;
    s.stats = { ...base.stats, ...(s.stats || {}) };
    s.arcade = { ...base.arcade, ...(s.arcade || {}), best: { ...((s.arcade && s.arcade.best) || {}) }, counts: { ...((s.arcade && s.arcade.counts) || {}) } };
    s.settings = { ...base.settings, ...(s.settings || {}) };
    s.achievements = s.achievements && typeof s.achievements === 'object' ? s.achievements : {};
    s.history = Array.isArray(s.history) ? s.history : [];
    s.games = s.games && typeof s.games === 'object' && !Array.isArray(s.games) ? s.games : {};
    s.xp = Number.isFinite(s.xp) ? s.xp : 0;
    return rollover(s);
  } catch {
    return fresh();
  }
}

let state = load();
let currentGame = null; // which game or mini-game is open, so chip history can say where a bet was placed
const listeners = new Set();
const session = { wagered: 0, won: 0, rounds: 0, seconds: 0, lastRealityAt: 0, fast: 0, auto: 0 };
let unsavedSeconds = 0;

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode etc.: keep playing in memory */
  }
}
function emit() {
  listeners.forEach((fn) => fn(state));
}
function log(k, a) {
  state.history.push({ t: Date.now(), k, g: currentGame, a, b: state.balance });
  if (state.history.length > HISTORY_MAX) state.history.splice(0, state.history.length - HISTORY_MAX);
}

export const getState = () => rollover(state);
export const getSession = () => ({ ...session, net: session.won - session.wagered });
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

export function lockReason() {
  rollover(state);
  const now = Date.now();
  if (state.breakUntil > now) {
    return { kind: 'break', until: state.breakUntil, title: 'You are on a break', text: 'You asked for a break, so the tables are closed until the timer runs out.' };
  }
  if (state.roundsToday >= state.roundCap) {
    return { kind: 'cap', until: nextMidnight(), title: 'Daily limit reached', text: `You set a limit of ${state.roundCap} rounds a day and you have reached it. See you tomorrow.` };
  }
  if (state.balance < MIN_BET && !canClaimDaily()) {
    return { kind: 'broke', until: nextMidnight(), title: 'Out of crypto tokens', text: 'There is no instant refill, on purpose. Fresh daily tokens arrive tomorrow.' };
  }
  return null;
}

/** Take a stake out of the balance. Returns false if it is not allowed. */
export function placeBet(amount) {
  if (lockReason() || amount < MIN_BET || amount > state.balance) return false;
  state.balance -= amount;
  state.stats.wagered += amount;
  session.wagered += amount;
  const g = tally();
  if (g) g.wagered += amount;
  log('bet', amount);
  save();
  emit();
  return true;
}

export function payout(amount) {
  if (amount <= 0) return;
  state.balance += amount;
  state.stats.won += amount;
  state.stats.biggestWin = Math.max(state.stats.biggestWin, amount);
  session.won += amount;
  const g = tally();
  if (g) {
    g.won += amount;
    g.biggest = Math.max(g.biggest, amount);
  }
  log('win', amount);
  save();
  emit();
}

/** kind = { fast, auto }: lets "Your numbers" show how much of your play was on Turbo or Auto spins. */
export function finishRound(kind = {}) {
  rollover(state);
  state.roundsToday += 1;
  state.stats.rounds += 1;
  state.xp += 1; // one XP per round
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

export function setRoundCap(n) {
  n = Math.max(10, Math.min(2000, Math.round(n)));
  if (n <= state.roundCap) {
    state.roundCap = n;
    state.nextRoundCap = null;
  } else {
    state.nextRoundCap = n; // raising is delayed until tomorrow
  }
  save();
  emit();
  return { applied: n <= state.roundCap, cap: state.roundCap, next: state.nextRoundCap };
}

export function setRealityMinutes(m) {
  state.realityMinutes = m;
  save();
  emit();
}

export function startBreak(minutes) {
  state.breakUntil = minutes === 'day' ? nextMidnight() : Date.now() + minutes * 60000;
  save();
  emit();
}

export function tickSecond() {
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
  state.xp += DAILY_BONUS_XP;
  save();
  emit();
  return DAILY_BONUS_XP;
}

/** Records a finished mini-game: best score per game, play count and XP. Mini-games never touch the balance. */
export function recordArcade(gameId, score, xp) {
  const prev = state.arcade.best[gameId] ?? 0;
  const newBest = score > prev;
  state.arcade.best[gameId] = Math.max(prev, score);
  state.arcade.plays += 1;
  state.arcade.counts = { ...(state.arcade.counts || {}), [gameId]: ((state.arcade.counts || {})[gameId] || 0) + 1 };
  state.xp += xp;
  save();
  emit();
  return { newBest, best: state.arcade.best[gameId] };
}

export function setSetting(key, value) {
  state.settings = { ...state.settings, [key]: value };
  save();
  emit();
}

/** Clears XP and level, chip history, arcade bests and the daily bonus day. Keeps the balance, limits, breaks,
 *  lifetime stats and achievements, so this cannot be used to get around the self-limits. */
export function resetProgress() {
  state.xp = 0;
  state.history = [];
  state.arcade = { best: {}, plays: 0, counts: {} };
  state.dailyBonusDay = null;
  state.challengeDay = null;
  save();
  emit();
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

/** Per-game lifetime tallies, most played first. */
export const getGameStats = () =>
  Object.entries(state.games)
    .map(([id, g]) => ({ id, rounds: g.rounds || 0, wagered: g.wagered || 0, won: g.won || 0, biggest: g.biggest || 0 }))
    .sort((a, b) => b.rounds - a.rounds || b.wagered - a.wagered);

window.addEventListener('pagehide', save);
