// Scratch Card: buy a card, then scratch the foil off a 3×3 grid. Three of a kind anywhere on the grid wins.
// The prize tier is drawn when you buy, so scratching only reveals a result that was already decided.
// Tier weights are out of 1000 and the prizes add up to a 96% return: 0.707×0 + 0.180×1.5 + 0.080×3 + 0.030×10 + 0.003×50 = 0.96.
import { h, s, fmt, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt, shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TIERS, tierFor } from './scratch-math.js';
import { owedRound } from './owed.js';

const SYMBOLS = ['star', 'bell', 'seven', 'diamond', 'crown', 'coin'];
const CHIPS = [100, 500, 1000, 5000];


/** Fills `n` cells from the symbol indices allowed, never using one more than twice. */
function fill(allowed, n) {
  const pool = [];
  for (const sym of allowed) pool.push(sym, sym);
  shuffle(pool);
  if (pool.length < n) throw new Error('not enough symbols');
  return pool.slice(0, n);
}

/** Builds the 9 symbol indices (0..5) for a tier. Losing grids never hold three of a kind; winning grids hold exactly three of the tier's symbol. */
export function buildGrid(tier, tiers = TIERS) {
  const all = SYMBOLS.map((_, i) => i);
  if (tiers[tier].mult === 0) {
    return shuffle(fill(all, 9));
  }
  const winner = SYMBOLS.indexOf(tiers[tier].symbol);
  const others = all.filter((i) => i !== winner);
  const cells = [winner, winner, winner, ...fill(others, 6)];
  return shuffle(cells);
}

/** The base game: three of a kind pays 1.5×, 3×, 10× or 50×, a 96% return. */
export function mount(root, ctx) {
  return mountScratch(root, ctx, {
    tiers: TIERS,
    title: 'Scratch Card',
    subtitle: 'Three of a kind wins · 96% return',
    note: 'Drag across the foil to scratch. The prize is set when you buy, so scratching only reveals it. Three of a kind pays 1.5×, 3×, 10× or 50×. The return is 96% on average.',
  });
}

/** Shared by Scratch Card (96%) and its player-favored variant: same cards and grid rules, different prize table and labels. */
export function mountScratch(root, ctx, { tiers, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let card = null; // { tier, grid, stake, revealed: Set }
  let busy = false;
  const owed = owedRound();
  const offSpace = onSpace(() => (card && !card.done ? revealAll() : buy()));

  let drag = false; // true while the pointer is held down, so sweeping across cells scratches them
  const cells = [];
  const grid = h('div', { class: 'sc-grid' });
  for (let i = 0; i < 9; i++) {
    const foil = h('div', { class: 'sc-foil', 'aria-label': 'Scratch to reveal' });
    const cell = h('div', { class: 'sc-cell' }, h('div', { class: 'sc-symbol' }), foil);
    cell.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      scratch(i);
      drag = true;
    });
    cell.addEventListener('pointerenter', () => drag && scratch(i));
    cells.push({ cell, foil, symbol: cell.firstChild });
    grid.append(cell);
  }
  const onUp = () => (drag = false);
  document.addEventListener('pointerup', onUp);

  const message = h('div', { class: 'dice-message', text: 'Buy a card and start scratching.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const buyBtn = h('button', { class: 'btn btn-primary big', text: 'Buy card', onclick: () => buy() });
  const revealBtn = h('button', { class: 'btn btn-ghost', text: 'Reveal all', onclick: () => revealAll() });
  revealBtn.hidden = true;
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy || (card && !card.done)) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const live = card && !card.done;
    buyBtn.hidden = !!live;
    revealBtn.hidden = !live;
    buyBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = !!live || bet === 0;
    halfBtn.disabled = !!live || bet < MIN_BET * 2;
    dblBtn.disabled = !!live || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !!live));
    grid.classList.toggle('live', !!live);
  }

  function buy() {
    if (busy || (card && !card.done)) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    const tier = tierFor(randInt(1000), tiers);
    card = { tier, grid: buildGrid(tier, tiers), stake: bet, revealed: new Set(), done: false };
    // the card is decided now: leaving before the foil is off pays it, as scratching it would
    const ret = tiers[tier].mult ? Math.floor(bet * tiers[tier].mult) : 0;
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    cells.forEach((c, i) => {
      c.foil.classList.remove('gone');
      c.cell.classList.remove('win', 'win-cell');
      c.symbol.replaceChildren(symImg(card.grid[i]));
    });
    message.className = 'dice-message';
    message.textContent = 'Scratch the foil to see your card.';
    paint();
  }

  function symImg(idx) {
    return h('img', { class: 'sym', src: `assets/symbols/${SYMBOLS[idx]}.svg`, alt: '', draggable: 'false' });
  }

  function scratch(i) {
    if (!card || card.done || card.revealed.has(i)) return;
    card.revealed.add(i);
    const { foil } = cells[i];
    foil.classList.add('gone');
    sfx('scratch');
    if (card.revealed.size === 9) finish();
  }

  function revealAll() {
    if (!card || card.done) return;
    for (let i = 0; i < 9; i++) scratch(i);
  }

  function finish() {
    if (!card || card.done) return;
    card.done = true;
    const { tier, stake } = card;
    const prize = tiers[tier];
    const ret = prize.mult ? Math.floor(stake * prize.mult) : 0;
    owed.pay();
    resultGlow(root, ret, stake);
    if (prize.mult) {
      cells.forEach((c, i) => {
        if (card.grid.filter((g) => g === card.grid[i]).length === 3) c.cell.classList.add('win-cell');
      });
      if (isQuietWin(ret, stake)) {
        sfx('click');
        message.className = 'dice-message';
        message.textContent = `Three ${SYMBOLS[SYMBOLS.indexOf(prize.symbol)]}s! ${quietLine(ret, stake)}.`;
      } else {
        sfx('cashout');
        message.className = 'dice-message win';
        message.textContent = `Three ${prize.symbol}s! You win ${fmt(ret - stake)}.`;
        if (ret >= stake * 10) {
          coinShower(70);
          if (ret >= 10 * stake) winBanner('SCRATCH WIN', ret - stake);
        }
      }
    } else {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No three of a kind. Better luck on the next card.';
    }
    paint();
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game scratch' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'sc-screen' }, grid, message),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), buyBtn, revealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      offSpace();
      owed.close();
      document.removeEventListener('pointerup', onUp);
    },
  };
}
