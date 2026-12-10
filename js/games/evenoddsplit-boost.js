// Even Odd Split Boost: the Even Odd Split rule with none or six even dice paying 11.64x and three paying 0.3x (Wild 11.64x for none or six), a 102.0000% return, exact on both tables
// (tools/simulate-evenoddsplit.mjs, all 46,656 rolls).
import { mountSplit } from './evenoddsplit.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './evenoddsplit-math.js';

export function mount(root, ctx) {
  return mountSplit(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Even Odd Split Boost', pct: 102 });
}
