// Dice Order Boost: the Dice Order rule with a straight paying 1.74x and a climb or fall 1.3x (Wild 1.24x and 1.6x), a 102.0000% return, exact on both tables
// (tools/simulate-diceorder.mjs, all 216 rolls).
import { mountOrder } from './diceorder.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './diceorder-math.js';

export function mount(root, ctx) {
  return mountOrder(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Dice Order Boost', pct: 102 });
}
