// Tide Pools Boost: the Tide Pools rule with 7 units of water paying 5.29x and 8 or more paying 13.22x (instead of 4.12x and 11.84x), for a 102.0000% return, exact
// (tools/simulate-tidepools.mjs, all 4,096 column sets).
import { mountPools } from './tidepools.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tidepools-math.js';

export function mount(root, ctx) {
  return mountPools(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tide Pools Boost', pct: 102 });
}
