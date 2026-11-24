// Exact check of Five Card Deal: enumerates all C(52,5) = 2,598,960 five-card hands from a fresh deck.
// The hand classifier and paytable are imported from js/games/fivecard-math.js, the same code the game runs.
import { classify, returnFor, PAY, BOOST_PAY } from '../js/games/fivecard-math.js';

const counts = {};
let total = 0;
let back = 0; // sum of returns over all hands, in units of the stake (x100 to keep integers)
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++)
      for (let d = c + 1; d < 52; d++)
        for (let e = d + 1; e < 52; e++) {
          const { key } = classify([a, b, c, d, e]);
          counts[key] = (counts[key] || 0) + 1;
          back += returnFor(100, key); // stake of 100 units, so the return is exact in integers
          boostBack += returnFor(100, key, BOOST_PAY);
          total++;
        }

// Known counts for a 52-card deck with a standard classifier. Any mismatch means the classifier is wrong.
// PAIR is jacks or better only: 4 ranks × 84,480 one-pair hands. HIGH includes the 1,098,240 − 337,920 low-pair hands.
const EXPECTED = { HIGH: 1302540 + (1098240 - 337920), PAIR: 337920, TWO_PAIR: 123552, TRIPS: 54912, STRAIGHT: 10200, FLUSH: 5108, FULL: 3744, QUADS: 624, STRAIGHT_FLUSH: 40 };
let ok = total === 2598960;
for (const k of Object.keys(EXPECTED)) if ((counts[k] || 0) !== EXPECTED[k]) ok = false;
console.log(`hands enumerated: ${total.toLocaleString('en-US')} (expect 2,598,960)`);
console.log('hand counts:');
for (const k of Object.keys(PAY)) console.log(`  ${k.padEnd(15)} ${(counts[k] || 0).toLocaleString('en-US').padStart(10)}  pays ${PAY[k]}:1`);
console.log(`classifier matches known counts: ${ok ? 'yes' : 'NO'}`);
const rtp = back / 100 / total;
console.log(`Five Card Deal return: ${(rtp * 100).toFixed(4)}%`);
console.log(`Five Card Deal Boost return: ${((boostBack / 100 / total) * 100).toFixed(4)}%  (closest two-decimal pays to 102%)`);
