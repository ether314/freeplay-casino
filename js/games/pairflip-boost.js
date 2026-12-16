// Pair Flip Boost: the Pair Flip rule with the three modes paying 1.02 x the odds against: Flip 2 11.22x, Flip 3 3.74x and Flip 4 33.66x, a 102.0000% return in every mode, exact whichever tiles are flipped
// (tools/simulate-pairflip.mjs).
import { mountPairs } from './pairflip.js';
import { BOOST_PAYS } from './pairflip-math.js';

export function mount(root, ctx) {
  return mountPairs(root, ctx, { pays: BOOST_PAYS, title: 'Pair Flip Boost', pct: 102 });
}
