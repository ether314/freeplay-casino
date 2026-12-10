// Parking Lot Boost: the Parking Lot rule with 3, 4 and 5 cars turned away paying 5x, 45x and 363.92x (the Wild table 8x, 25x and 270.12x), for a 102.0000% return, exact on both tables
// (tools/simulate-parkinglot.mjs, all 46,656 lists of wishes).
import { mountPark } from './parkinglot.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './parkinglot-math.js';

export function mount(root, ctx) {
  return mountPark(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Parking Lot Boost', pct: 102 });
}
