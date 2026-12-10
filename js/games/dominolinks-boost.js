// Domino Links Boost: the Domino Links rule with the outcomes 2 chain / 3 links, 3 / 3 and 4 / 4 paying 2.2x, 3.2x and 17.02x (the Wild table 3.2x, 4.2x and 11.02x), for a 102.0000% return,
// exact on both tables (tools/simulate-dominolinks.mjs, all 59,049 deals).
import { mountLinks } from './dominolinks.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './dominolinks-math.js';

export function mount(root, ctx) {
  return mountLinks(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Domino Links Boost', pct: 102 });
}
