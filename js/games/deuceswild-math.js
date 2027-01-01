// Deuces Wild: every 2 is wild. Pure functions only (no DOM), shared by the game and tools/simulate-deuceswild.mjs, which solves every deal.
// A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13).
// basicStrategy() is the "simple strategy" for full-pay Deuces Wild that the Wizard of Odds publishes
// (https://wizardofodds.com/games/video-poker/strategy/deuces-wild/full-pay/simple/), written here in our own words.

/** The paying hands, best first. */
export const HANDS = ['NATURAL', 'DEUCES', 'WILD_ROYAL', 'FIVE', 'STRAIGHT_FLUSH', 'QUADS', 'FULL', 'FLUSH', 'STRAIGHT', 'TRIPS'];
export const HAND_NAME = {
  NATURAL: 'Natural royal flush', DEUCES: 'Four deuces', WILD_ROYAL: 'Wild royal flush', FIVE: 'Five of a kind', STRAIGHT_FLUSH: 'Straight flush',
  QUADS: 'Four of a kind', FULL: 'Full house', FLUSH: 'Flush', STRAIGHT: 'Straight', TRIPS: 'Three of a kind',
};

/** Pays per coin, the stake included, as a machine's pay table states them. NATURAL is the five-coin figure; see payFor(). */
export const FULL_PAY = { NATURAL: 800, DEUCES: 200, WILD_ROYAL: 25, FIVE: 15, STRAIGHT_FLUSH: 9, QUADS: 5, FULL: 3, FLUSH: 2, STRAIGHT: 2, TRIPS: 1 };
/** The player-favored table: full pay with five of a kind at 16 and a straight flush at 11. */
export const BOOST_PAYS = { ...FULL_PAY, FIVE: 16, STRAIGHT_FLUSH: 11 };
export const MAX_COINS = 5;
/** What a natural royal pays per coin on one to four coins: the five-coin bet is the only one that gets 800. */
export const SHORT_ROYAL = 250;

/** What `key` pays per coin when `coins` are bet. */
export const payFor = (pays, key, coins = MAX_COINS) => (!key ? 0 : key === 'NATURAL' && coins < MAX_COINS ? SHORT_ROYAL : pays[key]);

const rankOf = (c) => c % 13;
const suitOf = (c) => Math.floor(c / 13);
const T = 8; // the ten

// The runs of five ranks a straight can fill, as rank bit masks: A-2-3-4-5 up to 10-J-Q-K-A.
const WINDOWS = [(1 << 12) | 0b1111, ...Array.from({ length: 9 }, (_, i) => 0b11111 << i)];
const fits = (mask) => WINDOWS.some((w) => (mask & w) === mask);

/** The category of five ranks (with their wild deuces), `flush` saying whether the natural cards share a suit. */
function categoryOf(ranks, flush) {
  let d = 0, mask = 0, distinct = true;
  const n = new Array(13).fill(0);
  for (const r of ranks) {
    if (r === 0) { d++; continue; }
    if (n[r]++) distinct = false;
    mask |= 1 << r;
  }
  if (d === 4) return 'DEUCES';
  const most = Math.max(...n);
  const pairs = n.filter((x) => x === 2).length;
  const straight = distinct && fits(mask);
  const royal = distinct && (mask & 0b1111100000000) === mask;
  if (flush && royal) return d ? 'WILD_ROYAL' : 'NATURAL';
  if (most + d >= 5) return 'FIVE';
  if (flush && straight) return 'STRAIGHT_FLUSH';
  if (most + d >= 4) return 'QUADS';
  if ((d === 0 && most === 3 && pairs === 1) || (d === 1 && pairs === 2)) return 'FULL';
  if (flush) return 'FLUSH';
  if (straight) return 'STRAIGHT';
  if (most + d >= 3) return 'TRIPS';
  return null;
}

// Lookup tables so that all 2.6 million draws of a deal can be ranked in a few dozen milliseconds. Each rank has a key chosen so that the sum of
// five keys is different for every set of five ranks (tools/simulate-deuceswild.mjs checks that), and a second table serves flushes.
const KEY = [0, 1, 5, 22, 98, 453, 2031, 8698, 22854, 83661, 262349, 636345, 1479181];
const SIZE = 4 * KEY[12] + KEY[11] + 1;
const CARD_KEY = Int32Array.from({ length: 52 }, (_, c) => KEY[rankOf(c)]);
// a suit bit per card, a deuce counting as every suit: the natural cards share a suit exactly when all five bits overlap
const CARD_SUIT = Uint8Array.from({ length: 52 }, (_, c) => (rankOf(c) === 0 ? 15 : 1 << suitOf(c)));
let tables = null;
function lookup() {
  if (tables) return tables;
  const plain = new Uint8Array(SIZE), flushed = new Uint8Array(SIZE); // 0 = no pay, else 1 + index in HANDS
  const walk = (ranks, from) => {
    if (ranks.length === 5) {
      const k = ranks.reduce((s, r) => s + KEY[r], 0);
      const a = categoryOf(ranks, false);
      const distinct = new Set(ranks.filter((r) => r)).size === ranks.filter((r) => r).length;
      const b = distinct ? categoryOf(ranks, true) : a;
      plain[k] = a ? HANDS.indexOf(a) + 1 : 0;
      flushed[k] = b ? HANDS.indexOf(b) + 1 : 0;
      return;
    }
    for (let r = from; r < 13; r++) if (ranks.filter((x) => x === r).length < 4) walk([...ranks, r], r);
  };
  walk([], 0);
  tables = { plain, flushed };
  return tables;
}

/** The paying hand five cards make (a key of the pay table), or null. */
export function classify(hand) {
  const { plain, flushed } = lookup();
  let k = 0, s = 15;
  for (const c of hand) { k += CARD_KEY[c]; s &= CARD_SUIT[c]; }
  const v = (s ? flushed : plain)[k];
  return v ? HANDS[v - 1] : null;
}

const heldBy = (mask) => [0, 1, 2, 3, 4].filter((i) => (mask >> i) & 1);
export const maskOf = (held) => held.reduce((m, h, i) => (h ? m | (1 << i) : m), 0);

/**
 * The exact value of each of the 32 holds (bit i holds card i): the average pay per coin over every possible draw from the 47 unseen cards.
 */
export function analyze(hand, pays = BOOST_PAYS, coins = MAX_COINS) {
  const { plain, flushed } = lookup();
  const value = [0, ...HANDS.map((k) => payFor(pays, k, coins))];
  const rest = [];
  for (let c = 0; c < 52; c++) if (!hand.includes(c)) rest.push(c);
  const keys = Int32Array.from(rest, (c) => CARD_KEY[c]);
  const suits = Uint8Array.from(rest, (c) => CARD_SUIT[c]);
  const ev = new Float64Array(32);
  let sum = 0, count = 0;
  const draw = (from, left, k, s) => {
    if (left === 1) {
      for (let i = from; i < 47; i++) sum += value[(s & suits[i] ? flushed : plain)[k + keys[i]]];
      count += 47 - from;
      return;
    }
    for (let i = from; i <= 47 - left; i++) draw(i + 1, left - 1, k + keys[i], s & suits[i]);
  };
  for (let mask = 0; mask < 32; mask++) {
    let k = 0, s = 15;
    for (const i of heldBy(mask)) { k += CARD_KEY[hand[i]]; s &= CARD_SUIT[hand[i]]; }
    const left = 5 - heldBy(mask).length;
    sum = 0;
    count = 0;
    if (left === 0) { sum = value[(s ? flushed : plain)[k]]; count = 1; } else draw(0, left, k, s);
    ev[mask] = sum / count;
  }
  return ev;
}

/** The best hold of an analysis: { mask, ev }. Of holds worth the same, the one keeping the fewest cards. */
export function bestHold(ev) {
  let mask = 0;
  for (let m = 1; m < 32; m++) {
    const d = ev[m] - ev[mask];
    if (d > 1e-9 || (d > -1e-9 && heldBy(m).length < heldBy(mask).length)) mask = m;
  }
  return { mask, ev: ev[mask] };
}

/** The basic strategy, by the number of deuces dealt: each list is read from the top, and the first line that fits is the play. */
export const STRATEGY = [
  {
    deuces: 4,
    rules: [['d4', 'Hold the four deuces.']],
  },
  {
    deuces: 3,
    rules: [
      ['d3royal', 'A wild royal flush already made: hold all five.'],
      ['d3', 'Otherwise hold only the three deuces.'],
    ],
  },
  {
    deuces: 2,
    rules: [
      ['d2made', 'Four of a kind or better already made: hold it.'],
      ['d2royal', 'Four to a royal flush.'],
      ['d2sf', 'Four to a straight flush, with two suited cards in a row, 6-7 or higher.'],
      ['d2', 'Otherwise hold only the two deuces.'],
    ],
  },
  {
    deuces: 1,
    rules: [
      ['d1made', 'Four of a kind or better already made: hold it.'],
      ['d1royal', 'Four to a royal flush.'],
      ['d1full', 'A full house.'],
      ['d1sf3', 'Four to a straight flush, with three suited cards in a row, 5-6-7 or higher.'],
      ['d1small', 'Three of a kind, a straight or a flush.'],
      ['d1sf', 'Any other four to a straight flush.'],
      ['d1royal3', 'Three to a royal flush.'],
      ['d1sf2', 'Three to a straight flush, with two suited cards in a row, 6-7 or higher.'],
      ['d1', 'Otherwise hold only the deuce.'],
    ],
  },
  {
    deuces: 0,
    rules: [
      ['d0royal', 'Four or five to a royal flush (break a made hand for it).'],
      ['d0made', 'Three of a kind or better already made: hold it.'],
      ['d0sf4', 'Four to a straight flush.'],
      ['d0royal3', 'Three to a royal flush.'],
      ['d0pair', 'One pair (with two pair, hold just one of them).'],
      ['d0flush', 'Four to a flush.'],
      ['d0outside', 'Four to an open-ended straight, 4-5-6-7 to 10-J-Q-K.'],
      ['d0sf3', 'Three to a straight flush.'],
      ['d0inside', 'Four to an inside straight (not A-3-4-5).'],
      ['d0royal2', 'Two to a royal flush, Jack or Queen high.'],
      ['d0', 'Otherwise throw all five away.'],
    ],
  },
];
export const RULE_TEXT = Object.fromEntries(STRATEGY.flatMap((g) => g.rules));

// every choice of `size` of the positions in `from`
const choose = (from, size) => (size === 0 ? [[]] : from.flatMap((x, i) => choose(from.slice(i + 1), size - 1).map((r) => [x, ...r])));

/**
 * The basic-strategy play for a dealt hand: { rule, masks }. `masks` are all the holds that fit the winning line (two pairs give two), and
 * `rule` is its key in RULE_TEXT.
 */
export function basicStrategy(hand) {
  const all = [0, 1, 2, 3, 4];
  const deuces = all.filter((i) => rankOf(hand[i]) === 0);
  const nat = all.filter((i) => rankOf(hand[i]) !== 0);
  const d = deuces.length;
  const toMask = (ix) => ix.reduce((m, i) => m | (1 << i), 0);
  const found = (rule, sets) => ({ rule, masks: [...new Set(sets.map(toMask))] });
  const key = classify(hand);
  const ranks = (ix) => ix.map((i) => rankOf(hand[i]));
  const distinct = (ix) => new Set(ranks(ix)).size === ix.length;
  const suited = (ix) => ix.every((i) => suitOf(hand[i]) === suitOf(hand[ix[0]]));
  const rankMask = (ix) => ranks(ix).reduce((m, r) => m | (1 << r), 0);
  const inRow = (ix) => { const r = ranks(ix).sort((a, b) => a - b); return r.every((x, i) => !i || x === r[i - 1] + 1); };
  const groups = () => [...new Set(ranks(nat))].map((r) => nat.filter((i) => rankOf(hand[i]) === r)).sort((a, b) => b.length - a.length);
  // the cards that make the dealt hand: the matched ones (and the deuces) for four or three of a kind, all five otherwise
  const making = () => (key === 'QUADS' || key === 'TRIPS' ? [[...deuces, ...groups()[0]]] : [all]);
  // `size` natural cards of one suit with different ranks that pass `test`; the deuces are always held with them
  const draws = (size, test) => choose(nat, size).filter((ix) => suited(ix) && distinct(ix) && test(ix)).map((ix) => [...deuces, ...ix]);
  const royals = (size) => draws(size, (ix) => ranks(ix).every((r) => r >= T));
  const sfDraws = (size) => draws(size, (ix) => fits(rankMask(ix)));
  const runs = (size, low) => draws(size, (ix) => inRow(ix) && Math.min(...ranks(ix)) >= low);

  const lines = [];
  const add = (rule, sets) => lines.push([rule, sets]);
  const bigMade = ['WILD_ROYAL', 'FIVE', 'STRAIGHT_FLUSH', 'QUADS'].includes(key) ? making() : [];
  if (d === 4) add('d4', [deuces]);
  else if (d === 3) {
    add('d3royal', key === 'WILD_ROYAL' ? [all] : []);
    add('d3', [deuces]);
  } else if (d === 2) {
    add('d2made', bigMade);
    add('d2royal', royals(2));
    add('d2sf', runs(2, 4)); // 4 is the six
    add('d2', [deuces]);
  } else if (d === 1) {
    add('d1made', bigMade);
    add('d1royal', royals(3));
    add('d1full', key === 'FULL' ? [all] : []);
    add('d1sf3', runs(3, 3)); // 3 is the five
    add('d1small', ['TRIPS', 'STRAIGHT', 'FLUSH'].includes(key) ? making() : []);
    add('d1sf', sfDraws(3));
    add('d1royal3', royals(2));
    add('d1sf2', runs(2, 4));
    add('d1', [deuces]);
  } else {
    add('d0royal', key === 'NATURAL' ? [all] : royals(4));
    add('d0made', key ? making() : []);
    add('d0sf4', sfDraws(4));
    add('d0royal3', royals(3));
    add('d0pair', groups().filter((g) => g.length === 2));
    add('d0flush', choose(all, 4).filter(suited));
    add('d0outside', choose(all, 4).filter((ix) => distinct(ix) && inRow(ix) && Math.min(...ranks(ix)) >= 2 && Math.max(...ranks(ix)) <= 11));
    add('d0sf3', sfDraws(3));
    add('d0inside', choose(all, 4).filter((ix) => distinct(ix) && fits(rankMask(ix)) && rankMask(ix) !== ((1 << 12) | 0b1110)));
    add('d0royal2', royals(2).filter((ix) => [9, 10].includes(Math.max(...ranks(ix))))); // jack or queen high
    add('d0', [[]]);
  }
  const [rule, sets] = lines.find(([, s]) => s.length);
  return found(rule, sets);
}

/**
 * Judges a hold against basic strategy, with the exact values from analyze():
 * 'basic' follows it, 'better' differs and is worth at least as much as the best hold, 'mistake' differs and costs something.
 */
export function judge(hand, mask, ev) {
  const basic = basicStrategy(hand);
  const best = bestHold(ev);
  const verdict = basic.masks.includes(mask) ? 'basic' : ev[mask] >= best.ev - 1e-9 ? 'better' : 'mistake';
  return { verdict, rule: basic.rule, masks: basic.masks, basicMask: basic.masks[0], best, cost: Math.max(0, best.ev - ev[mask]) };
}

/** The cards that take part in the paying hand, so the screen can light them. */
export function winningCards(hand, key) {
  if (!key) return [];
  if (key !== 'QUADS' && key !== 'TRIPS' && key !== 'DEUCES') return [0, 1, 2, 3, 4];
  const n = {};
  for (const c of hand) if (rankOf(c)) n[rankOf(c)] = (n[rankOf(c)] || 0) + 1;
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return [0, 1, 2, 3, 4].filter((i) => rankOf(hand[i]) === 0 || (key !== 'DEUCES' && top && rankOf(hand[i]) === Number(top[0])));
}

/** The final hand: the held cards stay in their places and the others are replaced, in order, by `next` (the deck after the deal). */
export const drawHand = (hand, held, next) => { let k = 0; return hand.map((c, i) => (held[i] ? c : next[k++])); };

/** Cents paid back for `coins` coins of `coinValue` cents on a final hand, the stake included. */
export const returnFor = (coinValue, coins, key, pays = BOOST_PAYS) => coinValue * coins * payFor(pays, key, coins);
