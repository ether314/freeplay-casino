// Pairing Up Boost: the Pairing Up rule with the last three bands (everyone paired in 5 to 6, 7 to 9 and 10 or more ways) paying 1.94x, 4.26x and 24.42x (the Wild table 4.01x, 8.14x
// and 34.32x), for a 102.0000% return, exact on both tables (tools/simulate-pairingup.mjs, all 65,536 sets of links).
import { mountPairing } from './pairingup.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './pairingup-math.js';

export function mount(root, ctx) {
  return mountPairing(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Pairing Up Boost', pct: 102 });
}
