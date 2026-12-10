// Pancake Sort: six pancakes of different sizes, 1 (smallest) to 6, are stacked in a random order (all 720 orders equally likely). The game sorts the stack with a
// spatula the shortest way: each flip slides the spatula under the top k pancakes (k from 2 to 6) and turns that part of the stack upside down. The stack is sorted
// when the smallest pancake is on top and the sizes grow downwards. The fewest flips, 0 to 7, pays: an already sorted stack (1 order) and the two hardest stacks
// (7 flips, 2 orders) are the rarest and pay the most. The pay is a multiple of the stake (stake back inside it). Orders by fewest flips 0..7: 1, 5, 20, 79, 199,
// 281, 133, 2. Exact over all 720 orders (tools/simulate-pancakesort.mjs). Pure functions only, so the simulator runs the same code as the game.
export const PANCAKES = 6;
export const ORDERS = 720;
export const MAX_FLIPS = 7;

/** Orders by fewest flips 0..7, counted in tools/simulate-pancakesort.mjs. */
export const COUNTS = [1, 5, 20, 79, 199, 281, 133, 2];
/** Pay (a multiple of the stake) by fewest flips 0..7. 96.0000%: 59 + 5 x 3 + 20 x 1.5 + 79 x 0.6 + 199 x 0.3 + 281 x 0.5 + 133 x 1.2 + 2 x 90 = 691.2. */
export const PAYS = [59, 3, 1.5, 0.6, 0.3, 0.5, 1.2, 90];
/** The Boost: the two hardest stacks (7 flips) pay 111.6, for a 102.0000% return (2 x 21.6 = 43.2 more). */
export const BOOST_PAYS = [59, 3, 1.5, 0.6, 0.3, 0.5, 1.2, 111.6];
/** The Wild table: the same 96% return, but 3 and 4 flips (278 orders in 720) pay nothing and the money moves to the other counts. */
export const WILD_PAYS = [30.7, 4, 2, 0, 0, 1, 1.5, 60];
/** The Boost's Wild table: the same +21.6 on 7 flips, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [30.7, 4, 2, 0, 0, 1, 1.5, 81.6];

/** The stack after a flip of the top k pancakes (a new array; the top pancake is first). */
export const flip = (stack, k) => stack.slice(0, k).reverse().concat(stack.slice(k));

export const SORTED = [1, 2, 3, 4, 5, 6];
const key = (s) => s.join('');

// every stack's fewest flips, by a breadth-first search outward from the sorted stack (a flip undoes itself, so the search can run backwards)
const DIST = new Map([[key(SORTED), 0]]);
{
  let frontier = [SORTED];
  while (frontier.length) {
    const next = [];
    for (const s of frontier) for (let k = 2; k <= PANCAKES; k++) {
      const t = flip(s, k);
      if (!DIST.has(key(t))) { DIST.set(key(t), DIST.get(key(s)) + 1); next.push(t); }
    }
    frontier = next;
  }
}

/** The fewest flips that sort a stack. */
export const flipsFor = (stack) => DIST.get(key(stack));

/** A shortest sequence of flips (each the number of top pancakes turned) that sorts the stack. */
export function solve(stack) {
  const out = [];
  let s = stack.slice();
  while (flipsFor(s) > 0) {
    for (let k = 2; k <= PANCAKES; k++) {
      const t = flip(s, k);
      if (flipsFor(t) === flipsFor(s) - 1) { out.push(k); s = t; break; }
    }
  }
  return out;
}

/** Units returned for a stake in units (whole ₿) and a stack. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, stack, pays = PAYS) => Math.round(stake * pays[flipsFor(stack)]);

/** Every order of the pancakes 1..6, as arrays. */
export function* allOrders() {
  const a = SORTED.slice();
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
