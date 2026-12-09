// Gear Train Boost: the Gear Train rule with the top band (36 or more turns) paying 9.39x instead of 7.77x, for a 102.0000% return, exact
// (tools/simulate-geartrain.mjs, all 216 outcomes).
import { mountGears } from './geartrain.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './geartrain-math.js';

export function mount(root, ctx) {
  return mountGears(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Gear Train Boost', pct: 102 });
}
