// Flush Three Boost: the Flush Three rule with the winning pay 18.7 to 1. The closest two-decimal pay to 102%: 1144/22100 × 19.70 = 101.9765%.
// (tools/simulate-flushthree.mjs).
import { mountFlushThree } from './flushthree.js';
import { BOOST_PAY } from './flushthree-math.js';

export function mount(root, ctx) {
  return mountFlushThree(root, ctx, {
    pay: BOOST_PAY,
    title: 'Flush Three Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three cards. All one suit (1,144 of 22,100 hands) pays 18.70 to 1 on your stake, with the stake back. Mixed suits lose. The return is 101.98% on average.',
  });
}
