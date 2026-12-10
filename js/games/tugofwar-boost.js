// Tug of War Boost: the Tug of War rule with a flag 8 to 9, 10 to 11, 12 to 13 and 14 or more from the middle paying 1.68x, 3.01x, 9.12x and 42.52x (the Wild table 2.13x, 3.51x, 6.6x and 20.62x), for a
// 102.0000% return, exact on both tables (tools/simulate-tugofwar.mjs, all 1,679,616 sets of rolls).
import { mountTug } from './tugofwar.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tugofwar-math.js';

export function mount(root, ctx) {
  return mountTug(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tug of War Boost', pct: 102 });
}
