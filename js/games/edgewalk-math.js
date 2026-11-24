// Edge Walk: a counter starts at 0 and moves one step on each fair coin flip, up on heads and down on tails. The walk ends at the
// first edge it reaches: +2 or -4. Pick the edge it reaches first. Without an edge the walk goes on, so every walk ends (with
// chance 1). The chance of reaching +2 first is 4/6 = 2/3 (the gambler's ruin formula, tools/simulate-edgewalk.mjs checks it by
// a probability walk over every position), and the chance of -4 first is 1/3. Both picks pay exactly 96% on the base and 102% on
// the boost.
export const UP_EDGE = 2;
export const DOWN_EDGE = -4;
export const PICKS = ['up', 'down'];

/** The multiple (stake included) each pick returns on the base: exact at 96%. */
export const MULTIPLES = { up: 1.44, down: 2.88 };
/** The boost: exact at 102%. */
export const BOOST_MULTIPLES = { up: 1.53, down: 3.06 };

/** The chance that the walk reaches +UP_EDGE before -|DOWN_EDGE|: the gambler's ruin formula, |DOWN| / (UP + |DOWN|). */
export const chanceUp = () => -DOWN_EDGE / (UP_EDGE - DOWN_EDGE);

/** Walks from 0 until an edge is reached. `randInt(2)` returns 0 (tails, down) or 1 (heads, up). */
export function walk(randInt) {
  const steps = [];
  let pos = 0;
  while (pos > DOWN_EDGE && pos < UP_EDGE) {
    const step = randInt(2) === 1 ? 1 : -1;
    steps.push(step);
    pos += step;
  }
  return { steps, end: pos };
}

/** The stake back plus its multiple when the walk ends on the picked edge; 0 otherwise. */
export function returnFor(stake, pick, end, multiples = MULTIPLES) {
  const right = pick === 'up' ? end === UP_EDGE : end === DOWN_EDGE;
  return right ? Math.round(stake * multiples[pick]) : 0;
}
