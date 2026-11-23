// Four Dice Hands Boost: the Four Dice Hands rule with four of a kind returning 76.32x instead of 63.36x, the other hands
// unchanged, for a 102.00% return, exact (tools/simulate-fourdice.mjs).
import { mountFourDice } from './fourdice.js';
import { BOOST_RETURN } from './fourdice-math.js';

export function mount(root, ctx) {
  return mountFourDice(root, ctx, {
    table: BOOST_RETURN,
    title: 'Four Dice Hands Boost',
    subtitle: 'Four dice · 102% return',
    note: 'Four dice make a hand. Four of a kind returns 76.32 times the stake, two pair 4 times, three of a kind 3 times and a straight (four in a row, any order) 2 times. A single pair or no match loses. The return is 102.00% on average. Play money.',
  });
}
