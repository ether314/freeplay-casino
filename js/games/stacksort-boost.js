// Stack Sort Boost: the Stack Sort rule with an already-sorted row paying 17.22x and five passes 8.62x (the Wild table 19.2x and 8.65x), for a 102.0000% return,
// exact on both tables (tools/simulate-stacksort.mjs, all 720 orders).
import { mountStack } from './stacksort.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './stacksort-math.js';

export function mount(root, ctx) {
  return mountStack(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Stack Sort Boost', pct: 102 });
}
