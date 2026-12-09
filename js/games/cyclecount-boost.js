// Cycle Count Boost: the Cycle Count rule with five cycles paying 32.6x instead of 25.4x, for a 102.0000% return, exact
// (tools/simulate-cyclecount.mjs, all 120 arrangements).
import { mountCycles } from './cyclecount.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './cyclecount-math.js';

export function mount(root, ctx) {
  return mountCycles(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Cycle Count Boost', pct: 102 });
}
