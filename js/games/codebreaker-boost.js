// Code Breaker Boost: the Code Breaker rule with three whites and a cracked code paying 8.32x and 25.44x (the Wild table 5.67x and 31.44x), for a 102.0000% return, exact on both
// tables (tools/simulate-codebreaker.mjs, all 4,096 pairs).
import { mountCode } from './codebreaker.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './codebreaker-math.js';

export function mount(root, ctx) {
  return mountCode(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Code Breaker Boost', pct: 102 });
}
