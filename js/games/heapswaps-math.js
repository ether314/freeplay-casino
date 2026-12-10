// Heap Swaps: seven keys numbered 1 to 7 are dealt in a random order (all 5,040 orders equally likely) and each is added, in turn, to a binary min-heap: the key
// goes into the next free place of the tree (filled level by level, left to right), and while its parent is bigger it swaps places with the parent, moving up.
// The total number of swaps over the seven keys is 0 to 10, and it pays by band: no swaps at all (80 orders) and nine or ten swaps (11 orders) are rare and pay
// the most. The pay is a multiple of the stake (stake back inside it). Orders by swaps 0..10: 80, 360, 780, 1,109, 1,133, 849, 472, 192, 54, 10, 1.
// Exact over all 5,040 orders (tools/simulate-heapswaps.mjs). Pure functions only, so the simulator runs the same code as the game.
export const KEYS = 7;
export const ORDERS = 5040;

/** The six pay bands, by swaps: none, 1 to 2, 3 to 4, 5 to 6, 7 to 8, 9 to 10. */
export const BAND_LABELS = ['0 swaps', '1 to 2 swaps', '3 to 4 swaps', '5 to 6 swaps', '7 to 8 swaps', '9 to 10 swaps'];
/** Orders in each band, counted in tools/simulate-heapswaps.mjs. */
export const COUNTS = [80, 1140, 2242, 1321, 246, 11];
/** Pay (a multiple of the stake) by band. 96.0000%: 80 x 6.03 + 1,140 x 0.3 + 2,242 x 0.4 + 1,321 x 1 + 246 x 3 + 11 x 96.2 = 4,838.4. */
export const PAYS = [6.03, 0.3, 0.4, 1, 3, 96.2];
/** The Boost: 0 swaps pays 9.59 and 9 to 10 swaps 97.8, for a 102.0000% return (80 x 3.56 + 11 x 1.6 = 302.4 more). */
export const BOOST_PAYS = [9.59, 0.3, 0.4, 1, 3, 97.8];
/** The Wild table: the same 96% return, but 1 to 4 swaps (3,382 orders in 5,040) pay nothing and the money moves to the other bands. */
export const WILD_PAYS = [10.06, 0, 0, 1.5, 4, 97.1];
/** The Boost's Wild table: the same +3.56 and +1.6 as the Calm Boost, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [13.62, 0, 0, 1.5, 4, 98.7];

/** The steps of building the heap from an order: for each key, the slot it was put in and the swaps it made, each as [childSlot, parentSlot]. */
export function build(order) {
  const heap = [];
  const steps = [];
  for (const key of order) {
    heap.push(key);
    let i = heap.length - 1;
    const slot = i;
    const swaps = [];
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= heap[i]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      swaps.push([i, p]);
      i = p;
    }
    steps.push({ key, slot, swaps });
  }
  return { heap, steps };
}

/** The total number of swaps, 0 to 10. */
export const swapsFor = (order) => build(order).steps.reduce((n, s) => n + s.swaps.length, 0);

/** The pay band of a swap count, 0 to 5. */
export const bandOf = (swaps) => (swaps === 0 ? 0 : swaps <= 2 ? 1 : swaps <= 4 ? 2 : swaps <= 6 ? 3 : swaps <= 8 ? 4 : 5);

/** Units returned for a stake in units (whole ₿) and an order of the keys. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, order, pays = PAYS) => Math.round(stake * pays[bandOf(swapsFor(order))]);

/** Every order of the keys 1..7, as arrays. */
export function* allOrders() {
  const a = [1, 2, 3, 4, 5, 6, 7];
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
