// Longest Climb: nine tiles numbered 1 to 9 are shuffled into a row (9! = 362,880 equally likely orders). The game finds the longest climb, the most tiles that can be picked left to right so
// that each is bigger than the one before (the longest increasing subsequence), and lights it. Its length, 1 to 9, pays: 1 / 4,861 / 89,497 / 167,449 / 83,029 / 16,465 / 1,513 / 64 / 1 orders
// (the 1 for length 1 is 9 8 7 6 5 4 3 2 1 and the 1 for length 9 is 1 2 3 4 5 6 7 8 9). Pays are multiples of the stake (stake back inside), exact over all orders
// (tools/simulate-longestclimb.mjs). Pure functions only, so the simulator runs the same code as the game.
export const TILES = 9;
export const ORDERS = 362880;

/** Orders by longest climb 1..9 (index 0 unused), counted in tools/simulate-longestclimb.mjs. */
export const COUNTS = [0, 1, 4861, 89497, 167449, 83029, 16465, 1513, 64, 1];
/** Pay (a multiple of the stake) by longest climb 1..9. 96.0000%: 8,288.45 + 4,861 x 2 + 89,497 x 0.7 + 167,449 x 0.6 + 83,029 x 0.9 + 16,465 x 2.5 + 1,513 x 20 + 64 x 200 + 8,288.45 = 348,364.8 = 0.96 x 362,880. */
export const PAYS = [0, 8288.45, 2, 0.7, 0.6, 0.9, 2.5, 20, 200, 8288.45];
/** The Boost: a climb of 8 pays 201x and of 1 or 9 pays 19,142.85x, for a 102.0000% return (64 x 1 + 2 x 10,854.4 = 21,772.8 more). */
export const BOOST_PAYS = [0, 19142.85, 2, 0.7, 0.6, 0.9, 2.5, 20, 201, 19142.85];
/** The Wild table: the same 96% return, but a climb of 3 or 4 (256,946 orders in 362,880) pays nothing and the money moves to the other lengths. */
export const WILD_PAYS = [0, 5740.85, 3, 0, 0, 1.9, 6, 35, 200, 5740.85];
/** The Boost's Wild table: the same +1 on a climb of 8 and +10,854.4 on 1 and 9, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 16595.25, 3, 0, 0, 1.9, 6, 35, 201, 16595.25];

/** The longest climb of a row (an array of 9 tiles): { length, picks }, the positions of one longest climb (deterministic: it ends at the first position where the longest length is reached, and each earlier pick is the leftmost that fits). */
export function longestClimb(row) {
  const d = row.map(() => 1);
  for (let i = 0; i < row.length; i++) for (let j = 0; j < i; j++) if (row[j] < row[i] && d[j] + 1 > d[i]) d[i] = d[j] + 1;
  const length = Math.max(...d);
  let end = d.indexOf(length);
  const picks = [end];
  for (let want = length - 1; want >= 1; want--) {
    let j = 0;
    while (!(j < end && d[j] === want && row[j] < row[end])) j++;
    picks.unshift(j);
    end = j;
  }
  return { length, picks };
}
export const lengthOf = (row) => longestClimb(row).length;

/** Units returned for a stake in units (whole ₿) and a row. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, row, pays = PAYS) => Math.round(stake * pays[lengthOf(row)]);

/** Every row, as arrays of the tiles 1 to 9 (Heap's algorithm). */
export function* allRows() {
  const a = Array.from({ length: TILES }, (_, i) => i + 1);
  const c = new Array(TILES).fill(0);
  yield a.slice();
  let i = 0;
  while (i < TILES) {
    if (c[i] < i) {
      const k = i % 2 ? c[i] : 0;
      [a[k], a[i]] = [a[i], a[k]];
      yield a.slice();
      c[i]++;
      i = 0;
    } else { c[i] = 0; i++; }
  }
}
