// Frog Pond Boost: the Frog Pond rule with pays of 16.32 / w: 2.04x for pad 1, 1.36x for pad 2, 2.04x for pad 6, 4.08x for pad 7 and 16.32x for pad 8, a 102.0000% return for every pad, exact over the 16 sequences (tools/simulate-frogpond.mjs).
import { mountPond } from './frogpond.js';
import { BOOST_PAYS } from './frogpond-math.js';

export function mount(root, ctx) {
  return mountPond(root, ctx, { pays: BOOST_PAYS, title: 'Frog Pond Boost', pct: 102 });
}
