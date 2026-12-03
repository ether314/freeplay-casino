// Baccarat Boost: the same table with each pay raised to the closest two-decimal pay to a 102% return (tools/simulate-baccarat.mjs).
import { mountBaccarat } from './baccarat.js';
import { BOOST_RETURN } from './baccarat-rules.js';

export function mount(root, ctx) {
  return mountBaccarat(root, ctx, {
    returns: BOOST_RETURN,
    title: 'Baccarat Boost',
    subtitle: 'Player or Banker · 102% return',
    note: 'Two cards each, closest to nine wins. Tens and faces count as zero. Each bet returns about 102% on average: Player 1.07 to 1 (101.89%), Banker 1.02 to 1 with no commission (102.14%), and Tie 9.69 to 1 (102.01%). A tie pushes the Player and Banker bets.',
  });
}
