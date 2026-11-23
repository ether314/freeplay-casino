// Tails and Even Boost: the Tails and Even rule with a player-favoured pay: 3.08:1 profit, for a 102.00% return, exact (tools/simulate-tailseven.mjs).
import { mountTailsandEven } from './tailseven.js';
import { BOOST_PAY } from './tailseven-math.js';

export function mount(root, ctx) {
  return mountTailsandEven(root, ctx, {
    pay: BOOST_PAY,
    title: 'Tails and Even Boost',
    subtitle: 'Coin and die · 102% return',
    note: 'One coin and one die. Tails with a 2, 4 or 6 (3 of 12 combinations) pays 3.08 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
