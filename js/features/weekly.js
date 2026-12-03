// Weekly challenges: three per calendar week, picked from a fixed list by the week number, each worth XP once.
// This module is pure (no state). The store counts progress and records claims; the Progress page draws them.
// Missing a week costs nothing: there is no streak.

export const WEEKLY_POOL = [
  { id: 'rounds25', text: 'Play 25 table rounds', key: 'rounds', goal: 25, xp: 40 },
  { id: 'rounds60', text: 'Play 60 table rounds', key: 'rounds', goal: 60, xp: 80 },
  { id: 'payouts5', text: 'Collect 5 payouts', key: 'payouts', goal: 5, xp: 40 },
  { id: 'payouts15', text: 'Collect 15 payouts', key: 'payouts', goal: 15, xp: 80 },
  { id: 'wager500', text: 'Wager ₿500.00 in total', key: 'wagered', goal: 50000, xp: 40 },
  { id: 'wager2000', text: 'Wager ₿2,000.00 in total', key: 'wagered', goal: 200000, xp: 80 },
  { id: 'arcade5', text: 'Play five different mini-games', key: 'games', goal: 5, xp: 40 },
];

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The Monday of the week that contains `date`, as YYYY-MM-DD in local time. */
export function weekStart(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday is day 0
  return ymd(d);
}

/** How far a week has got toward a challenge. Most counters are numbers; `games` is a list of distinct mini-game ids, counted by length. */
export function weekValue(week, challenge) {
  const v = week ? week[challenge.key] : 0;
  return Array.isArray(v) ? v.length : v || 0;
}

/** Days left in the week that contains `date`, counting today: 7 on a Monday, 1 on a Sunday. */
/** The Monday after the week that contains `date`, as YYYY-MM-DD in local time. Pure. */
export function nextWeekStart(date = new Date()) {
  const [y, m, d] = weekStart(date).split('-').map(Number);
  return ymd(new Date(y, m - 1, d + 7));
}

export function daysLeftInWeek(date = new Date()) {
  return 7 - ((new Date(date).getDay() + 6) % 7);
}

/** Whole weeks since the epoch, for a YYYY-MM-DD Monday. Used only to pick the challenges. */
export function weekNumber(start) {
  const [y, m, d] = start.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / (7 * 86400000));
}

/** The three challenges for the week that starts on `start`. The offsets 0, 2 and 4 are distinct modulo any pool of at
 *  least five entries, so the three are always different, and the same week always gives the same three. */
export function challengesFor(start) {
  const L = WEEKLY_POOL.length;
  const s = ((weekNumber(start) % L) + L) % L;
  return [0, 2, 4].map((k) => WEEKLY_POOL[(s + k) % L]);
}
