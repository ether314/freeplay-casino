// Four Doors Boost: the Four Doors rule with a win paying 4.08x when you stay and 1.36x when you switch, for a 102.0000% return on both choices, exact over all 48 cases
// (tools/simulate-fourdoors.mjs).
import { mountFour } from './fourdoors.js';
import { BOOST_PAYS } from './fourdoors-math.js';

export function mount(root, ctx) {
  return mountFour(root, ctx, { pays: BOOST_PAYS, title: 'Four Doors Boost', pct: 102 });
}
