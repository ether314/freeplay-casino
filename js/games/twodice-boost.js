// Two Dice Total Boost: the Two Dice Total table on a player-favoured numerator. Each total returns 101.94% to 102.00%
// (cents rounded down), so the house pays back more than it takes. Checked in tools/simulate-twodice.mjs.
import { mountTwoDice } from './twodice.js';
import { BOOST_NUM } from './twodice-math.js';

export function mount(root, ctx) {
  return mountTwoDice(root, ctx, {
    num: BOOST_NUM,
    title: 'Two Dice Total Boost',
    subtitle: 'Player-favoured · about 102% return',
    note: 'Player-favoured: the same two dice and totals, with each payout 2% richer. The return is about 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
