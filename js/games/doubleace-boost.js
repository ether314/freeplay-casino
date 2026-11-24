// Double Ace Boost: the Double Ace rule with the winning pay 224.42 to 1, for a 102.0000% return, exact
// (tools/simulate-doubleace.mjs).
import { mountDoubleAce } from './doubleace.js';
import { BOOST_PAY } from './doubleace-math.js';

export function mount(root, ctx) {
  return mountDoubleAce(root, ctx, {
    pay: BOOST_PAY,
    title: 'Double Ace Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. Both aces (12 of 2,652 ordered pairs) pay 224.42 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
