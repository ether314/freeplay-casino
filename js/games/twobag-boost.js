// Two From the Bag Boost: the same bag and draw, with each pick paying the closest two-decimal multiple to 102% (tools/simulate-twobag.mjs).
import { mountTwoBag } from './twobag.js';
import { BOOST_MULTIPLES } from './twobag-math.js';

export function mount(root, ctx) {
  return mountTwoBag(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Two From the Bag Boost',
    subtitle: 'Six balls, two red · 102% return',
    note: 'The same bag and draw, with each pick paying the closest two-decimal multiple to a 102% return. No red and both red return 102% exactly; one red returns 101.87%.',
  });
}
