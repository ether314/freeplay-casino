// Subset Sum Boost: the Subset Sum rule with 6 hits, 7 to 9 hits and 10 or more paying 3.22x, 4.14x and 69.23x (the Wild table 4.18x, 4.42x and 169.26x), for a 102.0000% return,
// exact on both tables (tools/simulate-subsetsum.mjs, all 531,441 draws).
import { mountSubset } from './subsetsum.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './subsetsum-math.js';

export function mount(root, ctx) {
  return mountSubset(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Subset Sum Boost', pct: 102 });
}
