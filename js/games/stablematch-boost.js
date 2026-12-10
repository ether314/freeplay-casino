// Stable Marriage Boost: the Stable Marriage rule with the outcomes (2 stable, 0 first choices), (3, 1), (3, 2) and (3, 3) paying 28x, 33.18x, 11x and 6.02x (the Wild table 23x, 35.61x, 13x and
// 9.03x), for a 102.0000% return, exact on both tables (tools/simulate-stablematch.mjs, all 46,656 sets of lists).
import { mountMatch } from './stablematch.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './stablematch-math.js';

export function mount(root, ctx) {
  return mountMatch(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Stable Marriage Boost', pct: 102 });
}
