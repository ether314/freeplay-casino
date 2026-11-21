// Exact check of Bell Bonus. The base spin enumerates all 8,000 reel stops. Three bells trigger one free spin on the same
// reels, which pays the same as a base spin and cannot retrigger, so each bell stop adds one more full pass of the reels.
// Expected return per spin = (S + B × S / 8000) / 8000, where S is the summed payout over all stops and B the bell stops.
// The rules come from js/games/bellbonus-math.js, the same code the game runs.
import { STRIP, STOPS, returnFor, isBellTrigger } from '../js/games/bellbonus-math.js';

const n = STOPS ** 3;
let S = 0; // units returned over all base stops, for a stake of 100 units
let B = 0; // stops with three bells
for (const a of STRIP)
  for (const b of STRIP)
    for (const c of STRIP) {
      const row = [a, b, c];
      S += returnFor(100, row);
      if (isBellTrigger(row)) B++;
    }
const base = S / 100 / n;
const withFree = (S + (B * S) / n) / 100 / n;
console.log(`reel stops ${n}; bell triggers ${B} (${((B / n) * 100).toFixed(4)}%)`);
console.log(`base return ${(base * 100).toFixed(4)}%; with the free spin ${(withFree * 100).toFixed(4)}%`);
