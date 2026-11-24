// Baccarat (punto banco) rules, with no DOM, so the browser game and tools/simulate-baccarat.mjs share one implementation.
//
// Cards are card values: 1 = Ace, 2 to 9 = their pips, 0 = ten, jack, queen, king. A hand's total is its values summed,
// keeping only the last digit. Cards come from an endless deck (each rank equally likely), so the odds are exact.
//
// Standard third-card rules:
//  - Two cards each, dealt player, banker, player, banker. A total of 8 or 9 (a natural) ends the hand at once.
//  - The player draws a third card on 0 to 5, and stands on 6 or 7.
//  - The banker, if the player stood, draws on 0 to 5. If the player drew, the banker's draw depends on the
//    banker's total and the player's third card (the table below).

/** Card value of a rank 1 (Ace) to 13 (King). */
export const cardValue = (rank) => (rank >= 10 ? 0 : rank);

export const total = (values) => values.reduce((t, v) => t + v, 0) % 10;

/**
 * Whether the banker draws a third card.
 * @param bankerTotal the banker's two-card total
 * @param playerThird the value of the player's third card, or null if the player stood
 */
export function bankerDraws(bankerTotal, playerThird) {
  if (playerThird === null) return bankerTotal <= 5;
  switch (bankerTotal) {
    case 0:
    case 1:
    case 2:
      return true;
    case 3:
      return playerThird !== 8;
    case 4:
      return playerThird >= 2 && playerThird <= 7;
    case 5:
      return playerThird >= 4 && playerThird <= 7;
    case 6:
      return playerThird === 6 || playerThird === 7;
    default:
      return false; // 7, or 8 and 9 (no draw)
  }
}

/**
 * Plays one hand. `draw()` returns the next card's value (0 to 9) in deal order.
 * Returns the card values in each hand, the totals, the winner ('player', 'banker' or 'tie'), whether it was a natural,
 * and `order`: the hand each card went to, in deal order (so the table can show the cards one at a time).
 */
export function play(draw) {
  const order = [];
  const dealt = (hand) => {
    order.push(hand);
    return draw();
  };
  const player = [dealt('player')];
  const banker = [dealt('banker')];
  player.push(dealt('player'));
  banker.push(dealt('banker'));
  let pt = total(player);
  let bt = total(banker);
  let playerThird = null;
  const natural = pt >= 8 || bt >= 8;
  if (!natural) {
    if (pt <= 5) {
      playerThird = dealt('player');
      player.push(playerThird);
      pt = total(player);
    }
    if (bankerDraws(bt, playerThird)) {
      banker.push(dealt('banker'));
      bt = total(banker);
    }
  }
  const winner = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
  return { player, banker, pt, bt, winner, natural, order };
}

/** Bet payouts as the return on the stake (stake included): a win pays 1:1 less the banker commission. */
export const BANKER_COMMISSION = 0.05;
export const RETURN = {
  player: 2, // pays 1:1
  banker: 2 - BANKER_COMMISSION * 1, // 1.95: pays 0.95:1
  tie: 9, // pays 8:1
};

/** On a tie, Player and Banker bets push: the stake comes back. */
export const PUSH_RETURN = 1;

/**
 * The boost: the closest two-decimal pay to a 102% return on each bet, from the exact odds (tools/simulate-baccarat.mjs).
 * The Banker has no commission on the boost, so it pays 1.02 to 1.
 */
export const BOOST_RETURN = {
  player: 2.07, // pays 1.07:1
  banker: 2.02, // pays 1.02:1
  tie: 10.69, // pays 9.69:1
};
