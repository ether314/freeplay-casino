// Hailstone Boost: the Hailstone rule with 31 to 60 steps paying 1.26x and 61 or more paying 4.31x (instead of 1.2x and 3.86x), for a 102.0000% return, exact
// (tools/simulate-hailstone.mjs, all 63 start numbers).
import { mountHail } from './hailstone.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './hailstone-math.js';

export function mount(root, ctx) {
  return mountHail(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Hailstone Boost', pct: 102 });
}
