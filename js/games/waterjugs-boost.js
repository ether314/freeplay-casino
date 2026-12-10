// Water Jugs Boost: the Water Jugs rule with a total of 2 or 6 paying 6x and a total of 1 or 7 paying 158.66x (the Wild table 211.36x), for a 102.0000% return, exact on both tables
// (tools/simulate-waterjugs.mjs, all 46,656 lists of moves).
import { mountJugs } from './waterjugs.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './waterjugs-math.js';

export function mount(root, ctx) {
  return mountJugs(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Water Jugs Boost', pct: 102 });
}
