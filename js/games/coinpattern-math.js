// Coin Pattern: pick one of the eight ways three coins can fall in order (H H H … T T T). Three fair coins are flipped; if they
// match your pattern exactly, in order, the pay is 6.68 to 1 on your stake, the stake back too. The chance is 1 in 8, so the
// return is 8 ÷ 8 × 7.68 = 96.00%, exact (tools/simulate-coinpattern.mjs). Player-favored variant: 7.16 to 1, for 102.00%.
// Flips are booleans: true for tails. The first flip is the first character of the pattern.
export const COINS = 3;
export const PAY = 6.68;
export const BOOST_PAY = 7.16;

/** The pattern of a flip sequence as a number 0..7: heads = 0 and tails = 1, first flip most significant. */
export function patternOf(flips) {
  return flips.reduce((acc, t) => acc * 2 + (t ? 1 : 0), 0);
}

/** The pattern as a string of H and T, for example 5 is 'THT'. */
export function patternName(p) {
  return Array.from({ length: COINS }, (_, i) => ((p >> (COINS - 1 - i)) & 1 ? 'T' : 'H')).join(' ');
}

/** The stake plus its pay when the flips match the chosen pattern; 0 otherwise. */
export function returnFor(stake, won, pay = PAY) {
  return won ? Math.round(stake * (1 + pay)) : 0;
}
