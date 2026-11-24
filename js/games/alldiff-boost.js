// All Different Boost: the All Different rule with the winning pay 0.84 to 1. The closest two-decimal pay to 102%: 120/216 × 1.84 = 102.2222%.
// (tools/simulate-alldiff.mjs).
import { mountAllDifferent } from './alldiff.js';
import { BOOST_PAY } from './alldiff-math.js';

export function mount(root, ctx) {
  return mountAllDifferent(root, ctx, {
    pay: BOOST_PAY,
    title: 'All Different Boost',
    subtitle: 'Three dice · 102% return',
    note: 'Three dice. If all three faces are different (120 of the 216 rolls), the bet pays 0.84 to 1 on your stake, with the stake back. Any match loses. The return is 102.22% on average.',
  });
}
