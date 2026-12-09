// Exact check of Compass Pick: for each of the 8 directions a player could pick, enumerates the 8 equally likely landings and adds up what each pays.
// Every pick must give the same return, because the circle looks the same from every direction. The rule and the pays come from
// js/games/compasspick-math.js, the code the game runs.
import { SECTORS, NAMES, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, returnFor } from '../js/games/compasspick-math.js';

let allSame = true, first = null, firstBoost = null, firstWild = null, firstBoostWild = null;
for (let pick = 0; pick < SECTORS; pick++) {
  let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
  for (let landed = 0; landed < SECTORS; landed++) {
    back += returnFor(100, pick, landed);
    boostBack += returnFor(100, pick, landed, BOOST_PAYS);
    wildBack += returnFor(100, pick, landed, WILD_PAYS);
    boostWildBack += returnFor(100, pick, landed, BOOST_WILD_PAYS);
  }
  const r = back / 100 / SECTORS, rb = boostBack / 100 / SECTORS;
  const rw = wildBack / 100 / SECTORS, rbw = boostWildBack / 100 / SECTORS;
  if (first === null) { first = r; firstBoost = rb; firstWild = rw; firstBoostWild = rbw; }
  if (Math.abs(rw - firstWild) > 1e-12 || Math.abs(rbw - firstBoostWild) > 1e-12) allSame = false;
  if (Math.abs(r - first) > 1e-12 || Math.abs(rb - firstBoost) > 1e-12) allSame = false;
  console.log(`pick ${NAMES[pick]}: return ${(r * 100).toFixed(4)}%, Boost ${(rb * 100).toFixed(4)}%`);
}
console.log(`Compass Pick return: ${(first * 100).toFixed(4)}%  (exact; the same for all ${SECTORS} picks: ${allSame ? 'yes' : 'NO'}; pays by steps away ${PAYS.join(', ')})`);
console.log(`Compass Pick Boost return: ${(firstBoost * 100).toFixed(4)}%  (exact; an exact hit pays ${BOOST_PAYS[0]}x)`);
console.log(`Compass Pick Wild return: ${(firstWild * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Compass Pick Boost Wild return: ${(firstBoostWild * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!allSame || Math.abs(firstWild - first) > 1e-12 || Math.abs(firstBoostWild - firstBoost) > 1e-12) process.exit(1);
