// First Tail: up to six fair coins are flipped, stopping at the first tail. You pick the flip (1 to 6) on which the first tail
// lands. Its chance is 1 in 2^n, so the pay 0.96 × 2^n − 1 returns 96.00% for every pick, exactly. The figures are whole
// cents for whole-dollar stakes. Player-favored variant: 1.02 × 2^n − 1, for 102.00% on every pick.
// Flips are booleans: true for tails.
export const FLIPS = 6;
export const PAY = { 1: 0.92, 2: 2.84, 3: 6.68, 4: 14.36, 5: 29.72, 6: 60.44 };
export const BOOST_PAY = { 1: 1.04, 2: 3.08, 3: 7.16, 4: 15.32, 5: 31.64, 6: 64.28 };

/** The flip on which the first tail lands (1 to 6), or 0 when all six flips are heads. */
export function firstTailOf(flips) {
  const i = flips.indexOf(true);
  return i < 0 ? 0 : i + 1;
}

/** The stake plus its pay when the first tail lands on the chosen flip; 0 otherwise. */
export function returnFor(stake, won, pay) {
  return won ? Math.round(stake * (1 + pay)) : 0;
}
