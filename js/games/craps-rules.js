// Craps, pass line only. Pure rules with no DOM, so the table and tools/simulate-craps.mjs share one implementation.
//
// Come-out roll: 7 or 11 wins, 2, 3 or 12 loses, and any other total becomes the point.
// Point rolls: the point wins; a 7 loses; anything else is rolled again.
// The pass line pays 1 to 1. The house edge is 1.41%: the return is 98.59% (exact, tools/simulate-craps.mjs).

/** One roll of two dice, as [die1, die2] with each die 1 to 6. `roll()` supplies a random die. */
export const rollPair = (die) => [die(), die()];

/**
 * Plays one pass-line bet from come-out to resolution. `rollPair()` returns [die1, die2].
 * Returns { rolls: [[d1, d2], ...], point: null or the point, result: 'win' or 'lose' }.
 */
export function playRound(rollPair) {
  const rolls = [];
  const first = rollPair();
  rolls.push(first);
  const total = first[0] + first[1];
  if (total === 7 || total === 11) return { rolls, point: null, result: 'win' };
  if (total === 2 || total === 3 || total === 12) return { rolls, point: null, result: 'lose' };
  const point = total;
  for (;;) {
    const next = rollPair();
    rolls.push(next);
    const t = next[0] + next[1];
    if (t === point) return { rolls, point, result: 'win' };
    if (t === 7) return { rolls, point, result: 'lose' };
  }
}

export const PASS_LINE_RETURN = 2; // a win returns the stake plus the same again
/** The boost: a win pays 1.07 to 1, so the return is 2.07 × 244/495 = 102.0364%, the closest two-decimal pay to 102%. */
export const BOOST_PASS_LINE_RETURN = 2.07;
