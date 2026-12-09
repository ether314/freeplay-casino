// Balance Beam Boost: the Balance Beam rule with a difference of 9 paying 4.7x instead of 4.1x, for a 102.0000% return, exact
// (tools/simulate-balancebeam.mjs, all 20 splits).
import { mountBeam } from './balancebeam.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './balancebeam-math.js';

export function mount(root, ctx) {
  return mountBeam(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Balance Beam Boost', pct: 102 });
}
