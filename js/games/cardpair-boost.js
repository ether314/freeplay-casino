// Card Pair Draw Boost: the Card Pair Draw rule with one color paying 11.32x and two pairs 2.8x (Wild 9.32x and 4.3x), a 102.0000% return, exact on both tables
// (tools/simulate-cardpair.mjs, all 792 rolls).
import { mountPair } from './cardpair.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './cardpair-math.js';

export function mount(root, ctx) {
  return mountPair(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Card Pair Draw Boost', pct: 102 });
}
