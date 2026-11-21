// Checks Penalty Shootout's kick rule (js/games/penalty-rules.js) against its stated odds over many kicks, for every zone:
//  - a shot into the zone the keeper dives to is saved at the stated rate (80% low, 60% high),
//  - any other shot is a goal, every time.
// Usage: node tools/check-penalty.mjs
import { kick, COLUMNS, ROWS, SAVE_CHANCE } from '../js/games/penalty-rules.js';

let seed = 4242;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const N = 300000;
let failures = 0;
for (const row of ROWS) {
  for (const column of COLUMNS) {
    let saves = 0;
    let onDiveKicks = 0;
    let offDiveGoals = 0;
    let offDiveKicks = 0;
    for (let i = 0; i < N; i++) {
      const r = kick({ column, row }, random);
      if (r.dive === column) {
        onDiveKicks++;
        if (r.saved) saves++;
      } else {
        offDiveKicks++;
        if (r.goal) offDiveGoals++;
      }
    }
    // only the rate of saves on the dive column is random; off-dive kicks must all be goals
    const rate = saves / onDiveKicks;
    const want = SAVE_CHANCE[row];
    const ok = Math.abs(rate - want) < 0.01 && offDiveGoals === offDiveKicks;
    if (!ok) failures++;
    console.log(`${row.padEnd(4)} ${column.padEnd(6)} saved on the dive ${(rate * 100).toFixed(2)}% (want ${(want * 100).toFixed(0)}%), off-dive goals ${offDiveGoals}/${offDiveKicks} ${ok ? '' : ' <-- FAIL'}`);
  }
}
// The overall goal rate for a shot that picks a zone at random: a third of kicks are on the dive column.
const overall = (1 - (1 / 3) * (0.8 + 0.6) / 2).toFixed(4);
console.log(`Goal rate, shooting at a random zone: ${(overall * 100).toFixed(2)}% (exact: 1 - (1/3) * average save chance = 1 - (1/3)*0.7)`);
if (failures) {
  console.error(`FAILED: ${failures} zones off`);
  process.exit(1);
}
