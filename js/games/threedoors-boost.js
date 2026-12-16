// Three Doors Boost: the Three Doors rule with a win paying 3.06x when you stay and 1.53x when you switch, for a 102.0000% return on both choices, exact over all 18 cases
// (tools/simulate-threedoors.mjs).
import { mountDoors } from './threedoors.js';
import { BOOST_PAYS } from './threedoors-math.js';

export function mount(root, ctx) {
  return mountDoors(root, ctx, { pays: BOOST_PAYS, title: 'Three Doors Boost', pct: 102 });
}
