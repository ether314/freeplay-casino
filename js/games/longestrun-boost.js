// Longest Run Boost: the Longest Run rule with player-favoured pays: two in a row 1.3×, three 3.2×, four 3.42× the stake,
// for a 102.00% return, exact (tools/simulate-longestrun.mjs).
import { mountLongestRun } from './longestrun.js';
import { BOOST_RETURN } from './longestrun-math.js';

export function mount(root, ctx) {
  return mountLongestRun(root, ctx, {
    table: BOOST_RETURN,
    title: 'Longest Run Boost',
    subtitle: 'Four coins · 102% return',
    note: 'Four fair coins are flipped. The longest run of heads pays: two in a row 1.3 times the stake, three 3.2 times, four 3.42 times. No run of two, or a single head, loses. The return is 102.00% on average. Play money.',
  });
}
