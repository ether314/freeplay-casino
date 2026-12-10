// Latin Check Boost: the Latin Check rule with 4 and 6 complete lines paying 6.11x and 163.56x (the Wild table 8.11x and 368.61x), for a 102.0000% return, exact on both
// tables (tools/simulate-latincheck.mjs, all 19,683 grids).
import { mountLatin } from './latincheck.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './latincheck-math.js';

export function mount(root, ctx) {
  return mountLatin(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Latin Check Boost', pct: 102 });
}
