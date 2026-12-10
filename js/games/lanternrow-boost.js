// Lantern Row Boost: the Lantern Row rule with a longest dark gap of 8 paying 11.02x and of 9 or more paying 44.44x (the Wild table 13.02x and 56.79x), for a 102.0000% return, exact on both
// tables (tools/simulate-lanternrow.mjs, all 4,096 rows).
import { mountLanterns } from './lanternrow.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './lanternrow-math.js';

export function mount(root, ctx) {
  return mountLanterns(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Lantern Row Boost', pct: 102 });
}
