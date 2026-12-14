// Plinko Boost: the same board with the player-favored tables, a 102% return at every setting (tools/simulate-plinko.mjs prints each table's).
import { mountPlinko } from './plinko.js';

export function mount(root, ctx) {
  return mountPlinko(root, ctx, {
    variant: 'boost',
    title: 'Plinko Boost',
    subtitle: '8 to 16 rows · 102% return',
    note: 'Each peg sends the ball left or right at random, so the middle buckets are the most likely. More rows and a higher risk put bigger multipliers at the edges and smaller ones in the middle. The return is 102% on average at every setting.',
  });
}
