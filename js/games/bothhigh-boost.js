// Both High Boost: the Both High rule with a player-favoured pay: 10.27:1 profit, for a 102.00% return, exact (tools/simulate-bothhigh.mjs).
import { mountBothHigh } from './bothhigh.js';
import { BOOST_PAY } from './bothhigh-math.js';

export function mount(root, ctx) {
  return mountBothHigh(root, ctx, {
    pay: BOOST_PAY,
    title: 'Both High Boost',
    subtitle: 'Two cards · 101.99% return',
    note: 'Two cards. Ten, jack, queen and king are 10 or higher (16 of 52 cards). Both at 10 or higher (240 of 2,652 ordered pairs) pays 10.27 to 1 on your stake, with the stake back. Otherwise it loses. The return is 101.99% on average. Play money.',
  });
}
