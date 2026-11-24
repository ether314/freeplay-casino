// Dice Climb Boost: the same climb with each pick paying the closest two-decimal multiple to 102% (tools/simulate-diceclimb.mjs).
import { mountDiceClimb } from './diceclimb.js';
import { BOOST_MULTIPLES } from './diceclimb-math.js';

export function mount(root, ctx) {
  return mountDiceClimb(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Dice Climb Boost',
    subtitle: 'Safe rolls · a 1 or 2 busts · 102% return',
    note: 'The same climb, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.93% and 102.22%.',
  });
}
