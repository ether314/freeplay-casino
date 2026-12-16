// Combo Lock Boost: the Combo Lock rule with Calm pays of 0, 1.25x, 2.00x and 43.50x and Wild pays of 0, 0, 5x and 67.50x, a 102.0000% return in both, exact over all 125 codes (tools/simulate-combolock.mjs).
import { mountLock } from './combolock.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './combolock-math.js';

export function mount(root, ctx) {
  return mountLock(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Combo Lock Boost', pct: 102 });
}
