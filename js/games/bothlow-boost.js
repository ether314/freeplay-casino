// Both Low Boost: the Both Low rule with a player-favoured pay: 6.12:1 profit, for a 102.00% return, exact (tools/simulate-bothlow.mjs).
import { mountBothLow } from './bothlow.js';
import { BOOST_PAY } from './bothlow-math.js';

export function mount(root, ctx) {
  return mountBothLow(root, ctx, {
    pay: BOOST_PAY,
    title: 'Both Low Boost',
    subtitle: 'Two cards · 102.02% return',
    note: 'Two cards. Ace is 1, two to five are face value. Both at 5 or lower (380 of 2,652 ordered pairs) pays 6.12 to 1 on your stake, with the stake back. Otherwise it loses. The return is 102.02% on average. Play money.',
  });
}
