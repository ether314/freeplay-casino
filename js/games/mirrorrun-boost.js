// Mirror Run Boost: the Mirror Run rule with a longest run of 1, 2 and 7 paying 40.09x, 3.1x and 7x (the Wild table 18.29x, 3.1x and 9x), for a 102.0000% return, exact on both tables
// (tools/simulate-mirrorrun.mjs, all 2,187 rows).
import { mountMirror } from './mirrorrun.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './mirrorrun-math.js';

export function mount(root, ctx) {
  return mountMirror(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Mirror Run Boost', pct: 102 });
}
