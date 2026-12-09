// Cheapest Route Boost: the Cheapest Route rule with a cheapest cost of 12 paying 4.34x and 13 or more paying 8.06x (instead of 3.02x and 6.32x), for a 102.0000% return,
// exact (tools/simulate-cheapestroute.mjs, all 19,683 grids).
import { mountRoute } from './cheapestroute.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './cheapestroute-math.js';

export function mount(root, ctx) {
  return mountRoute(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Cheapest Route Boost', pct: 102 });
}
