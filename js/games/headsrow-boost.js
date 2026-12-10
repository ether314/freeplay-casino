// Heads Row Boost: the Heads Row rule with a row of 4 paying 1.8x, 5 paying 3.2x and 8 paying 21.02x (Wild 2.3x, 3.7x and 16.52x), a 102.0000% return, exact on both tables
// (tools/simulate-headsrow.mjs, all 256 rolls).
import { mountRow } from './headsrow.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './headsrow-math.js';

export function mount(root, ctx) {
  return mountRow(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Heads Row Boost', pct: 102 });
}
