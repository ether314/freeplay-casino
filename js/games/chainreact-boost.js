// Chain Reaction Boost: the Chain Reaction rule with 7 and 8 cells popped paying 3.46x and 43.62x (the Wild table 7.46x and 46.42x), for a 102.0000% return, exact on both tables
// (tools/simulate-chainreact.mjs, all 6,561 rows).
import { mountChain } from './chainreact.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './chainreact-math.js';

export function mount(root, ctx) {
  return mountChain(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Chain Reaction Boost', pct: 102 });
}
