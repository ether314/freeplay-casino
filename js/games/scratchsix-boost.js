// Scratch Six Boost: the Scratch Six rule with Calm pays of 0, 2.70x, 5.00x and 25.86x and Wild pays of 0, 0, 15x and 67.86x, a 102.0000% return in both, exact over all 729 cards (tools/simulate-scratchsix.mjs).
import { mountCard } from './scratchsix.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './scratchsix-math.js';

export function mount(root, ctx) {
  return mountCard(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Scratch Six Boost', pct: 102 });
}
