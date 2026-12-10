// Hat Check Boost: the Hat Check rule with 3, 4, 5 and 7 guests right paying 3.2x, 11x, 16x and 248.9x (the Wild table 5.2x, 11x, 21x and 443.8x), for a 102.0000% return, exact on both tables
// (tools/simulate-hatcheck.mjs, all 5,040 returns).
import { mountHats } from './hatcheck.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './hatcheck-math.js';

export function mount(root, ctx) {
  return mountHats(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Hat Check Boost', pct: 102 });
}
