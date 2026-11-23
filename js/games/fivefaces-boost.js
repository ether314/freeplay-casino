// Five Faces Boost: the Five Faces rule with a player-favoured pay: 0.22:1 profit, for a 102.00% return, exact (tools/simulate-fivefaces.mjs).
import { mountFiveFaces } from './fivefaces.js';
import { BOOST_PAY } from './fivefaces-math.js';

export function mount(root, ctx) {
  return mountFiveFaces(root, ctx, {
    pay: BOOST_PAY,
    title: 'Five Faces Boost',
    subtitle: 'One die · 101.67% return',
    note: 'Choose five faces of one die, then roll. If one of your five comes up (5 in 6) it pays 0.22 to 1 on your stake, with the stake back. The face you left out loses. The return is 101.67% on average. Play money.',
  });
}
