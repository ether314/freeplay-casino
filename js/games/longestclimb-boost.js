// Longest Climb Boost: the Longest Climb rule with a climb of 8 paying 201x and a climb of 1 or 9 paying 19,142.85x (the Wild table 201x and 16,595.25x), for a 102.0000% return, exact on
// both tables (tools/simulate-longestclimb.mjs, all 362,880 orders).
import { mountClimb } from './longestclimb.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './longestclimb-math.js';

export function mount(root, ctx) {
  return mountClimb(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Longest Climb Boost', pct: 102 });
}
