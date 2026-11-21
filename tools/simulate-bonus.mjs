// Exact checks for the Player-favoured games (these return more than 100% on average, by design).
// Uses the same formulas as js/games/boost-dice.js (dice at 1.02), coinflip.js and wheel.js.
const pct = (x) => (x * 100).toFixed(3) + '%';

// Boost Dice: enumerate all 100 rolls for each win chance and mode.
const RTP_DICE = 1.02;
const payoutDice = (stake, chance) => Math.floor((stake * RTP_DICE * 100) / chance);
const winDice = (mode, chance, roll) => (mode === 'under' ? roll <= chance : roll > 100 - chance);
let lo = Infinity, hi = -Infinity;
for (const mode of ['under', 'over'])
  for (let c = 1; c <= 98; c++) {
    let back = 0;
    for (let r = 1; r <= 100; r++) if (winDice(mode, c, r)) back += payoutDice(10000, c);
    const rtp = back / (100 * 10000);
    lo = Math.min(lo, rtp);
    hi = Math.max(hi, rtp);
  }
console.log(`Boost Dice return, all chances and modes: ${pct(lo)} to ${pct(hi)}`);

// Coin Flip: a right call pays 2.04 in whole-dollar stakes. Half the time it is right.
const payoutCF = (stake) => Math.floor((stake * 204) / 100);
let cfBack = 0;
for (const stake of [100, 500, 1000, 5000]) cfBack += payoutCF(stake) / 2;
console.log(`Coin Flip return (calls right half the time): ${pct(cfBack / ((100 + 500 + 1000 + 5000)))}`);

// Lucky Wheel: exact over all 100 draws.
const SEG = [
  { chance: 45, mult: 0 },
  { chance: 40, mult: 1.25 },
  { chance: 10, mult: 2.2 },
  { chance: 4, mult: 4.5 },
  { chance: 1, mult: 12 },
];
const pick = (draw) => {
  let acc = 0;
  for (let i = 0; i < SEG.length; i++) {
    acc += SEG[i].chance;
    if (draw < acc) return i;
  }
  return SEG.length - 1;
};
let wheelBack = 0;
const stake = 10000;
for (let d = 0; d < 100; d++) wheelBack += Math.floor(stake * SEG[pick(d)].mult);
console.log(`Lucky Wheel return, all 100 draws: ${pct(wheelBack / (100 * stake))}`);
