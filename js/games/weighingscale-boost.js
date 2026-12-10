// Weighing Scale Boost: the Weighing Scale rule with a tip of 31 to 37, 39 to 45 and 47 or more paying 2.05x, 5.3x and 16.02x (the Wild table 2.55x, 4.94x and 17.06x), for a 102.0000% return,
// exact on both tables (tools/simulate-weighingscale.mjs, all 1,024 placements).
import { mountScale } from './weighingscale.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './weighingscale-math.js';

export function mount(root, ctx) {
  return mountScale(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Weighing Scale Boost', pct: 102 });
}
