// Both Big Boost: the Both Big rule with a player-favoured pay: 8.18:1 profit, for a 102.00% return, exact (tools/simulate-bothbig.mjs).
import { mountBothBig } from './bothbig.js';
import { BOOST_PAY } from './bothbig-math.js';

export function mount(root, ctx) {
  return mountBothBig(root, ctx, {
    pay: BOOST_PAY,
    title: 'Both Big Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. Both showing a 5 or 6 (4 of 36 rolls) pays 8.18 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
