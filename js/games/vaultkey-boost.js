// Vault Key Boost: the Vault Key rule with player-favoured doors: 2.04x, 4.08x and 6.12x the stake, for a 102.00% return, exact
// (tools/simulate-vaultkey.mjs).
import { mountVaultKey } from './vaultkey.js';
import { BOOST_PRIZES } from './vaultkey-math.js';

export function mount(root, ctx) {
  return mountVaultKey(root, ctx, {
    prizes: BOOST_PRIZES,
    title: 'Vault Key Boost',
    subtitle: 'Two steps · 102% return',
    note: 'Step one: pick one of four cards. One hides the key; the other three are locks and lose. Step two: the key opens a vault with three doors that return 2.04, 4.08 or 6.12 times the stake, in a random order. The return is 102.00% on average. Play money.',
  });
}
