// Lucky Seven Cards Boost: the Lucky Seven Cards rule with the winning pay 27.18 to 1. The closest two-decimal pay to 102%: 96/2652 × 28.18 = 102.0090%.
// (tools/simulate-luckyseven.mjs).
import { mountLuckySeven } from './luckyseven.js';
import { BOOST_PAY } from './luckyseven-math.js';

export function mount(root, ctx) {
  return mountLuckySeven(root, ctx, {
    pay: BOOST_PAY,
    title: 'Lucky Seven Cards Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. Values that total exactly 7 (96 of 2,652 ordered pairs) pay 27.18 to 1 on your stake, with the stake back. Anything else loses. The return is 102.01% on average.',
  });
}
