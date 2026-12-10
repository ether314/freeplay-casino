// Tile Spiral Boost: the Tile Spiral rule with 2 or 6 ascents paying 3x and 0 or 8 ascents paying 10,313.5x (the Wild table 3.5x and 13,000x), for a 102.0000% return, exact on both tables
// (tools/simulate-tilespiral.mjs, all 362,880 boards).
import { mountSpiral } from './tilespiral.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tilespiral-math.js';

export function mount(root, ctx) {
  return mountSpiral(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tile Spiral Boost', pct: 102 });
}
