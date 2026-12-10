// Rope Knots Boost: the Rope Knots rule with 4, 5, 6 and 7 loops paying 3.2x, 22x, 320x and 7,288.9x (the Wild table 6.2x, 27x, 220x and 8,281.7x), for a 102.0000% return, exact on both
// tables (tools/simulate-ropeknots.mjs, all 135,135 pairings).
import { mountKnots } from './ropeknots.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './ropeknots-math.js';

export function mount(root, ctx) {
  return mountKnots(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Rope Knots Boost', pct: 102 });
}
