// Thirteen Boost: the Thirteen rule with the winning pay 13.09 to 1. The closest two-decimal pay to 102%: 192/2652 × 14.09 = 102.0090%.
// (tools/simulate-thirteen.mjs).
import { mountThirteen } from './thirteen.js';
import { BOOST_PAY } from './thirteen-math.js';

export function mount(root, ctx) {
  return mountThirteen(root, ctx, {
    pay: BOOST_PAY,
    title: 'Thirteen Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. If the two add up to 13 the bet pays 13.09 to 1 on your stake, with the stake back. Otherwise it loses. The return is 102.01% on average.',
  });
}
