// Lattice Walk Boost: the Lattice Walk rule with an exit along the edge paying 5.12x, one in 1.62x and two in 1.09x (Wild 5.12x, 1.72x and 1.14x), a 102.0000% return, exact on both tables
// (tools/simulate-latticewalk.mjs, all 1,024 rolls).
import { mountWalk } from './latticewalk.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './latticewalk-math.js';

export function mount(root, ctx) {
  return mountWalk(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Lattice Walk Boost', pct: 102 });
}
