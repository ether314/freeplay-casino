// Lucky Doubles Boost: the Lucky Doubles rule with a player-favoured pay: 5.12:1 profit, for a 102.00% return, exact (tools/simulate-doubles.mjs).
import { mountLuckyDoubles } from './doubles.js';
import { BOOST_PAY } from './doubles-math.js';

export function mount(root, ctx) {
  return mountLuckyDoubles(root, ctx, {
    pay: BOOST_PAY,
    title: 'Lucky Doubles Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. Matching faces (a double) win 5.12 to 1 on your stake, and the stake comes back. The return is 102% on average. Play money.',
  });
}
