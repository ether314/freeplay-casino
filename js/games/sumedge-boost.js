// Sum Edge Boost: the Sum Edge rule with a sum of 3, 4, 17 or 18 paying 11.44x and 5, 6, 15 or 16 paying 1.7x (Wild 7.74x and 2.7x), a 102.0000% return, exact on both tables
// (tools/simulate-sumedge.mjs, all 216 rolls).
import { mountEdge } from './sumedge.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './sumedge-math.js';

export function mount(root, ctx) {
  return mountEdge(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Sum Edge Boost', pct: 102 });
}
