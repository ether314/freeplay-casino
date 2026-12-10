// Domino Chain Boost: the Domino Chain rules with the ring paying 39.27x, for a 101.9979% return, exact
// (tools/simulate-dominochain.mjs, all 3,276 hands).
import { mountDomino } from './dominochain.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './dominochain-math.js';

export function mount(root, ctx) {
  return mountDomino(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Domino Chain Boost', pct: 102 });
}
