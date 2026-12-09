// Tangle: five tiles numbered 1 to 5 are shuffled into a row, all 120 orders equally likely. An inversion is a pair of tiles that stand in the wrong order
// (a bigger number to the left of a smaller one), so a row has 0 to 10 inversions: 0 is the tiles in order, 10 is exactly backwards. Both extremes are
// rare and pay the most. The pay depends on how far the inversion count is from the middle (5), as min(inversions, 10 - inversions), 0 to 5, as a
// multiple of the stake (stake back inside it). Orders by inversions 0..10: 1, 4, 9, 15, 20, 22, 20, 15, 9, 4, 1. Exact over all 120 orders
// (tools/simulate-tangle.mjs). Pure functions only, so the simulator runs the same code as the game.
export const TILES = 5;
export const ORDERS = 120;
export const MAX_INVERSIONS = 10;

/** Pay (a multiple of the stake) by distance from the middle d = min(inversions, 10 - inversions): 0 and 10 inversions (2 orders) pay 27.5x. */
export const PAYS = [27.5, 3, 1, 0.4, 0.1, 0.1];
/** The Boost: a perfectly tidy or perfectly backwards row pays 31.1x, for a 102% return. */
export const BOOST_PAYS = [31.1, 3, 1, 0.4, 0.1, 0.1];
/** The Wild table: the same 96% return, but distances 4 and 5 (62 orders in 120) pay nothing and the money moves to the other four.
 * 2 x 24.6 + 8 x 3 + 18 x 1.5 + 30 x 0.5 = 115.2 = 0.96 x 120, exact (tools/simulate-tangle.mjs). */
export const WILD_PAYS = [24.6, 3, 1.5, 0.5, 0, 0];
/** The Boost's Wild table: the same +3.6 on the two extremes as the Calm Boost, so 28.2 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [28.2, 3, 1.5, 0.5, 0, 0];

/** The inverted pairs [i, j] (positions i < j with order[i] > order[j]) of a row. */
export function inversionPairs(order) {
  const out = [];
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) if (order[i] > order[j]) out.push([i, j]);
  return out;
}

export const inversions = (order) => inversionPairs(order).length;

/** The distance of a row's inversion count from the middle: min(inversions, 10 - inversions). */
export const distance = (order) => { const n = inversions(order); return Math.min(n, MAX_INVERSIONS - n); };

/** Units returned for a stake in units (whole ₿) and a row. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, order, pays = PAYS) => Math.round(stake * pays[distance(order)]);

/** Every order of the tiles 1..5, as arrays. */
export function* allOrders() {
  const a = [1, 2, 3, 4, 5];
  function* go(k) {
    if (k === a.length) { yield a.slice(); return; }
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      yield* go(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  }
  yield* go(0);
}
