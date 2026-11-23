// Odd Die Boost: the Odd Die rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-odddie.mjs).
import { mountOddDie } from './odddie.js';
import { BOOST_PAY } from './odddie-math.js';

export function mount(root, ctx) {
  return mountOddDie(root, ctx, {
    pay: BOOST_PAY,
    title: 'Odd Die Boost',
    subtitle: 'One die · 102% return',
    note: 'One die. An odd face (1, 3 or 5) pays 1.04 to 1 on your stake, with the stake back. An even face loses. The return is 102% on average. Play money.',
  });
}
