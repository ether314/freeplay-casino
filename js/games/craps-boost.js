// Craps Boost: the same pass line with a win paying 1.07 to 1, so the return is 102.0364% (tools/simulate-craps.mjs).
import { mountCraps } from './craps.js';
import { BOOST_PASS_LINE_RETURN } from './craps-rules.js';

export function mount(root, ctx) {
  return mountCraps(root, ctx, {
    payout: BOOST_PASS_LINE_RETURN,
    title: 'Craps Boost',
    subtitle: 'Pass line · 102% return',
    note: 'A 7 or 11 on the come-out wins; 2, 3 or 12 loses. Any other total becomes the point: roll it again before a 7 to win. Pass line pays 1.07 to 1, a return of 102.04% on average.',
  });
}
