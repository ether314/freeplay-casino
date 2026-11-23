// High Total Boost: the High Total rule with a player-favoured pay: 10.02:1 profit, for a 102.00% return, exact (tools/simulate-hightotal.mjs).
import { mountHighTotal } from './hightotal.js';
import { BOOST_PAY } from './hightotal-math.js';

export function mount(root, ctx) {
  return mountHighTotal(root, ctx, {
    pay: BOOST_PAY,
    title: 'High Total Boost',
    subtitle: 'Three dice · 102.04% return',
    note: 'Three dice. A total of 15 or more pays 10.02 to 1 on your stake, with the stake back. Under 15 loses. 20 of the 216 rolls win. The return is 102.04% on average. Play money.',
  });
}
