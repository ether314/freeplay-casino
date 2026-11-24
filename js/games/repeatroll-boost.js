// Repeat Roll Boost: the same dice and rule, with each count paying the closest two-decimal multiple to a 102% return
// (tools/simulate-repeatroll.mjs). Every pick returns between 101.94% and 102.04%.
import { mountRepeatRoll } from './repeatroll.js';
import { BOOST_MULTIPLES } from './repeatroll-math.js';

export function mount(root, ctx) {
  return mountRepeatRoll(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Repeat Roll Boost',
    subtitle: 'Roll until a face repeats · 102% return',
    note: 'The same rule, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.94% and 102.04%.',
  });
}
