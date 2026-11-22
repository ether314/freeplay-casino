// Star Pair Boost: the Star Pair rule with a player-favoured return: both stars return 6.9× the stake, one star 1.2×, for a
// 102.00% return, exact (tools/simulate-starpair.mjs).
import { mountStarPair } from './starpair.js';
import { BOOST_RETURN } from './starpair-math.js';

export function mount(root, ctx) {
  return mountStarPair(root, ctx, {
    table: BOOST_RETURN,
    title: 'Star Pair Boost',
    subtitle: 'Two picks · 102% return',
    note: 'Ten tiles hide three stars. Pick two. Two stars return 6.9 times the stake, one star returns 1.2 times, and none loses. The return is 102.00% on average. Play money.',
  });
}
