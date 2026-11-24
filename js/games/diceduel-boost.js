// Dice Duel Boost: the Dice Duel rule with the winning pay 1.05 to 1. The closest two-decimal pay to 102%: (575 × 2.05 + 146) / 1296 = 102.2184%.
// (tools/simulate-diceduel.mjs).
import { mountDiceDuel } from './diceduel.js';
import { BOOST_PAY } from './diceduel-math.js';

export function mount(root, ctx) {
  return mountDiceDuel(root, ctx, {
    pay: BOOST_PAY,
    title: 'Dice Duel Boost',
    subtitle: 'You vs the house · 102% return',
    note: 'You and the house each roll two dice. A higher total wins 1.05 to 1 on your stake, with the stake back; a lower total loses; equal totals push and your stake comes back. The return is 102.22% on average.',
  });
}
