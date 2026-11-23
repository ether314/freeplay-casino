// Three Faces Boost: the Three Faces rule with a player-favoured pay: 1.04:1 profit, for a 102.00% return, exact (tools/simulate-threefaces.mjs).
import { mountThreeFaces } from './threefaces.js';
import { BOOST_PAY } from './threefaces-math.js';

export function mount(root, ctx) {
  return mountThreeFaces(root, ctx, {
    pay: BOOST_PAY,
    title: 'Three Faces Boost',
    subtitle: 'One die · 102% return',
    note: 'Choose three faces of one die, then roll. If one of your three comes up (3 in 6) it pays 1.04 to 1 on your stake, with the stake back. The other three faces lose. The return is 102% on average. Play money.',
  });
}
