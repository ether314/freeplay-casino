// Today's arcade pick: one mini-game is picked for each day, and playing it adds PICK_XP once that day. Pure: no state.
export const PICK_IDS = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
export const PICK_XP = 10;

/** The pick for a YYYY-MM-DD day: the same for everyone on that day, and it changes from one day to the next. */
export function dailyPickId(day) {
  const [y, m, d] = day.split('-').map(Number);
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return PICK_IDS[((n % PICK_IDS.length) + PICK_IDS.length) % PICK_IDS.length];
}
