// Seating Chart Boost: the Seating Chart rule with 2, 3, 4 and 5 couples together paying 1.02x, 2.9x, 18x and 85.1x (the Wild table 2.52x, 6.4x, 11x and 35.7x), for a 102.0000% return, exact
// on both tables (tools/simulate-seatingchart.mjs, all 3,628,800 seatings).
import { mountSeats } from './seatingchart.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './seatingchart-math.js';

export function mount(root, ctx) {
  return mountSeats(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Seating Chart Boost', pct: 102 });
}
