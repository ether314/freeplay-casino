// Gap Dice Boost: the Gap Dice rule with a biggest gap of 0 paying 20.17x, 3 paying 1.1x, 4 paying 3.3x and 5 paying 10.15x (Wild 8.37x, 1.6x, 4.3x and 10.15x), a 102.0000% return, exact on both tables
// (tools/simulate-gapdice.mjs, all 1,296 rolls).
import { mountGap } from './gapdice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './gapdice-math.js';

export function mount(root, ctx) {
  return mountGap(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Gap Dice Boost', pct: 102 });
}
