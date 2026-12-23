// Fan-Tan: a heap of beads is raked away four at a time, and the 1 to 4 left at the end is the winning number. The heap is any size from LOW to HIGH,
// each equally likely, a span that holds the four numbers equally often. A bet is a kind and a number: the number and the kind say what each of the
// four results does (win, push or lose). Pure functions only (no DOM), shared by the game and tools/simulate-fantan.mjs.
export const LOW = 32;
export const HIGH = 55;
export const NUMBERS = [1, 2, 3, 4];

/** What each kind does, listed from your number going round 1, 2, 3, 4: 'W' wins, 'P' pushes (stake back), 'L' loses. */
export const KINDS = [
  { id: 'fan', name: 'Fan', roles: ['W', 'L', 'L', 'L'], tip: 'your number only' },
  { id: 'tan', name: 'Tan', roles: ['W', 'P', 'L', 'L'], tip: 'your number wins, the next pushes' },
  { id: 'kwok', name: 'Kwok', roles: ['W', 'W', 'L', 'L'], tip: 'your number and the next' },
  { id: 'nim', name: 'Nim', roles: ['W', 'P', 'L', 'P'], tip: 'your number wins, its neighbors push' },
  { id: 'three', name: 'Three', roles: ['W', 'W', 'L', 'W'], tip: 'every number but the one opposite' },
];

/** What a stake of 1 returns when the bet wins, the stake included: every bet returns exactly 96%. */
export const PAYS = { fan: 3.84, tan: 2.84, kwok: 1.92, nim: 1.84, three: 1.28 };
/** The player-favored table: every bet returns exactly 102%. */
export const BOOST_PAYS = { fan: 4.08, tan: 3.08, kwok: 2.04, nim: 2.08, three: 1.36 };

export const kindById = (id) => KINDS.find((k) => k.id === id);
/** 'W', 'P' or 'L' for a result, under a bet of this kind on this number. */
export const roleOf = (kind, number, result) => kindById(kind).roles[(result - number + 4) % 4];
/** The number a heap of this many beads ends on: 1 to 4. */
export const resultOf = (beads) => ((beads - 1) % 4) + 1;
/** A round: `pick(n)` gives a whole number from 0 to n - 1. */
export function play(pick) {
  const beads = LOW + pick(HIGH - LOW + 1);
  return { beads, result: resultOf(beads) };
}
/** Cents paid back for a stake in cents, the stake included. */
export function returnFor(stake, kind, number, round, pays = PAYS) {
  const role = roleOf(kind, number, round.result);
  return role === 'W' ? Math.round(stake * pays[kind]) : role === 'P' ? stake : 0;
}
