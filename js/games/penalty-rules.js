// Penalty Shootout: the rules for one kick, with no DOM so the table and tools/check-penalty.mjs share them.
// The goal has three columns (left, center, right) and two rows (low, high). The keeper dives to one column at random.
// A shot into the column the keeper dives to is saved most of the time: 80% for a low shot, 60% for a high one, since
// high shots are harder to reach. Every other shot is a goal. Free play: nothing is staked or paid.
export const COLUMNS = ['left', 'centre', 'right'];
export const ROWS = ['low', 'high'];
export const SAVE_CHANCE = { low: 0.8, high: 0.6 };

/** Plays one kick. `random()` returns a number in [0, 1). Returns { goal, saved, column } for the keeper's dive. */
export function kick(shot, random) {
  const dive = COLUMNS[Math.floor(random() * COLUMNS.length)];
  const onDive = shot.column === dive;
  const saved = onDive && random() < SAVE_CHANCE[shot.row];
  return { goal: !saved, saved, dive };
}
