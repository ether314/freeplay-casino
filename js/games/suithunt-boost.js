// Suit Hunt Boost: the Suit Hunt rule with a player-favoured pay: 3.08:1 profit, for a 102.00% return, exact (tools/simulate-suithunt.mjs).
import { mountSuitHunt } from './suithunt.js';
import { BOOST_PAY } from './suithunt-math.js';

export function mount(root, ctx) {
  return mountSuitHunt(root, ctx, {
    pay: BOOST_PAY,
    title: 'Suit Hunt Boost',
    subtitle: 'One card · 102% return',
    note: 'Pick a suit. One card is drawn from a full deck: 13 of the 52 match your suit, and a match pays 3.08 to 1 on your stake, with the stake back. The return is 102% on average. Play money.',
  });
}
