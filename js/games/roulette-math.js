// European roulette maths, shared by European Roulette (js/games/roulette.js) and European Roulette Boost
// (js/games/roulette-boost.js). One zero and 37 equally likely numbers. A winning bet pays a total multiple of its
// stake, stake included: straight-up 36 (35:1), even money 2 (1:1), dozens and columns 3 (2:1).
// tools/simulate-roulette.mjs checks both tables by enumerating the 37 numbers.

/** Red numbers. Zero is green, and every other number not listed here is black. */
export const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');

/** Total multiple (stake included) each bet type returns when it wins. Base: 36/37 = 97.2973% on every bet. */
export const BASE_TOTALS = { straight: 36, even: 2, dozen: 3 };
/**
 * Boost totals. Straight-up is exact: 1.02 × 37 = 37.74, so a 36.74:1 pay returns 102.0000%.
 * Even money and dozens cannot be exact at two decimals. 2.10 (pays 1.10:1) returns 102.1622%, the closest pay to 102%.
 * 3.15 (pays 2.15:1) also returns 102.1622%: 3.14 and 3.15 are equally close to 3.145, and the higher one favors the player.
 */
export const BOOST_TOTALS = { straight: 37.74, even: 2.1, dozen: 3.15 };

/** Total return multiple of the stake (stake included) when `key` is bet on and `n` comes up. */
export function multipleFor(key, n, totals = BASE_TOTALS) {
  if (key.startsWith('n:')) return Number(key.slice(2)) === n ? totals.straight : 0;
  if (n === 0) return 0;
  switch (key) {
    case 'red': return colorOf(n) === 'red' ? totals.even : 0;
    case 'black': return colorOf(n) === 'black' ? totals.even : 0;
    case 'even': return n % 2 === 0 ? totals.even : 0;
    case 'odd': return n % 2 === 1 ? totals.even : 0;
    case 'low': return n <= 18 ? totals.even : 0;
    case 'high': return n >= 19 ? totals.even : 0;
    case 'd1': return n <= 12 ? totals.dozen : 0;
    case 'd2': return n > 12 && n <= 24 ? totals.dozen : 0;
    case 'd3': return n > 24 ? totals.dozen : 0;
    case 'c1': return n % 3 === 1 ? totals.dozen : 0;
    case 'c2': return n % 3 === 2 ? totals.dozen : 0;
    case 'c3': return n % 3 === 0 ? totals.dozen : 0;
    default: return 0;
  }
}
