// Tree Height: seven keys numbered 1 to 7 are dealt in a random order (all 5,040 orders equally likely) and each is inserted, in turn, into a binary
// search tree: a key smaller than a node goes to its left, a bigger one to its right, down until there is a free place. The first key is the root. The
// height of the finished tree is the number of nodes on its longest root-to-leaf path, 3 to 7. A perfectly balanced tree (height 3, 80 orders) and a bare
// chain (height 7, 64 orders) are both rare and pay the most; the middling heights are common and pay little. The pay is a multiple of the stake (stake back
// inside it). Orders by height 3..7: 80, 2,240, 2,048, 608, 64. Exact over all 5,040 orders (tools/simulate-treeheight.mjs). Pure functions only.
export const KEYS = 7;
export const ORDERS = 5040;

/** Pay (a multiple of the stake) by tree height 3..7 (indexes 0 to 2 unused). 96.0000%: 80 x 8.4 + 2,240 x 0.3 + 2,048 x 0.5 + 608 x 2 + 64 x 19.6 = 4,838.4. */
export const PAYS = [0, 0, 0, 8.4, 0.3, 0.5, 2, 19.6];
/** The Boost: heights 3 and 7 pay 10.26 and 22, for a 102.0000% return (80 x 1.86 + 64 x 2.4 = 302.4 more). */
export const BOOST_PAYS = [0, 0, 0, 10.26, 0.3, 0.5, 2, 22];
/** The Wild table: the same 96% return, but heights 4 (44% of orders) pay nothing and the money moves to the other heights. */
export const WILD_PAYS = [0, 0, 0, 5, 0, 0.8, 3, 15.25];
/** The Boost's Wild table: the same +302.4 split (+1.86 on height 3, +2.4 on height 7), for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 6.86, 0, 0.8, 3, 17.65];
/** Orders by tree height 3..7, counted in tools/simulate-treeheight.mjs. */
export const COUNTS = { 3: 80, 4: 2240, 5: 2048, 6: 608, 7: 64 };

/** The tree grown by inserting `order` (an array of the keys 1..7) one by one: for every key, its depth (the root is 0) and its parent key (0 for the root). */
export function grow(order) {
  const left = {}, right = {}, depth = {}, parent = {};
  const root = order[0];
  depth[root] = 0; parent[root] = 0;
  for (let i = 1; i < order.length; i++) {
    const k = order[i];
    let at = root, d = 0;
    for (;;) {
      d++;
      const side = k < at ? left : right;
      if (side[at] === undefined) { side[at] = k; depth[k] = d; parent[k] = at; break; }
      at = side[at];
    }
  }
  return { depth, parent };
}

/** The height of the tree: the number of nodes on its longest path. */
export const height = (order) => Math.max(...Object.values(grow(order).depth)) + 1;

/** The keys on one longest root-to-leaf path (the deepest key's ancestors), root first. */
export function longestPath(order) {
  const { depth, parent } = grow(order);
  let deep = order[0];
  for (const k of order) if (depth[k] > depth[deep]) deep = k;
  const path = [];
  for (let k = deep; k; k = parent[k]) path.unshift(k);
  return path;
}

/** Units returned for a stake in units (whole ₿) and an order of the keys. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, order, pays = PAYS) => Math.round(stake * pays[height(order)]);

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
