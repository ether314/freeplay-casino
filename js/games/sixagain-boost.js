// Six Again Boost: the same dice and rule, with each pick paying the closest two-decimal multiple to 102% (tools/simulate-sixagain.mjs).
import { mountSixAgain } from './sixagain.js';
import { BOOST_MULTIPLES } from './sixagain-math.js';

export function mount(root, ctx) {
  return mountSixAgain(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Six Again Boost',
    subtitle: 'A six rolls again · reach 10 · 102% return',
    note: 'The same dice and rule, with each pick paying the closest two-decimal multiple to a 102% return. Reaching 10 returns 102% exactly; staying under 10 returns 101.75%.',
  });
}
