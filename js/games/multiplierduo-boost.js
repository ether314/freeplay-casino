// Multiplier Duo Boost: the Multiplier Duo rule with the top prize card 2.7x instead of 2.4x, for a 102.0000% return, exact
// (tools/simulate-multiplierduo.mjs, all 100 pairs).
import { mountDuo } from './multiplierduo.js';
import { BOOST_PRIZES, BOOST_WILD } from './multiplierduo-math.js';

export function mount(root, ctx) {
  return mountDuo(root, ctx, { prizes: BOOST_PRIZES, wild: BOOST_WILD, title: 'Multiplier Duo Boost', pct: 102 });
}
