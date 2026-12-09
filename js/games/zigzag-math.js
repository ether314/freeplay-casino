// Zigzag: six bars of different heights (1 to 6) stand in a random order, all 720 orders equally likely. Walk along the row: every bar where the
// direction changes (it is higher than both neighbors, or lower than both) is a turn. The row has 4 inner bars, so 0 to 4 turns. Fewer turns pay
// more: 0 turns is a row that only climbs or only falls (2 orders in 720, 1 in 360). The pay is a multiple of the stake (stake back inside it). Exact
// over all 720 orders (tools/simulate-zigzag.mjs). Pure functions only, so the simulator runs the same code as the game.
export const BARS = 6;
export const ORDERS = 720;

/** Pay (a multiple of the stake) by number of turns 0..4. Orders by turns: 2, 60, 236, 300, 122. */
export const PAYS = [20.4, 4, 1, 0.5, 0.2];
/** The Boost: a row with no turns pays 42, for a 102% return. */
export const BOOST_PAYS = [42, 4, 1, 0.5, 0.2];
/** The Wild table: the same 96% return, but three and four turns (422 orders in 720) pay nothing and the money moves to fewer turns.
 * 2 x 19.6 + 60 x 3 + 236 x 2 = 691.2 = 0.96 x 720, exact (tools/simulate-zigzag.mjs). */
export const WILD_PAYS = [19.6, 3, 2, 0, 0];
/** The Boost's Wild table: the same +21.6 on a row with no turns as the Calm Boost, so 41.2 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [41.2, 3, 2, 0, 0];

/** The number of turns in an order of heights (an array of numbers). */
export function turns(heights) {
  let n = 0;
  for (let i = 1; i < heights.length - 1; i++) if ((heights[i] - heights[i - 1]) * (heights[i + 1] - heights[i]) < 0) n++;
  return n;
}

/** Units returned for a stake in units (whole ₿) and an order. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, heights, pays = PAYS) => Math.round(stake * pays[turns(heights)]);

/** Every order of the heights 1..6, as arrays. */
export function* allOrders() {
  const a = [1, 2, 3, 4, 5, 6];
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
