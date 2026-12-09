// Tangle Boost: the Tangle rule with a perfectly tidy or perfectly backwards row paying 31.1x instead of 27.5x, for a 102.0000% return, exact
// (tools/simulate-tangle.mjs, all 120 orders).
import { mountTangle } from './tangle.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tangle-math.js';

export function mount(root, ctx) {
  return mountTangle(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tangle Boost', pct: 102 });
}
