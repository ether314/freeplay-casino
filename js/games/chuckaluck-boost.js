// Chuck-a-luck Boost: the same dice and matches, with two matches paying 2.88\u00a0to\u00a01 and three matches 11.12 to 1 (chuck-rules.js).
import { mountChuck } from './chuckaluck.js';
import { BOOST_PROFIT } from './chuck-rules.js';

export function mount(root, ctx) {
  return mountChuck(root, ctx, {
    profit: BOOST_PROFIT,
    title: 'Chuck\u2011a\u2011luck Boost',
    subtitle: 'Three dice · 102% return',
    hint: 'Pick a number from 1 to 6. Roll three dice. Each die that shows your number is a match. Two matches pay 2.88\u00a0to\u00a01 and three pay 11.12 to 1: the return is 102% on average.',
  });
}
