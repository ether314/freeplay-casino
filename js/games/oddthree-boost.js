// Odd Three Boost: the Odd Three rule with the winning pay 1.05 to 1. The closest two-decimal pay to 102%: 66024/132600 × 2.05 = 102.0733%.
// (tools/simulate-oddthree.mjs).
import { mountOddThree } from './oddthree.js';
import { BOOST_PAY } from './oddthree-math.js';

export function mount(root, ctx) {
  return mountOddThree(root, ctx, {
    pay: BOOST_PAY,
    title: 'Odd Three Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. An odd total (49.79% of hands) pays 1.05 to 1 on your stake, with the stake back. An even total loses. The return is 102.07% on average.',
  });
}
