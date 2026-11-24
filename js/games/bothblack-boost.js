// Both Black Boost: the Both Black rule with the winning pay 3.16 to 1. The closest two-decimal pay to 102%: 650/2652 × 4.16 = 101.9608%.
// (tools/simulate-bothblack.mjs).
import { mountBothBlack } from './bothblack.js';
import { BOOST_PAY } from './bothblack-math.js';

export function mount(root, ctx) {
  return mountBothBlack(root, ctx, {
    pay: BOOST_PAY,
    title: 'Both Black Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Both black (spades or clubs; 650 of 2,652 ordered pairs) pays 3.16 to 1 on your stake, with the stake back. Any red card loses. The return is 101.96% on average.',
  });
}
