// Low Dice Boost: the Low Dice rule with a player-favoured pay: 5.12:1 profit (6.12× back), for a 102.00% return, exact
// (tools/simulate-lowdice.mjs).
import { mountLowDice } from './lowdice.js';
import { BOOST_PAY } from './lowdice-math.js';

export function mount(root, ctx) {
  return mountLowDice(root, ctx, {
    pay: BOOST_PAY,
    title: 'Low Dice Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. A total of 4 or less (6 of the 36 rolls) pays 5.12 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
