// Dial Spread Boost: the Dial Spread rule with three equal dials paying 26.7x instead of 20.7x, for a 102.0000% return, exact
// (tools/simulate-dialspread.mjs, all 1,000 outcomes).
import { mountDials } from './dialspread.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './dialspread-math.js';

export function mount(root, ctx) {
  return mountDials(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Dial Spread Boost', pct: 102 });
}
