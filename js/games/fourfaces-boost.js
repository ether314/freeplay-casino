// Four Faces Boost: the Four Faces rule with a player-favoured pay: 0.53:1 profit, for a 102.00% return, exact (tools/simulate-fourfaces.mjs).
import { mountFourFaces } from './fourfaces.js';
import { BOOST_PAY } from './fourfaces-math.js';

export function mount(root, ctx) {
  return mountFourFaces(root, ctx, {
    pay: BOOST_PAY,
    title: 'Four Faces Boost',
    subtitle: 'One die · 102% return',
    note: 'Choose four faces of one die, then roll. If one of your four comes up (4 in 6) it pays 0.53 to 1 on your stake, with the stake back. The other two faces lose. The return is 102% on average. Play money.',
  });
}
