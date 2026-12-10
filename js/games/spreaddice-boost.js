// Spread Dice Boost: the Spread Dice rule with a spread of 0 paying 30.67x, 1 paying 2.24x and 2 paying 1.3x (Wild 38.37x, 2.24x and 1.3x), a 102.0000% return, exact on both tables
// (tools/simulate-spreaddice.mjs, all 1,296 rolls).
import { mountSpread } from './spreaddice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './spreaddice-math.js';

export function mount(root, ctx) {
  return mountSpread(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Spread Dice Boost', pct: 102 });
}
