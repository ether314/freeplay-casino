// All Same Boost: the All Same rule with a player-favoured pay: 35.72:1 profit, for a 102.00% return, exact (tools/simulate-allsame.mjs).
import { mountAllSame } from './allsame.js';
import { BOOST_PAY } from './allsame-math.js';

export function mount(root, ctx) {
  return mountAllSame(root, ctx, {
    pay: BOOST_PAY,
    title: 'All Same Boost',
    subtitle: 'Three dice · 102% return',
    note: 'Three dice. Three matching faces (6 of 216 rolls) pay 35.72 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
