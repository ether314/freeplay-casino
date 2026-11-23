// Dice Thirteen Boost: the Dice Thirteen rule with a player-favoured pay: 9.49:1 profit, for a 101.99% return
// (tools/simulate-dicethirteen.mjs).
import { mountDiceThirteen } from './dicethirteen.js';
import { BOOST_PAY } from './dicethirteen-math.js';

export function mount(root, ctx) {
  return mountDiceThirteen(root, ctx, {
    pay: BOOST_PAY,
    title: 'Dice Thirteen Boost',
    subtitle: 'Three dice · 101.99% return',
    note: 'Three dice. A total of exactly 13 (21 of 216 rolls) pays 9.49 to 1 on your stake, with the stake back. Any other total loses. The return is 101.99% on average. Play money.',
  });
}
