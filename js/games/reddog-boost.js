// Red Dog Boost: the Red Dog table on a player-favoured spread (same rank 5.7:1, gap payouts raised).
// Return 102.0748% on average, so the house pays back more than it takes. Checked in tools/simulate-reddog.mjs.
import { mountRedDog } from './reddog.js';
import { BOOST_SPREAD, BOOST_SAME_RANK } from './reddog-math.js';

export function mount(root, ctx) {
  return mountRedDog(root, ctx, {
    spread: BOOST_SPREAD,
    same: BOOST_SAME_RANK,
    title: 'Red Dog Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same two-card spread as Red Dog, with richer payouts. Return is 102.07% on average, so over time the house pays back more than it takes. Play money.',
  });
}
