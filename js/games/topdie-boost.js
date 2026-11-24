// Top Die Boost: the same three dice with each pick paying the closest two-decimal multiple to a 102% return
// (tools/simulate-topdie.mjs). Every pick returns between 101.92% and 102.04%.
import { mountTopDie } from './topdie.js';
import { BOOST_MULTIPLES } from './topdie-math.js';

export function mount(root, ctx) {
  return mountTopDie(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Top Die Boost',
    subtitle: 'Three dice · predict the highest · 102% return',
    note: 'The same rule, with each pick paying the closest two-decimal multiple to a 102% return. Every pick returns between 101.92% and 102.04%.',
  });
}
