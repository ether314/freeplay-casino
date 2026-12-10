// Pairing Dice Boost: the Pairing Dice rule with no pairs paying 3.01x, two pairs 0.92x and three pairs 6.47x (Wild 3.01x, 1.42x and 3.97x), a 102.0000% return, exact on both tables
// (tools/simulate-pairingdice.mjs, all 46,656 rolls).
import { mountPairing } from './pairingdice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './pairingdice-math.js';

export function mount(root, ctx) {
  return mountPairing(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Pairing Dice Boost', pct: 102 });
}
