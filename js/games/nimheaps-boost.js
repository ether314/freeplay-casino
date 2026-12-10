// Nim Heaps Boost: the Nim Heaps rule with winning moves of 6 and 7 sticks paying 3.04x and 14.82x (the Wild table 3.04x and 19.31x), for a 102.0000% return, exact on both
// tables (tools/simulate-nimheaps.mjs, all 343 positions).
import { mountNim } from './nimheaps.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './nimheaps-math.js';

export function mount(root, ctx) {
  return mountNim(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Nim Heaps Boost', pct: 102 });
}
