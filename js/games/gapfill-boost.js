// Gap Fill Boost: the Gap Fill rule with a smallest gap of 4 paying 14.88x instead of 9.84x, for a 102.0000% return, exact
// (tools/simulate-gapfill.mjs, all 84 draws).
import { mountGap } from './gapfill.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './gapfill-math.js';

export function mount(root, ctx) {
  return mountGap(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Gap Fill Boost', pct: 102 });
}
