// Just One Big Boost: the Just One Big rule with a player-favoured pay: 1.3:1 profit, for a 102.00% return, exact (tools/simulate-justonebig.mjs).
import { mountJustOneBig } from './justonebig.js';
import { BOOST_PAY } from './justonebig-math.js';

export function mount(root, ctx) {
  return mountJustOneBig(root, ctx, {
    pay: BOOST_PAY,
    title: 'Just One Big Boost',
    subtitle: 'Two dice · 102.22% return',
    note: 'Two dice. Exactly one showing a 5 or 6 (16 of 36 rolls) pays 1.3 to 1 on your stake, with the stake back. Neither or both loses. The return is 102.22% on average. Play money.',
  });
}
