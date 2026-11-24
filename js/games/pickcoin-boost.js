// Pick a Coin Boost: the Pick a Coin rule with the winning coin paying 2.06 to 1, for a 102% return, exact over all
// 3 choices (tools/simulate-pickcoin.mjs).
import { mountPickCoin } from './pickcoin.js';
import { BOOST_PAY } from './pickcoin-math.js';

export function mount(root, ctx) {
  return mountPickCoin(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick a Coin Boost',
    subtitle: 'One in three · 102% return',
    note: 'Three coins. One hides the win, placed at random when you play. Picking it pays 2.06 to 1 on your stake, with the stake back. One in 3 wins, so the return is 102% on average. Play money.',
  });
}
