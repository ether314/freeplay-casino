// Switch Grid Boost: the Switch Grid rule with an already dark grid paying 421.82x instead of 176.06x, for a 102.0000% return, exact
// (tools/simulate-switchgrid.mjs, all 65,536 press sets).
import { mountGrid } from './switchgrid.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './switchgrid-math.js';

export function mount(root, ctx) {
  return mountGrid(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Switch Grid Boost', pct: 102 });
}
