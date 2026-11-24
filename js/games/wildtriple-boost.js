// Crown Wild Triple Boost: the same reels and wild rule, with three cherries paying 17.94 to 1 instead of 14. That is the closest
// two-decimal pay to 102%: the return is 102.0070% (tools/simulate-wildtriple.mjs).
import { mountWildTriple } from './wildtriple.js';
import { BOOST_PAY } from './wildtriple-math.js';

export function mount(root, ctx) {
  return mountWildTriple(root, ctx, {
    pays: BOOST_PAY,
    title: 'Crown Wild Triple Boost',
    subtitle: 'Wild crowns · 102% return',
    hint: 'The same reels and wild rule, with three cherries paying 17.94 to 1 instead of 14. The return is 102.01% on average.',
  });
}
