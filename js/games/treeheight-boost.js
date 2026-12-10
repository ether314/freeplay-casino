// Tree Height Boost: the Tree Height rule with a balanced tree paying 10.26x and a bare chain 22x (the Wild table 6.86x and 17.65x), for a 102.0000% return,
// exact on both tables (tools/simulate-treeheight.mjs, all 5,040 orders).
import { mountTree } from './treeheight.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './treeheight-math.js';

export function mount(root, ctx) {
  return mountTree(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tree Height Boost', pct: 102 });
}
