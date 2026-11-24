// New High Boost: the same dice with each pick paying the closest two-decimal multiple to 102% (tools/simulate-newhigh.mjs).
import { mountNewHigh } from './newhigh.js';
import { BOOST_MULTIPLES } from './newhigh-math.js';

export function mount(root, ctx) {
  return mountNewHigh(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'New High Boost',
    subtitle: 'Three dice, then a fourth · 102% return',
    note: 'The same dice and rule, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.65% and 102.08%.',
  });
}
