// Ring Echo Boost: the Ring Echo rule with the big segment worth 4.72x instead of 4.36x, for a 102.0000% return, exact
// (tools/simulate-ringecho.mjs, all 12 stops).
import { mountRing } from './ringecho.js';
import { BOOST_VALUES, BOOST_WILD_VALUES } from './ringecho-math.js';

export function mount(root, ctx) {
  return mountRing(root, ctx, { values: BOOST_VALUES, wild: BOOST_WILD_VALUES, title: 'Ring Echo Boost', pct: 102 });
}
