// Random Walk: three steps, each a fair step of +1 or -1 on a number line. Pick where the walk ends: -3, -1, +1 or +3.
// Ending at -1 or +1 has a chance of 3 in 8 and pays 1.56 to 1 on the stake (the stake back too); ending at -3 or +3 has a
// chance of 1 in 8 and pays 6.68 to 1. Each pick returns 3/8 × 2.56 = 96.00%, and 1/8 × 7.68 = 96.00%, exactly
// (tools/simulate-walk.mjs). Player-favored variant: 1.72 and 7.16, for 102.00%.
// Steps are booleans: true for +1, false for -1.
export const STEPS = 3;
export const PICKS = [-3, -1, 1, 3];
export const PAY = { 1: 1.56, 3: 6.68 };
export const BOOST_PAY = { 1: 1.72, 3: 7.16 };

/** Where the walk ends: the sum of its steps. */
export function endOf(steps) {
  return steps.reduce((pos, up) => pos + (up ? 1 : -1), 0);
}

/** The stake plus its pay when the walk ends on the chosen position; 0 otherwise. pay is keyed by the size of the position. */
export function returnFor(stake, won, pay, pick) {
  return won ? Math.round(stake * (1 + pay[Math.abs(pick)])) : 0;
}
