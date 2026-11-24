// Rising Three Boost: the Rising Three rule with the winning pay 6.39 to 1. The closest two-decimal pay to 102%: 18304/132600 × 7.39 = 102.0110%.
// (tools/simulate-rising.mjs).
import { mountRising } from './rising.js';
import { BOOST_PAY } from './rising-math.js';

export function mount(root, ctx) {
  return mountRising(root, ctx, {
    pay: BOOST_PAY,
    title: 'Rising Three Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three cards, dealt one at a time. Each must rank higher than the one before (2 low, ace high). A rising run (13.80% of draws) pays 6.39 to 1 on your stake, with the stake back. The return is 102.01% on average.',
  });
}
