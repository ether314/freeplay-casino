// Exact check of Three Doors: enumerates all 18 equally likely cases (prize door x the player's first pick x the host's tie choice) for every first pick and both choices, stay and switch, and adds up what each
// pays. Independent checks, without the game's helper: (1) staying wins exactly when the first pick holds the prize, so 6 of 18 cases (1/3); switching wins exactly in the other 12 (2/3), counted here from the
// rules by hand (the host never opens the prize or the pick, so the last closed door holds the prize unless the pick did); (2) the host never opens the player's pick or the prize door; (3) the pay for each choice is
// the return times the cases over the winning cases: 0.96 x 18 / 6 = 2.88 and 0.96 x 18 / 12 = 1.44, and for the Boost 1.02 x 18 / 6 = 3.06 and 1.02 x 18 / 12 = 1.53. The rule and the pays come from
// js/games/threedoors-math.js, the code the game runs.
import { CASES, PAYS, BOOST_PAYS, CHOICES, prizeOf, openedFor, playOut, returnFor } from '../js/games/threedoors-math.js';

let ruleOk = true;
const wins = [0, 0];
const back = { calm: [0, 0], boost: [0, 0] };
for (let n = 0; n < CASES; n++) {
  for (let pick = 0; pick < 3; pick++) {
    // the first pick is the player's free choice, so each (case, pick) pair is one trial and every pick sees all 18 cases
    const opened = openedFor(n, pick);
    if (opened === pick || opened === prizeOf(n)) ruleOk = false;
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
const trials = CASES * 3;
const retCalm = back.calm.map((b) => b / 100 / trials);
const retBoost = back.boost.map((b) => b / 100 / trials);
const countOk = wins[0] === trials / 3 && wins[1] === (2 * trials) / 3;
const exact = back.calm.every((b) => b === trials * 96) && back.boost.every((b) => b === trials * 102);
console.log(`cases: ${CASES} x 3 first picks = ${trials} trials per choice; wins staying ${wins[0]} (1/3), switching ${wins[1]} (2/3) (${countOk && ruleOk ? 'match the rules: the host never opens the pick or the prize' : 'MISMATCH'})`);
CHOICES.forEach((c, i) => console.log(`Three Doors ${c} return: ${(retCalm[i] * 100).toFixed(4)}%  (exact; pays ${PAYS[i]}x)`));
CHOICES.forEach((c, i) => console.log(`Three Doors Boost ${c} return: ${(retBoost[i] * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS[i]}x)`));
if (!countOk || !ruleOk || !exact) process.exit(1);
