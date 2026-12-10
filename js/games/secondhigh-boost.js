// Second Highest Boost: the Second Highest rule with a second highest of 1 paying 8.01x, 2 paying 2.3x and 3 paying 1.05x (Wild 8.01x, 2.3x and 1.25x), a 102.0000% return, exact on both tables
// (tools/simulate-secondhigh.mjs, all 1,296 rolls).
import { mountSecond } from './secondhigh.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './secondhigh-math.js';

export function mount(root, ctx) {
  return mountSecond(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Second Highest Boost', pct: 102 });
}
