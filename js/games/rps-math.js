// Rock, Paper, Scissors against the house: you pick one of three hands, the house picks one at random. A win pays 0.88 to 1
// on your stake, a tie returns the stake and a loss loses it. Return 96.00%, exact over the nine pairs of hands
// (tools/simulate-rps.mjs). Player-favored variant: a win pays 1.06 to 1, for 102.00%.
export const NAMES = ['Rock', 'Paper', 'Scissors'];
export const SYMBOLS = ['✊', '✋', '✌'];
export const PAY = 0.88;
export const BOOST_PAY = 1.06;

// The hand each hand beats: rock beats scissors, paper beats rock, scissors beats paper.
const BEATS = [2, 0, 1];

/** 'win', 'push' or 'lose' for your hand against the house's. */
export function outcomeOf(mine, theirs) {
  if (mine === theirs) return 'push';
  return BEATS[mine] === theirs ? 'win' : 'lose';
}

/** Stake back on a tie; stake plus its pay on a win; 0 on a loss. */
export function returnFor(stake, outcome, pay = PAY) {
  if (outcome === 'push') return stake;
  if (outcome === 'win') return Math.round(stake * (1 + pay));
  return 0;
}
