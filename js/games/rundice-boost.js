// Run Dice Boost: the Run Dice rule with a run of five paying 314.92x, four 14x and three 3.2x (Wild 272.42x, 16x and 3.7x), a 102.0000% return, exact on both tables
// (tools/simulate-rundice.mjs, all 7,776 rolls).
import { mountRun } from './rundice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './rundice-math.js';

export function mount(root, ctx) {
  return mountRun(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Run Dice Boost', pct: 102 });
}
