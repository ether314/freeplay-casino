// Odd Total Boost: the Odd Total rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-oddtotal.mjs).
import { mountOddTotal } from './oddtotal.js';
import { BOOST_PAY } from './oddtotal-math.js';

export function mount(root, ctx) {
  return mountOddTotal(root, ctx, {
    pay: BOOST_PAY,
    title: 'Odd Total Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. An odd total (18 of 36 rolls) pays 1.04 to 1 on your stake, with the stake back. An even total loses. The return is 102% on average. Play money.',
  });
}
