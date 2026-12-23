// Andar Bahar Boost: the same deal with the player-favored pays (BOOST_PAYS), about 102% on every bet (tools/simulate-andarbahar.mjs).
import { mountAndarBahar } from './andarbahar.js';
import { BOOST_PAYS } from './andarbahar-math.js';

export function mount(root, ctx) {
  return mountAndarBahar(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Andar Bahar Boost',
    subtitle: 'Match the joker · about 102% return',
    note: 'Andar Bahar with every bet paying more: Andar 1.98× and Bahar 2.1× (the stake included), and richer card ranges. Each bet returns about 102% on average, from 101.85% to 102.09%.',
  });
}
