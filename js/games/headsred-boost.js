// Heads and Red Boost: the Heads and Red rule with a player-favoured pay: 3.08:1 profit, for a 102.00% return, exact (tools/simulate-headsred.mjs).
import { mountHeadsandRed } from './headsred.js';
import { BOOST_PAY } from './headsred-math.js';

export function mount(root, ctx) {
  return mountHeadsandRed(root, ctx, {
    pay: BOOST_PAY,
    title: 'Heads and Red Boost',
    subtitle: 'Coin and card · 102% return',
    note: 'One coin and one card. Heads with a red card (hearts or diamonds, one in four combinations) pays 3.08 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
