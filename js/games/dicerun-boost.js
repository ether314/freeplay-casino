// Dice Run Boost: the Dice Run rule with a player-favoured payout: a run pays 8.18:1, for a 102.00% return
// (tools/simulate-dicerun.mjs).
import { mountDiceRun } from './dicerun.js';
import { BOOST_PAY } from './dicerun-math.js';

export function mount(root, ctx) {
  return mountDiceRun(root, ctx, {
    pay: BOOST_PAY,
    title: 'Dice Run Boost',
    subtitle: 'Three dice · 102% return',
    note: 'Three dice. Three consecutive values in any order (24 of 216 rolls) pays 8.18 to 1 on your stake, with the stake back. Anything else loses. The return is 102.00% on average. Play money.',
  });
}
