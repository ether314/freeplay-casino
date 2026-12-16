// Balloon Pump Boost: the Balloon Pump rule with each target paying 24.48 / (24 - k): 1.36x, 2.04x, 3.06x, 4.08x, 6.12x and 12.24x, a 102.0000% return on every target, exact over the 24 cases
// (tools/simulate-balloonpump.mjs).
import { mountPump } from './balloonpump.js';
import { BOOST_PAYS } from './balloonpump-math.js';

export function mount(root, ctx) {
  return mountPump(root, ctx, { pays: BOOST_PAYS, title: 'Balloon Pump Boost', pct: 102 });
}
