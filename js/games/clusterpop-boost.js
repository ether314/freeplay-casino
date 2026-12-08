// Cluster Pop Boost: the Cluster Pop grid and rules with the whole-grid pay raised to 8,234.22x, for a 102.0000% return, exact
// (tools/simulate-clusterpop.mjs, all 262,144 grids).
import { mountCluster } from './clusterpop.js';
import { BOOST_PAYS } from './clusterpop-math.js';

export function mount(root, ctx) {
  return mountCluster(root, ctx, { pays: BOOST_PAYS, title: 'Cluster Pop Boost', pct: 102, allText: '8,234.22' });
}
