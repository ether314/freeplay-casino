// Ladder Rungs Boost: the Ladder Rungs rule with a climb of five paying 199.12x, four 5.6x and three 1.2x (Wild 200.52x, 5.6x and 2.8x), a 102.0000% return, exact on both tables
// (tools/simulate-ladderrungs.mjs, all 7,776 rolls).
import { mountRungs } from './ladderrungs.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './ladderrungs-math.js';

export function mount(root, ctx) {
  return mountRungs(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Ladder Rungs Boost', pct: 102 });
}
