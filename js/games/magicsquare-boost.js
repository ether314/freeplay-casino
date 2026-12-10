// Magic Square Boost: the Magic Square rule with a true magic square (8 lines) paying 7,070x (the Wild table 12,878.2x), for a 102.0000% return, exact on both tables
// (tools/simulate-magicsquare.mjs, all 362,880 arrangements).
import { mountMagic } from './magicsquare.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './magicsquare-math.js';

export function mount(root, ctx) {
  return mountMagic(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Magic Square Boost', pct: 102 });
}
