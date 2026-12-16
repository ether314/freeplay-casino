// Sealed Bid Boost: the Sealed Bid rule with wins paying 5.12 / (b - 1): 5.12x for a bid of 2, 2.56x for 3 and 1.28x for 5, a tie still returning the stake, a 102.0000% return for every bid, exact over the 6 house ranks
// (tools/simulate-sealedbid.mjs).
import { mountBid } from './sealedbid.js';
import { BOOST_PAYS } from './sealedbid-math.js';

export function mount(root, ctx) {
  return mountBid(root, ctx, { pays: BOOST_PAYS, title: 'Sealed Bid Boost', pct: 102 });
}
