// Elevator Stops Boost: the Elevator Stops rule with 1, 2 and 3 different floors paying 1,041.36x, 18x and 1.7x (the Wild table 1,216.36x, 23x and 2.2x), for a 102.0000% return, exact on both
// tables (tools/simulate-elevatorstops.mjs, all 262,144 lists).
import { mountLift } from './elevatorstops.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './elevatorstops-math.js';

export function mount(root, ctx) {
  return mountLift(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Elevator Stops Boost', pct: 102 });
}
