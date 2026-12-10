// Stack Sort: six tiles numbered 1 to 6 are dealt in a random order (all 720 orders equally likely). One pass through a stack goes like this: walk along the
// row, and before each tile is put on the stack, take every smaller tile off the top of the stack and send it to the output; then push the tile. At the end
// everything left on the stack comes off, top first. The output is the next row. Pass after pass, the row gets closer to sorted (1 2 3 4 5 6), and the number
// of passes it takes, 0 to 5, pays: a row already in order (0 passes) and a row that needs the full five passes are both rare and pay the most. The pay is a
// multiple of the stake (stake back inside it). Orders by passes 0..5: 1, 131, 276, 198, 90, 24. Exact over all 720 orders (tools/simulate-stacksort.mjs).
// Pure functions only, so the simulator runs the same code as the game.
export const TILES = 6;
export const ORDERS = 720;
export const MAX_PASSES = 5;

/** Pay (a multiple of the stake) by number of passes 0..5. 96.0000%: 1 x 10.02 + 131 x 0.3 + 276 x 0.5 + 198 x 1 + 90 x 1.5 + 24 x 7.12 = 691.2. */
export const PAYS = [10.02, 0.3, 0.5, 1, 1.5, 7.12];
/** The Boost: 0 passes pays 17.22 and 5 passes 8.62, for a 102.0000% return (1 x 7.2 + 24 x 1.5 = 43.2 more). */
export const BOOST_PAYS = [17.22, 0.3, 0.5, 1, 1.5, 8.62];
/** The Wild table: the same 96% return, but one and two passes (407 orders in 720) pay nothing and the money moves to the other counts. */
export const WILD_PAYS = [12, 0, 0, 1.2, 3, 7.15];
/** The Boost's Wild table: the same +7.2 and +1.5 on 0 and 5 passes as the Calm Boost, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [19.2, 0, 0, 1.2, 3, 8.65];
/** Orders by number of passes 0..5, counted in tools/simulate-stacksort.mjs. */
export const COUNTS = [1, 131, 276, 198, 90, 24];

/** One pass of a row through a stack: the output row. */
export function pass(row) {
  const out = [], stack = [];
  for (const x of row) {
    while (stack.length && stack[stack.length - 1] < x) out.push(stack.pop());
    stack.push(x);
  }
  while (stack.length) out.push(stack.pop());
  return out;
}

export const isSorted = (row) => row.every((x, i) => i === 0 || row[i - 1] < x);

/** The rows the game shows: the dealt row, then the row after each pass, ending with the first sorted row. */
export function rowsFor(order) {
  const rows = [order.slice()];
  while (!isSorted(rows[rows.length - 1])) rows.push(pass(rows[rows.length - 1]));
  return rows;
}

/** How many passes it takes to sort the row. */
export const passesFor = (order) => rowsFor(order).length - 1;

/** Units returned for a stake in units (whole ₿) and an order of the tiles. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, order, pays = PAYS) => Math.round(stake * pays[passesFor(order)]);

/** Every order of the tiles 1..6, as arrays. */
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
