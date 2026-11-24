// Same Colour Pair Boost: the Same Colour Pair rule with the winning pay 1.08 to 1. The closest two-decimal pay to 102%: 1300/2652 × 2.08 = 101.9608%.
// (tools/simulate-samecolor.mjs).
import { mountSameColour } from './samecolor.js';
import { BOOST_PAY } from './samecolor-math.js';

export function mount(root, ctx) {
  return mountSameColour(root, ctx, {
    pay: BOOST_PAY,
    title: 'Same Colour Pair Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Win if both are red or both are black (1,300 of 2,652 ordered pairs), paying 1.08 to 1 on your stake, with the stake back. A mixed pair loses. The return is 101.96% on average.',
  });
}
