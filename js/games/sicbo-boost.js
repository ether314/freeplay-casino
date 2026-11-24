// Sic Bo Boost: the same table with the pays raised: Small and Big 1.10 to 1, a single number 1.20 to 1 for each die that
// shows it. Small and Big return 102.0833%, a single number 102.1296% (tools/simulate-sicbo.mjs).
import { mountSicBo } from './sicbo.js';
import { BOOST_PAYS } from './sicbo-rules.js';

export function mount(root, ctx) {
  return mountSicBo(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Sic Bo Boost',
    subtitle: 'Three dice · small and big 102%',
    note: 'Small is a total of 4 to 10, big is 11 to 17; both pay 1.10 to 1 and lose on any triple. A single number pays 1.20 to 1 for each die that shows it (2.40 to 1 for two, 3.60 to 1 for three). Small and big return 102.08%; a single number returns 102.13%.',
  });
}
