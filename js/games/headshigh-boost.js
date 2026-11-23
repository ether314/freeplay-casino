// Heads and High Boost: the Heads and High rule with a player-favoured pay: 3.08:1 profit, for a 102.00% return, exact (tools/simulate-headshigh.mjs).
import { mountHeadsandHigh } from './headshigh.js';
import { BOOST_PAY } from './headshigh-math.js';

export function mount(root, ctx) {
  return mountHeadsandHigh(root, ctx, {
    pay: BOOST_PAY,
    title: 'Heads and High Boost',
    subtitle: 'Coin and die · 102% return',
    note: 'One coin and one die. Heads with a 4, 5 or 6 (3 of 12 combinations) pays 3.08 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
