// Wallet, stats and self-limits. Everything lives in this browser's localStorage:
// there is no account, no purchase, no cash-out, and no instant refill.

const KEY = 'freeplay.v1';
export const DAILY_COINS = 10000;
export const MIN_BET = 100;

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
  stats: { wagered: 0, won: 0, rounds: 0, seconds: 0, biggestWin: 0, fastRounds: 0, autoRounds: 0 },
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
    const s = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh();
    s.stats = { ...fresh().stats, ...(s.stats || {}) };
    return rollover(s);
  } catch {
    return fresh();
  }
}

let state = load();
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

export const getState = () => rollover(state);
export const getSession = () => ({ ...session, net: session.won - session.wagered });
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const canClaimDaily = () => rollover(state).claimedDay !== today();

/** Daily coins top the balance up to DAILY_COINS (never adds on top of a bigger balance). */
export function claimDaily() {
  if (!canClaimDaily()) return 0;
  const gained = Math.max(0, DAILY_COINS - state.balance);
  state.balance += gained;
  state.claimedDay = today();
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
    return { kind: 'broke', until: nextMidnight(), title: 'Out of dollar tokens', text: 'There is no instant refill, on purpose. Fresh daily tokens arrive tomorrow.' };
  }
  return null;
}

/** Take a stake out of the balance. Returns false if it is not allowed. */
export function placeBet(amount) {
  if (lockReason() || amount < MIN_BET || amount > state.balance) return false;
  state.balance -= amount;
  state.stats.wagered += amount;
  session.wagered += amount;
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
  save();
  emit();
}

/** kind = { fast, auto }: lets "Your numbers" show how much of your play was on Turbo or Auto spins. */
export function finishRound(kind = {}) {
  rollover(state);
  state.roundsToday += 1;
  state.stats.rounds += 1;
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

window.addEventListener('pagehide', save);
