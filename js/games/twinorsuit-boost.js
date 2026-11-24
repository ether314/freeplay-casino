// Twin or Suit Boost: the Twin or Suit rule with the winning pay 2.47 to 1. The closest two-decimal pay to 102%: 780/2652 × 3.47 = 102.0588%.
// (tools/simulate-twinorsuit.mjs).
import { mountTwinOrSuit } from './twinorsuit.js';
import { BOOST_PAY } from './twinorsuit-math.js';

export function mount(root, ctx) {
  return mountTwinOrSuit(root, ctx, {
    pay: BOOST_PAY,
    title: 'Twin or Suit Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. A matching rank or a matching suit (780 of 2,652 ordered pairs) pays 2.47 to 1 on your stake, with the stake back. Neither loses. The return is 102.06% on average.',
  });
}
