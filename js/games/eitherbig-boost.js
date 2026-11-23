// Either Big Boost: the Either Big rule with a player-favoured pay: 0.84:1 profit, for a 102.00% return, exact (tools/simulate-eitherbig.mjs).
import { mountEitherBig } from './eitherbig.js';
import { BOOST_PAY } from './eitherbig-math.js';

export function mount(root, ctx) {
  return mountEitherBig(root, ctx, {
    pay: BOOST_PAY,
    title: 'Either Big Boost',
    subtitle: 'Two dice · 102.22% return',
    note: 'Two dice. If at least one shows a 5 or 6 (20 of 36 rolls) it pays 0.84 to 1 on your stake, with the stake back. Otherwise it loses. The return is 102.22% on average. Play money.',
  });
}
