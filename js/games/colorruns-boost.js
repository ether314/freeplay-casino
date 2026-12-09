// Color Runs Boost: the Color Runs rule with one run paying 224.38x instead of 180.64x, for a 102.0000% return, exact
// (tools/simulate-colorruns.mjs, all 2,187 rows).
import { mountRuns } from './colorruns.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './colorruns-math.js';

export function mount(root, ctx) {
  return mountRuns(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Color Runs Boost', pct: 102 });
}
