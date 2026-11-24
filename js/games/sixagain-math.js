// Six Again: a six-sided die is rolled. A six adds to the total and rolls again, and any other face adds and ends the roll.
// Pick 'reach' to win when the total reaches 10, or 'under' to win when it stays below 10. The chance of reaching 10 is 1/12
// (tools/simulate-sixagain.mjs enumerates every roll that can decide it). 'reach' pays exactly 96%; 'under' pays the closest
// two-decimal multiple, 1.05, which returns 96.25%, since 11/12 has a numerator that does not divide 96.
export const TARGET = 10;
export const EXPLODE = 6;
export const PICKS = ['reach', 'under'];

/** The multiple (stake included) each pick returns on the base: 'reach' is exact at 96%; 'under' is the closest pay. */
export const MULTIPLES = { reach: 11.52, under: 1.05 };
/** The boost: 'reach' is exact at 102%; 'under' is the closest two-decimal multiple to 102%. */
export const BOOST_MULTIPLES = { reach: 12.24, under: 1.11 };

/**
 * The chance that the total reaches TARGET, counting rolls from a running total s. A non-six roll ends the roll with a total of
 * s + d; a six adds 6 and rolls again. Exact: the running total only grows, so the recursion ends.
 */
export function chanceReach(s = 0) {
  if (s >= TARGET) return 1;
  let hits = 0;
  for (let d = 1; d <= 5; d++) if (s + d >= TARGET) hits++;
  return (hits + chanceReach(s + EXPLODE)) / 6;
}

/** The total of a list of rolls: each roll is a face 1 to 6, and only the last one can be a non-six. */
export const totalOf = (rolls) => rolls.reduce((a, b) => a + b, 0);

/** The stake back plus its multiple when the pick is right; 0 otherwise. */
export function returnFor(stake, pick, rolls, multiples = MULTIPLES) {
  const reached = totalOf(rolls) >= TARGET;
  const right = pick === 'reach' ? reached : !reached;
  return right ? Math.round(stake * multiples[pick]) : 0;
}

/** Rolls until a non-six comes up. `randInt(n)` returns 0 to n - 1. */
export function rollChain(randInt) {
  const rolls = [];
  for (;;) {
    const face = randInt(6) + 1;
    rolls.push(face);
    if (face !== EXPLODE) return rolls;
  }
}
