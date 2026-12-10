// Rolling Die Boost: the Rolling Die rule with a total 6 to 7, 8 to 9 and 10 to 12 from 21 paying 1.55x, 3.25x and 12.17x (the Wild table 2.05x, 3.23x and 13.55x), for a 102.0000% return, exact on
// both tables (tools/simulate-rollingdie.mjs, all 4,096 roll lists).
import { mountDie } from './rollingdie.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './rollingdie-math.js';

export function mount(root, ctx) {
  return mountDie(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Rolling Die Boost', pct: 102 });
}
