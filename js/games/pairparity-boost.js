// Pair Parity Boost: the Pair Parity rule with the winning pay 1.07 to 1. The closest two-decimal pay to 102%: 1308/2652 × 2.07 = 102.0950%.
// (tools/simulate-pairparity.mjs).
import { mountPairParity } from './pairparity.js';
import { BOOST_PAY } from './pairparity-math.js';

export function mount(root, ctx) {
  return mountPairParity(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pair Parity Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. Both values odd, or both even (1,308 of 2,652 ordered pairs), pays 1.07 to 1 on your stake, with the stake back. Mixed loses. The return is 102.10% on average.',
  });
}
