// Exact check of Heap Swaps: enumerates all 5,040 orders of the keys 1 to 7, builds the min-heap of each by sifting every new key up, counts the swaps and adds up
// what the band of the count pays. Second, independent checks: (1) the heap property holds after every key and the heap holds exactly the keys dealt so far;
// (2) the swaps a key makes equal the number of its would-be ancestors (the chain from its slot up to the root) that are bigger than it, counted without
// moving anything, because that chain is sorted; (3) the swap counts by number are 80, 360, 780, 1,109, 1,133, 849, 472, 192, 54, 10, 1. The rule and the pays
// come from js/games/heapswaps-math.js, the code the game runs.
import { ORDERS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOrders, build, swapsFor, bandOf, returnFor } from '../js/games/heapswaps-math.js';

const bySwaps = Array(11).fill(0), byBand = Array(6).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, heapOk = true, chainOk = true;
for (const o of allOrders()) {
  n++;
  const { steps } = build(o);
  // (1) rebuild the heap by replaying the swaps and check the heap property after each key
  const heap = [];
  for (const s of steps) {
    heap.push(s.key);
    for (const [c, p] of s.swaps) [heap[c], heap[p]] = [heap[p], heap[c]];
    for (let i = 1; i < heap.length; i++) if (heap[(i - 1) >> 1] > heap[i]) heapOk = false;
    if ([...heap].sort().join() !== o.slice(0, heap.length).sort().join()) heapOk = false;
  }
  // (2) swaps = bigger ancestors of the new slot in the heap before the key is added
  const before = [];
  steps.forEach((s, idx) => {
    let bigger = 0;
    for (let i = (s.slot - 1) >> 1, c = s.slot; c > 0; c = i, i = (i - 1) >> 1) if (before[i] > s.key) bigger++;
    if (bigger !== s.swaps.length) chainOk = false;
    before.push(s.key);
    for (const [c, p] of s.swaps) [before[c], before[p]] = [before[p], before[c]];
    void idx;
  });
  const sw = swapsFor(o);
  bySwaps[sw]++;
  byBand[bandOf(sw)]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
const expect = [80, 360, 780, 1109, 1133, 849, 472, 192, 54, 10, 1];
const okCount = n === ORDERS && bySwaps.every((c, i) => c === expect[i]) && byBand.every((c, i) => c === COUNTS[i]) && COUNTS.reduce((a, b) => a + b) === ORDERS;
console.log(`orders: ${n}; by swaps 0..10: ${bySwaps.join(', ')} (${okCount ? 'match' : 'MISMATCH'}); by band: ${byBand.join(', ')}; heap property after every key: ${heapOk ? 'yes' : 'NO'}; swaps = bigger ancestors: ${chainOk ? 'yes' : 'NO'}`);
console.log(`Heap Swaps return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders; pays ${PAYS.join(', ')})`);
console.log(`Heap Swaps Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Heap Swaps Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Heap Swaps Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !heapOk || !chainOk || back !== 483840 || boostBack !== 514080 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
