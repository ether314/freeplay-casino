// Respin Wheel Boost: the Respin Wheel rule with Calm's 4.2x prize raised to 4.8x and Wild's 6.0x prize raised to 6.6x, a 102.0000% return in both tables, exact (tools/simulate-respinwheel.mjs).
import { mountWheel } from './respinwheel.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './respinwheel-math.js';

export function mount(root, ctx) {
  return mountWheel(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Respin Wheel Boost', pct: 102 });
}
