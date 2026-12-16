// Twin Wheels Boost: the Twin Wheels rule with pays of 12.24 / w: 12.24x, 4.08x, 4.08x, 3.06x, 2.04x and 2.04x, a 102.0000% return for every bet, exact over the 12 outcomes (tools/simulate-twinwheels.mjs).
import { mountTwin } from './twinwheels.js';
import { BOOST_PAYS } from './twinwheels-math.js';

export function mount(root, ctx) {
  return mountTwin(root, ctx, { pays: BOOST_PAYS, title: 'Twin Wheels Boost', pct: 102 });
}
