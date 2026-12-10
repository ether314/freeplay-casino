// Bridge Hands: five cards are dealt from a 52-card deck (C(52,5) = 2,598,960 equally likely hands). Only the suits matter: the shape is how the five cards split among the four suits, from
// the longest suit down: 2-2-1-0, 2-1-1-1, 3-1-1-0, 3-2-0-0, 4-1-0-0 or 5-0-0-0 (a flush). The shape pays: 949,104 / 685,464 / 580,008 / 267,696 / 111,540 / 5,148 hands. Pays are multiples
// of the stake (stake back inside), exact over all hands (tools/simulate-bridgehands.mjs). Pure functions only, so the simulator runs the same code as the game.
export const HAND = 5;
export const HANDS = 2598960;
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
/** The six shapes, commonest first. */
export const SHAPES = ['2-2-1-0', '2-1-1-1', '3-1-1-0', '3-2-0-0', '4-1-0-0', '5-0-0-0'];

/** Hands by shape (SHAPES order), counted in tools/simulate-bridgehands.mjs. */
export const COUNTS = [949104, 685464, 580008, 267696, 111540, 5148];
/** Pay (a multiple of the stake) by shape. 96.0000%: 949,104 x 0.5 + 685,464 x 0.7 + 580,008 x 0.8 + 267,696 x 1 + 111,540 x 2.6 + 5,148 x 100.8 = 2,495,001.6 = 0.96 x 2,598,960. */
export const PAYS = [0.5, 0.7, 0.8, 1, 2.6, 100.8];
/** The Boost: 2-2-1-0 pays 0.53x, 3-2-0-0 1.05x, 4-1-0-0 2.81x and a 5-0-0-0 flush 118.41x, for a 102.0000% return (949,104 x 0.03 + 267,696 x 0.05 + 111,540 x 0.21 + 5,148 x 17.61 = 155,937.6 more). */
export const BOOST_PAYS = [0.53, 0.7, 0.8, 1.05, 2.81, 118.41];
/** The Wild table: the same 96% return, but 2-2-1-0 (949,104 hands in 2,598,960) pays nothing and the money moves to the other shapes. */
export const WILD_PAYS = [0, 0.8, 1, 1.5, 4, 100.8];
/** The Boost's Wild table: the same +0.03, +0.05, +0.21 and +17.61 on 2-2-1-0, 3-2-0-0, 4-1-0-0 and 5-0-0-0, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0.03, 0.8, 1, 1.55, 4.21, 118.41];

/** A card is a number 0 to 51: suit = floor(card / 13), rank = card % 13. */
export const suitOf = (card) => Math.floor(card / 13);
export const rankOf = (card) => card % 13;
/** The suit counts of a hand (an array of 5 cards) in the order of SUITS. */
export const suitCounts = (hand) => { const n = [0, 0, 0, 0]; for (const c of hand) n[suitOf(c)]++; return n; };
/** The shape of a hand as text, e.g. '3-1-1-0', and its index in SHAPES. */
export const shapeOf = (hand) => suitCounts(hand).sort((a, b) => b - a).join('-');
export const shapeIndex = (hand) => SHAPES.indexOf(shapeOf(hand));

/** Units returned for a stake in units (whole ₿) and a hand. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, hand, pays = PAYS) => Math.round(stake * pays[shapeIndex(hand)]);
