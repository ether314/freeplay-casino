// Twin Reels Boost: the Twin Reels reels on a boosted paytable (sevens 38:1, bars 18:1, bells 5.5:1, cherries 1:1). The return
// is 102% on average. Player-favoured. Checked in tools/simulate-tworeel.mjs.
import { mountTwoReel } from './tworeel.js';
import { BOOST_PAY } from './tworeel-math.js';

export function mount(root, ctx) {
  return mountTwoReel(root, ctx, {
    pay: BOOST_PAY,
    title: 'Twin Reels Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same two reels, with richer pairs (sevens 38 to 1, bars 18 to 1, bells 5.5 to 1, cherries 1 to 1). The return is 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
