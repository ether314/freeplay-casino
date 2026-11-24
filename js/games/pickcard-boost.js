// Pick a Card Boost: the Pick a Card rule with the winning card paying 3.08 to 1, for a 102% return, exact over all
// 4 choices (tools/simulate-pickcard.mjs).
import { mountPickCard } from './pickcard.js';
import { BOOST_PAY } from './pickcard-math.js';

export function mount(root, ctx) {
  return mountPickCard(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick a Card Boost',
    subtitle: 'One in four · 102% return',
    note: 'Four cards. One hides the win, placed at random when you play. Picking it pays 3.08 to 1 on your stake, with the stake back. One in 4 wins, so the return is 102% on average. Play money.',
  });
}
