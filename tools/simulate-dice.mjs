// Exact check of Dice Roll: enumerates all 100 equally likely rolls for every win chance and mode.
// Uses the same payout formula as js/games/dice.js. Confirms the return to player for each choice.
const RTP = 0.96;
export const multiplierFor = (chance) => Math.floor((RTP * 100 * 100) / chance) / 100;
export const payoutFor = (stake, chance) => Math.floor((stake * RTP * 100) / chance);
export const isWin = (mode, chance, roll) => (mode === 'under' ? roll <= chance : roll > 100 - chance);

let worst = { rtp: Infinity };
let best = { rtp: -Infinity };
for (const mode of ['under', 'over']) {
  for (let chance = 1; chance <= 98; chance++) {
    const stake = 10000; // $100.00 in units, so the floor to the cent barely matters
    let back = 0;
    for (let roll = 1; roll <= 100; roll++) if (isWin(mode, chance, roll)) back += payoutFor(stake, chance);
    const rtp = back / (100 * stake);
    if (rtp < worst.rtp) worst = { mode, chance, rtp };
    if (rtp > best.rtp) best = { mode, chance, rtp };
  }
}
const pct = (x) => (x * 100).toFixed(3) + '%';
console.log('Return to player, exact over all 100 rolls:');
console.log('  lowest :', worst.mode, worst.chance + '% chance ->', pct(worst.rtp));
console.log('  highest:', best.mode, best.chance + '% chance ->', pct(best.rtp));
