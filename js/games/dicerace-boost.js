// Dice Race Boost: the same race with each pick paying the closest two-decimal multiple to 102% (tools/simulate-dicerace.mjs).
import { mountDiceRace } from './dicerace.js';
import { BOOST_MULTIPLES } from './dicerace-math.js';

export function mount(root, ctx) {
  return mountDiceRace(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Dice Race Boost',
    subtitle: 'You vs the house · first to 10 · 102% return',
    note: 'The same race, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.78% and 102.07%.',
  });
}
