// Small Doubles Boost: the Small Doubles rule with a player-favoured pay: 11.24:1 profit, for a 102.00% return, exact (tools/simulate-smalldoubles.mjs).
import { mountSmallDoubles } from './smalldoubles.js';
import { BOOST_PAY } from './smalldoubles-math.js';

export function mount(root, ctx) {
  return mountSmallDoubles(root, ctx, {
    pay: BOOST_PAY,
    title: 'Small Doubles Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. A double of 1, 2 or 3 (3 of 36 rolls) pays 11.24 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
