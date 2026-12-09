// Symmetry Grid Boost: the Symmetry Grid rule with all eight symmetries paying 19.08x instead of 15.24x, for a 102.0000% return, exact
// (tools/simulate-symmetrygrid.mjs, all 512 patterns).
import { mountSymmetry } from './symmetrygrid.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './symmetrygrid-math.js';

export function mount(root, ctx) {
  return mountSymmetry(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Symmetry Grid Boost', pct: 102 });
}
