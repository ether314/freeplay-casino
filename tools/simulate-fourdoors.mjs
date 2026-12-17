// Exact check of Four Doors: enumerates all 48 equally likely cases (prize door x tie choice, with the player's first pick free) for every first pick and both choices, stay and switch, and adds up what each pays.
// Independent checks, without the game's helper: (1) staying wins exactly when the first pick holds the prize: 12 of 48 cases (1/4); switching wins in the other 36 (3/4), counted from the rules by hand (the host opens two
// doors that are neither the pick nor the prize, so the one closed door left holds the prize unless the pick did); (2) the host always opens exactly two different doors and never the pick or the prize; (3) the pay for each
// choice is the return times the cases over the winning cases: 0.96 x 48 / 12 = 3.84 and 0.96 x 48 / 36 = 1.28, and for the Boost 1.02 x 48 / 12 = 4.08 and 1.02 x 48 / 36 = 1.36. The rule and the pays come from
// js/games/fourdoors-math.js, the code the game runs.
import { CASES, PAYS, BOOST_PAYS, CHOICES, prizeOf, openedFor, playOut, returnFor } from '../js/games/fourdoors-math.js';

let ruleOk = true;
const wins = [0, 0];
const back = { calm: [0, 0], boost: [0, 0] };
for (let n = 0; n < CASES; n++) {
  for (let pick = 0; pick < 4; pick++) {
    // the first pick is the player's free choice, so each (case, pick) pair is one trial and every pick sees all 48 cases
    const opened = openedFor(n, pick);
    if (opened.length !== 2 || opened[0] === opened[1] || opened.includes(pick) || opened.includes(prizeOf(n))) ruleOk = false;
    for (let choice = 0; choice < 2; choice++) {
      const r = playOut(n, pick, choice);
      if (r.win) wins[choice]++;
      const byHand = choice === 0 ? pick === prizeOf(n) : pick !== prizeOf(n);
      if (r.win !== byHand) ruleOk = false;
      back.calm[choice] += returnFor(100, n, pick, choice, PAYS);
      back.boost[choice] += returnFor(100, n, pick, choice, BOOST_PAYS);
    }
  }
}
const trials = CASES * 4;
const retCalm = back.calm.map((b) => b / 100 / trials);
const retBoost = back.boost.map((b) => b / 100 / trials);
const countOk = wins[0] === trials / 4 && wins[1] === (3 * trials) / 4;
const exact = back.calm.every((b) => b === trials * 96) && back.boost.every((b) => b === trials * 102);
console.log(`cases: ${CASES} x 4 first picks = ${trials} trials per choice; wins staying ${wins[0]} (1/4), switching ${wins[1]} (3/4) (${countOk && ruleOk ? 'match the rules: the host never opens the pick or the prize' : 'MISMATCH'})`);
CHOICES.forEach((c, i) => console.log(`Four Doors ${c} return: ${(retCalm[i] * 100).toFixed(4)}%  (exact; pays ${PAYS[i]}x)`));
CHOICES.forEach((c, i) => console.log(`Four Doors Boost ${c} return: ${(retBoost[i] * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS[i]}x)`));
if (!countOk || !ruleOk || !exact) process.exit(1);
