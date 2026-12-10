// Dice Difference Boost: the Dice Difference rule with a difference of 0 paying 0.41x, 1 paying 0.51x and 5 paying 4.78x (Wild 0.58x and 3.52x), a 102.0000% return, exact on both tables
// (tools/simulate-dicedifference.mjs, all 36 rolls).
import { mountDiff } from './dicedifference.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './dicedifference-math.js';

export function mount(root, ctx) {
  return mountDiff(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Dice Difference Boost', pct: 102 });
}
