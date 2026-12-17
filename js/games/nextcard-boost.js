// Next Card Boost: the Next Card rule with pays of 4.08 / c: 4.08x, 2.04x and 1.36x for a call that wins on 1, 2 or 3 of the 4 next ranks, a 102.0000% return for every call at every first card, exact (tools/simulate-nextcard.mjs).
import { mountNext } from './nextcard.js';
import { BOOST_BY_WINS } from './nextcard-math.js';

export function mount(root, ctx) {
  return mountNext(root, ctx, { table: BOOST_BY_WINS, title: 'Next Card Boost', pct: 102 });
}
