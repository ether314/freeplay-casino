// Sum to Ten Boost: the same rule with each pick paying the closest two-decimal multiple to 102% (tools/simulate-sumtoten.mjs).
import { mountSumToTen } from './sumtoten.js';
import { BOOST_MULTIPLES } from './sumtoten-math.js';

export function mount(root, ctx) {
  return mountSumToTen(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Sum to Ten Boost',
    subtitle: 'Roll until 10 · predict the rolls · 102% return',
    note: 'The same rule, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.94% and 102.21%.',
  });
}
