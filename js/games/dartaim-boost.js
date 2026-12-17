// Dart Aim Boost: the Dart Aim rule with each ring worth 0.34 of the stake: Center 0.68x, 1.02x, 2.04x; Middle 2.04x, 0.68x, 1.02x; Edge 4.08x, 1.36x, 0.51x, a 102.0000% return for every aim, exact over the 12 wedges (tools/simulate-dartaim.mjs).
import { mountDarts } from './dartaim.js';
import { BOOST_PAYS } from './dartaim-math.js';

export function mount(root, ctx) {
  return mountDarts(root, ctx, { pays: BOOST_PAYS, title: 'Dart Aim Boost', pct: 102 });
}
