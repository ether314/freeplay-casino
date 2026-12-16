// Hint Shop Boost: the Hint Shop rule with pays of 1.02 x s: 6.12x with no hint, 3.06x for odd or even and 2.04x for a pair of faces, a 102.0000% return for every strategy, exact over the 6 faces (tools/simulate-hintshop.mjs).
import { mountHint } from './hintshop.js';
import { BOOST_PAYS } from './hintshop-math.js';

export function mount(root, ctx) {
  return mountHint(root, ctx, { pays: BOOST_PAYS, title: 'Hint Shop Boost', pct: 102 });
}
