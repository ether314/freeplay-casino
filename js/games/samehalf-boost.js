// Same Half Boost: the Same Half rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-samehalf.mjs).
import { mountSameHalf } from './samehalf.js';
import { BOOST_PAY } from './samehalf-math.js';

export function mount(root, ctx) {
  return mountSameHalf(root, ctx, {
    pay: BOOST_PAY,
    title: 'Same Half Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. Both showing 1 to 3, or both showing 4 to 6 (18 of 36 rolls), pays 1.04 to 1 on your stake, with the stake back. A split roll loses. The return is 102% on average. Play money.',
  });
}
