// Vault Rush Boost: Vault Rush on a boosted paytable and coin scale, returning about 102% on average. Player-favoured.
// Line pays are exact on the boosted table (69.56%); Hold & Win is simulated at about 32.44% with the 1.0314 coin scale.
import * as vault from './vaultrush.js';
import { BOOST_PAYTABLE } from './slots-math.js';

export const VAULT_BOOST_SCALE = 1.0314;

export function mount(root, ctx) {
  return vault.mount(root, { ...ctx, pay: BOOST_PAYTABLE, scale: VAULT_BOOST_SCALE, title: 'VAULT RUSH BOOST' });
}
