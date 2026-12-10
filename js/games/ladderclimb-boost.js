// Ladder Climb Boost: the Ladder Climb rule with rails 3, 4 and 5 paying 1.24x, 3.72x and 5.27x (the Wild table 2.54x, 3.62x and 7.07x), for a 102.0000% return, exact on both tables
// (tools/simulate-ladderclimb.mjs, all 262,144 ladders).
import { mountLadder } from './ladderclimb.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './ladderclimb-math.js';

export function mount(root, ctx) {
  return mountLadder(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Ladder Climb Boost', pct: 102 });
}
