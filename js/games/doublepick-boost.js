// Double Pick Boost: the Double Pick rule with a player-favoured pay: 35.72:1, for a 102.00% return, exact
// (tools/simulate-doublepick.mjs).
import { mountDoublePick } from './doublepick.js';
import { BOOST_PAY } from './doublepick-math.js';

export function mount(root, ctx) {
  return mountDoublePick(root, ctx, {
    pay: BOOST_PAY,
    title: 'Double Pick Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Choose one face. Roll two dice: if both show your face (1 roll in 36) it pays 35.72 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
