// Treasure Dig Boost: the Treasure Dig rule with a hit paying 0.54x more on every square (corner 5.18x, edge 3.98x, center 2.78x), for a 102.0000% return on every square, exact over all nine places
// (tools/simulate-treasuredig.mjs).
import { mountDig } from './treasuredig.js';
import { BOOST_PAYS } from './treasuredig-math.js';

export function mount(root, ctx) {
  return mountDig(root, ctx, { pays: BOOST_PAYS, title: 'Treasure Dig Boost', pct: 102 });
}
