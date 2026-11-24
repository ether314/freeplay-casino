// Bell Bonus Boost: the same reels and free spin, with a lone first-reel cherry paying 3.57 to 1 instead of 3.26 (the closest
// two-decimal pay to 102%). The return is 101.9996% with the free spin (tools/simulate-bellbonus.mjs).
import { mountBellBonus } from './bellbonus.js';
import { BOOST_PAY } from './bellbonus-math.js';

export function mount(root, ctx) {
  return mountBellBonus(root, ctx, {
    pays: BOOST_PAY,
    title: 'Bell Bonus Boost',
    subtitle: 'Free spin on three bells · 102% return',
    hint: 'The same reels and free spin, with a lone first-reel cherry paying 3.57 to 1 instead of 3.26. The return is 102.00% on average.',
  });
}
