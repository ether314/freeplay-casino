// Pancake Sort Boost: the Pancake Sort rule with the two hardest stacks (7 flips) paying 111.6x (the Wild table 81.6x), for a 102.0000% return, exact on both tables
// (tools/simulate-pancakesort.mjs, all 720 orders).
import { mountPancakes } from './pancakesort.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './pancakesort-math.js';

export function mount(root, ctx) {
  return mountPancakes(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Pancake Sort Boost', pct: 102 });
}
