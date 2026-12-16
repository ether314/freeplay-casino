// Bucket Pick Boost: the Bucket Pick rule with each bucket paying 16.32 / n: 16.32x for an end bucket, 4.08x next to it and 2.72x in the middle, a 102.0000% return for every bucket, exact over the 16 paths
// (tools/simulate-bucketpick.mjs).
import { mountBuckets } from './bucketpick.js';
import { BOOST_PAYS } from './bucketpick-math.js';

export function mount(root, ctx) {
  return mountBuckets(root, ctx, { pays: BOOST_PAYS, title: 'Bucket Pick Boost', pct: 102 });
}
