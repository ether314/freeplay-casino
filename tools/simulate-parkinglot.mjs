// Exact check of Parking Lot: enumerates all 6^6 = 46,656 lists of wishes for six cars on a one-way street with six spots, parks each car at the first free spot at or after its wish, and adds up
// what the number of cars turned away pays. Independent checks: (1) a dynamic program over the 64 sets of taken spots, written separately: each car adds a wish 0..5 uniformly, the spot it lands
// in is the lowest free spot at or above the wish (found with bit tricks, not the game's loop), and the number turned away is carried; the exact counts in BigInt must match; (2) the lists in which
// every car parks number 7^5 = 16,807 (the parking functions: (n+1)^(n-1)), checked by Pollak's circle count 7 x 7^4 / 7; (3) cars parked + cars turned away = 6 and the spots taken are all
// different; (4) the counts are 16,807, 19,917, 8,402, 1,442, 87, 1 and the one list with 5 turned away is the list where every car wishes for the last spot. The rule and the pays come from
// js/games/parkinglot-math.js, the code the game runs.
import { SPOTS, CARS, LISTS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allLists, park, returnFor } from '../js/games/parkinglot-math.js';

const count = Array(CARS).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, distinct = true, lastSpot = 0;
for (const l of allLists()) {
  n++;
  const p = park(l);
  count[p.turned]++;
  const used = p.spots.filter((s) => s >= 0);
  if (new Set(used).size !== used.length || used.length + p.turned !== CARS) distinct = false;
  if (p.turned === CARS - 1 && l.every((w) => w === SPOTS - 1)) lastSpot++;
  back += returnFor(100, l, PAYS);
  boostBack += returnFor(100, l, BOOST_PAYS);
  wildBack += returnFor(100, l, WILD_PAYS);
  boostWildBack += returnFor(100, l, BOOST_WILD_PAYS);
}
// dynamic program over the set of taken spots, with the landing spot found by bit tricks
let dp = new Map([[`0,0`, 1n]]);
for (let car = 0; car < CARS; car++) {
  const nx = new Map();
  for (const [k, c] of dp) {
    const [mask, turned] = k.split(',').map(Number);
    for (let w = 0; w < SPOTS; w++) {
      const free = ~mask & ((1 << SPOTS) - 1) & ~((1 << w) - 1); // free spots at or above w
      const key = free ? `${mask | (free & -free)},${turned}` : `${mask},${turned + 1}`;
      nx.set(key, (nx.get(key) || 0n) + c);
    }
  }
  dp = nx;
}
const dpCounts = Array(CARS).fill(0n);
for (const [k, c] of dp) dpCounts[Number(k.split(',')[1])] += c;
const dpOk = dpCounts.every((c, i) => Number(c) === count[i]);
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && dpOk && count[0] === 7 ** (CARS - 1) && distinct && lastSpot === 1 && count[CARS - 1] === 1 && count.reduce((a, b) => a + b) === LISTS;
console.log(`lists: ${n}; by cars turned away 0..5: ${count.join(', ')} (${okCount ? 'match the dynamic program; 16,807 = 7^5 lists park every car; the one list with 5 turned away has every car wishing for the last spot' : 'MISMATCH'})`);
console.log(`Parking Lot return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays ${PAYS.join(', ')})`);
console.log(`Parking Lot Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Parking Lot Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Parking Lot Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
