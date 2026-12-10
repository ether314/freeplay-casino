// Odd One Out Boost: the Odd One Out rule with no odd one paying 12.17x, one 0.65x and two 1.55x (Wild 13.42x, 0.7x and 2.05x), a 102.0000% return, exact on both tables
// (tools/simulate-oddone.mjs, all 7,776 rolls).
import { mountOdd } from './oddone.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './oddone-math.js';

export function mount(root, ctx) {
  return mountOdd(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Odd One Out Boost', pct: 102 });
}
