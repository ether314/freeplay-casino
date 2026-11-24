// Roll and Flip Boost: the same die and coins, with each pick paying the closest two-decimal multiple to 102% (tools/simulate-rollflip.mjs).
import { mountRollFlip } from './rollflip.js';
import { BOOST_MULTIPLES } from './rollflip-math.js';

export function mount(root, ctx) {
  return mountRollFlip(root, ctx, {
    multiples: BOOST_MULTIPLES,
    title: 'Roll and Flip Boost',
    subtitle: 'Roll a die, flip that many coins · 102% return',
    note: 'The same die and coins, with each pick paying the closest two-decimal multiple to a 102% return. All heads returns 102.05%, and at least one tail returns 101.98%.',
  });
}
