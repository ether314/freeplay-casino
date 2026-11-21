// Six Symbols Boost: the Six Symbols dice at 1.2:1 per matching die, a 102.13% return. Player-favoured: the house loses
// money on it over time. Checked in tools/simulate-symbols.mjs.
import { mountSymbols } from './symbols.js';
import { BOOST_PER_MATCH } from './symbols-math.js';

export function mount(root, ctx) {
  return mountSymbols(root, ctx, {
    perMatch: BOOST_PER_MATCH,
    title: 'Six Symbols Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same three dice, with 1.2 to 1 for each matching die. The return is 102.13% on average, so over time the house pays back more than it takes. Play money.',
  });
}
