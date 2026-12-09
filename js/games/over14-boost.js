// Over Fourteen Boost: the Over Fourteen rule with the winning pay 1.21\u00a0to\u00a01. Exact: 1224/2652 × 2.21 = 102.0000%.
// (tools/simulate-over14.mjs).
import { mountOver14 } from './over14.js';
import { BOOST_PAY } from './over14-math.js';

export function mount(root, ctx) {
  return mountOver14(root, ctx, {
    pay: BOOST_PAY,
    hitLabel: `Total 15 or more · ${BOOST_PAY}:1`,
    missLabel: 'Under 15 · lose',
    title: 'Over Fourteen Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. A total of 15 or more pays 1.21\u00a0to\u00a01 on your stake, with the stake back. Under 15 loses. The return is 102% on average.',
  });
}
