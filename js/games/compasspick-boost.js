// Compass Pick Boost: the Compass Pick rule with an exact hit paying 4.48x instead of 4x, for a 102.0000% return, exact
// (tools/simulate-compasspick.mjs).
import { mountCompass } from './compasspick.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './compasspick-math.js';

export function mount(root, ctx) {
  return mountCompass(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Compass Pick Boost', pct: 102 });
}
