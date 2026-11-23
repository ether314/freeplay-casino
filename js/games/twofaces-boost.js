// Two Faces Boost: the Two Faces rule with a player-favoured pay: 2.06:1 profit, for a 102.00% return, exact (tools/simulate-twofaces.mjs).
import { mountTwoFaces } from './twofaces.js';
import { BOOST_PAY } from './twofaces-math.js';

export function mount(root, ctx) {
  return mountTwoFaces(root, ctx, {
    pay: BOOST_PAY,
    title: 'Two Faces Boost',
    subtitle: 'One die · 102% return',
    note: 'Choose two faces of one die, then roll. If either of your faces comes up (2 in 6) it pays 2.06 to 1 on your stake, with the stake back. Any other face loses. The return is 102% on average. Play money.',
  });
}
