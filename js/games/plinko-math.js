// Plinko: a ball falls through 8 to 16 rows of pegs into one of the buckets under the last row (one more bucket than rows). Each peg sends it
// left or right at random, so with n rows bucket k has C(n, k) / 2^n chance. The player picks the rows and a risk: low keeps the multipliers
// near 1, high puts very large ones at the edges and small ones in the middle.
//
// There is one multiplier table for each of the 9 row counts and 3 risks, for Plinko (a 96% return) and for the player-favored Plinko Boost
// (102%). tools/plinko-tables.mjs builds them: the shape of each is the one online casinos use for this game, moved to this site's return in
// round figures. Every table's exact return is within 0.04 points of its target; tools/simulate-plinko.mjs prints each one.
// A table is stored as its left half, edge first and middle last. Pure functions only.
export const ROW_CHOICES = [8, 9, 10, 11, 12, 13, 14, 15, 16];
export const RISKS = ['low', 'medium', 'high'];
export const TARGET = { base: 0.96, boost: 1.02 };

const HALF = {
  base: {
    low: {
      8: [5.4, 2, 1, 1, 0.5],
      9: [5.5, 2.1, 1.6, 0.9, 0.7],
      10: [8.6, 2.7, 1.4, 1, 1, 0.5],
      11: [8.3, 2.7, 1.7, 1.2, 1, 0.7],
      12: [9, 2.7, 1.5, 1.4, 1, 1, 0.5],
      13: [8, 4, 2.7, 1.8, 1.1, 0.9, 0.7],
      14: [6.9, 3.9, 1.8, 1.3, 1.3, 1, 1, 0.5],
      15: [14.5, 7.9, 2.9, 1.9, 1.4, 1, 1, 0.7],
      16: [15.5, 8.7, 2, 1.4, 1.3, 1.2, 1, 1, 0.5],
    },
    medium: {
      8: [12.9, 2.9, 1.2, 0.7, 0.4],
      9: [17.2, 3.6, 1.6, 0.9, 0.5],
      10: [26, 5.2, 2.2, 1.5, 0.4, 0.4],
      11: [24, 5.7, 2.8, 1.7, 0.7, 0.5],
      12: [33, 10.6, 3.9, 2, 1, 0.6, 0.3],
      13: [42, 12.6, 5.8, 2.9, 1.2, 0.7, 0.4],
      14: [56, 14.5, 6.7, 3.7, 1.8, 1, 0.5, 0.2],
      15: [85, 17.5, 10.6, 5, 2.9, 1.2, 0.5, 0.3],
      16: [107, 40, 9.6, 4.8, 2.8, 1.4, 1, 0.5, 0.3],
    },
    high: {
      8: [27, 4.2, 1.5, 0.3, 0.1],
      9: [37, 6.8, 2, 0.6, 0.2],
      10: [75, 9.8, 3, 0.9, 0.3, 0.1],
      11: [115, 13.5, 5.1, 1.3, 0.4, 0.2],
      12: [160, 23, 7.8, 1.9, 0.7, 0.2, 0.2],
      13: [250, 36, 10.4, 3.8, 1, 0.2, 0.2],
      14: [410, 55, 17.5, 4.8, 1.8, 0.3, 0.2, 0.2],
      15: [590, 80, 26, 7.6, 2.9, 0.5, 0.2, 0.2],
      16: [980, 127, 25, 8.7, 3.9, 1.9, 0.2, 0.2, 0.2],
    },
  },
  boost: {
    low: {
      8: [7, 2.5, 1.2, 1, 0.4],
      9: [5.8, 1.9, 1.6, 1.1, 0.7],
      10: [9.2, 3.3, 1.4, 1.2, 1, 0.5],
      11: [9.2, 3.2, 2.1, 1.4, 1, 0.7],
      12: [10.6, 3.4, 1.7, 1.4, 1.2, 1, 0.5],
      13: [8.3, 4, 3.3, 2, 1.3, 0.9, 0.7],
      14: [7.3, 4.1, 2, 1.5, 1.3, 1.2, 1, 0.5],
      15: [15.3, 8.1, 3.1, 2.1, 1.6, 1.2, 1, 0.7],
      16: [16.5, 9.3, 2.1, 1.4, 1.3, 1.2, 1.1, 1.1, 0.5],
    },
    medium: {
      8: [15.7, 3.6, 1.5, 0.6, 0.3],
      9: [19, 4.3, 1.8, 0.9, 0.5],
      10: [22, 5, 2.1, 1.6, 0.6, 0.3],
      11: [26, 6.1, 3.2, 1.9, 0.7, 0.5],
      12: [34, 11.4, 4.1, 2, 1.2, 0.6, 0.3],
      13: [44, 13.5, 6.2, 3.1, 1.4, 0.7, 0.4],
      14: [60, 15.5, 7.3, 4.3, 2, 1, 0.5, 0.2],
      15: [91, 18.5, 11.4, 5, 3.1, 1.4, 0.5, 0.3],
      16: [114, 42, 10.4, 5.2, 3.2, 1.6, 1, 0.5, 0.3],
    },
    high: {
      8: [36, 5, 1.3, 0.2, 0.2],
      9: [46, 7.1, 2.1, 0.6, 0.2],
      10: [79, 10.3, 3.2, 0.9, 0.3, 0.2],
      11: [125, 14.2, 5.3, 1.5, 0.4, 0.2],
      12: [175, 25, 8.4, 2.1, 0.7, 0.2, 0.2],
      13: [270, 38, 11.5, 4.2, 1, 0.2, 0.2],
      14: [430, 58, 18.4, 5.2, 2, 0.3, 0.2, 0.2],
      15: [640, 86, 28, 8.4, 3.1, 0.5, 0.2, 0.2],
      16: [1030, 133, 27, 9.3, 4.1, 2.1, 0.2, 0.2, 0.2],
    },
  },
};

/** The multipliers of every bucket, left to right, for a table ('base' or 'boost'), a risk and a number of rows. */
export function multsFor(variant, risk, rows) {
  const half = HALF[variant][risk][rows];
  const mirror = half.slice(0, rows % 2 === 0 ? -1 : half.length).reverse();
  return half.concat(mirror);
}

/** Binomial coefficient C(n, k). */
export function binom(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** The expected return of a full multiplier table, as a fraction of the stake (its rows are one fewer than its buckets). */
export const rtpOf = (mults) => mults.reduce((a, m, k) => a + (binom(mults.length - 1, k) / 2 ** (mults.length - 1)) * m, 0);

/** The bucket for a draw of `rows` random bits: the number of set bits (each set bit is a peg that sent the ball right). */
export const bucketFor = (draw) => {
  let n = 0;
  for (let b = draw; b; b &= b - 1) n++;
  return n;
};

/** The peg decisions of a draw, first row first: 1 is right, 0 is left. */
export const pathOf = (draw, rows) => Array.from({ length: rows }, (_, i) => (draw >> i) & 1);

/** A multiplier as the board prints it: "0.2×", "9.3×", "130×", "1030×". */
export const multText = (m) => (m >= 20 || Number.isInteger(m) ? String(Math.round(m * 10) / 10) : m.toFixed(1)) + '×';
