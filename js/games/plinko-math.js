// Plinko: drop a ball through eight rows of pegs into one of nine bins. Each peg sends it left or right at random, so bin k has
// C(8,k)/256 chance. The multipliers (on the stake) are edges 6.08×, then 2.0×, 1.1×, 1.0× and 0.4× in the centre: a 96% return,
// exact. Player-favoured variant: the same bins with the multipliers 6.43, 2.12, 1.15, 1.07 and 0.43, the closest table to 102%
// within 0.03 of one scale factor, and exact: (2×6.43 + 16×2.12 + 56×1.15 + 112×1.07 + 70×0.43) / 256 = 1.02. Pure functions only.
export const ROWS = 8;
export const MULTS = [6.08, 2.0, 1.1, 1.0, 0.4, 1.0, 1.1, 2.0, 6.08];
export const BOOST_MULTS = [6.43, 2.12, 1.15, 1.07, 0.43, 1.07, 1.15, 2.12, 6.43];

/** Binomial coefficient C(n, k). */
export function binom(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/** Expected return of a multiplier table, as a fraction of the stake. */
export const rtpOf = (mults) => mults.reduce((a, m, k) => a + (binom(ROWS, k) / 2 ** ROWS) * m, 0);
export const RTP = rtpOf(MULTS);
export const BOOST_RTP = rtpOf(BOOST_MULTS);
