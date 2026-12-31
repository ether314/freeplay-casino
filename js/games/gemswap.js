// Gem Swap: a free-play match-three puzzle. Swap two neighbouring gems; three or more in a row or column clear, the gems above
// fall, and any new matches cascade for more points. Free play: nothing is staked or paid, and rounds are not counted in Your
// numbers. The rules are in swap-rules.js and their checks are in tools/check-swap.mjs.
import { h, onSpace, sleepHere } from '../ui.js';
import { sfx } from '../audio.js';
import { resultGlow } from '../fx.js';
import { randInt } from '../rng.js';
import { ROWS, COLS, makeBoard, validSwaps, isValidSwap, resolve, swapped, adjacent, pointsFor } from './swap-rules.js';

const GEMS = ['cherry', 'lemon', 'grape', 'bell', 'diamond'];
const BEST_KEY = 'freeplay.gemswap.best';
const rand = (n) => randInt(n);

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};
const writeBest = (n) => {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* not saved: fine */
  }
};

export function mount(root, ctx) {
  let board = makeBoard(rand);
  let sel = null; // the selected cell, or null
  let busy = false;
  let score = 0;
  let best = readBest();
  let moves = 0;
  let hintCells = [];
  let hintTimer = 0;
  let alive = true;
  const offSpace = onSpace(() => hint());

  const cells = Array.from({ length: ROWS * COLS }, (_, i) => {
    const img = h('img', { class: 'gw-gem', alt: '', draggable: 'false' });
    const btn = h('button', { class: 'gw-cell', type: 'button', 'aria-label': `Gem ${i + 1}`, onclick: () => tap(i) }, img);
    return { btn, img };
  });
  const grid = h('div', { class: 'gw-grid', role: 'grid', 'aria-label': 'Gem board' }, cells.map((c) => c.btn));
  const scoreEl = h('span', { class: 'gs-score', text: '0' });
  const bestEl = h('span', { class: 'gs-best', text: 'Best ' + best });
  const movesEl = h('span', { class: 'gs-best', text: 'Swaps 0' });
  const message = h('div', { class: 'dice-message', text: 'Tap a gem, then tap a neighbor to swap them.' });
  const hintBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Hint', onclick: () => hint() });
  const newBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'New board', onclick: () => newBoard() });

  function paint() {
    board.forEach((k, i) => {
      const { btn, img } = cells[i];
      const src = `assets/symbols/${GEMS[k]}.svg`;
      if (img.getAttribute('src') !== src) img.src = src;
      btn.classList.toggle('sel', sel === i);
      btn.classList.toggle('hint', hintCells.includes(i));
      btn.disabled = busy;
    });
    newBtn.disabled = busy;
    hintBtn.disabled = busy;
  }

  function nudge(i) {
    const btn = cells[i].btn;
    btn.classList.remove('nope');
    void btn.offsetWidth; // restart the animation
    btn.classList.add('nope');
  }

  function tap(i) {
    if (busy || !ctx.ensureNoBreak()) return;
    if (sel === null) {
      sel = i;
      sfx('click');
    } else if (sel === i) {
      sel = null;
    } else if (adjacent(sel, i)) {
      const a = sel;
      sel = null;
      trySwap(a, i);
      return;
    } else {
      sel = i;
      sfx('click');
    }
    paint();
  }

  async function trySwap(a, c) {
    hintCells = [];
    if (!isValidSwap(board, a, c)) {
      nudge(a);
      nudge(c);
      sfx('bust');
      message.className = 'dice-message lose';
      message.textContent = 'That swap makes no match. Try another.';
      paint();
      return;
    }
    busy = true;
    board = swapped(board, a, c);
    moves++;
    movesEl.textContent = `Swaps ${moves}`;
    paint();
    await sleepHere(160, () => alive); // a left screen never resumes this cascade

    // The rules settle the whole cascade first; the steps are then shown in turn, exactly as computed.
    const { board: final, steps } = resolve(board, rand);
    for (const step of steps) {
      step.cells.forEach((i) => cells[i].btn.classList.add('pop'));
      const gained = pointsFor(step.cells, step.cascade);
      score += gained;
      scoreEl.textContent = String(score);
      sfx(step.cascade > 1 ? 'chime' : 'coin');
      resultGlow(root, gained, 1); // a match is a win: the view glows as it pays (one line, games lane)
      message.className = 'dice-message win';
      message.textContent = step.cascade > 1 ? `Cascade ${step.cascade}! +${gained}` : `+${gained}`;
      await sleepHere(260, () => alive); // a left screen never resumes this cascade
      board = step.after;
      paint();
      await sleepHere(140, () => alive); // a left screen never resumes this cascade
    }
    board = final;
    cells.forEach((c) => c.btn.classList.remove('pop'));
    if (score > best) {
      best = score;
      writeBest(best);
      bestEl.textContent = 'Best ' + best;
    }
    if (validSwaps(board).length === 0) {
      message.className = 'dice-message';
      message.textContent = 'No moves left. Reshuffling.';
      await sleepHere(600, () => alive); // a left screen never resumes this cascade
      if (!alive) return;
      board = makeBoard(rand);
    }
    busy = false;
    paint();
  }

  function hint() {
    if (busy || !ctx.ensureNoBreak()) return;
    const options = validSwaps(board);
    if (options.length === 0) return;
    const [a, c] = options[randInt(options.length)];
    hintCells = [a, c];
    message.className = 'dice-message';
    message.textContent = 'Try the two gems glowing.';
    paint();
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      hintCells = [];
      paint();
    }, 1600);
  }

  function newBoard() {
    if (busy || !ctx.ensureNoBreak()) return;
    board = makeBoard(rand);
    sel = null;
    score = 0;
    moves = 0;
    hintCells = [];
    scoreEl.textContent = '0';
    movesEl.textContent = 'Swaps 0';
    message.className = 'dice-message';
    message.textContent = 'A fresh board. Tap a gem, then a neighbor.';
    paint();
  }

  root.append(
    h(
      'section',
      { class: 'game gemswap' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Gem Swap' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'SCORE' }), scoreEl), h('div', { class: 'gs-stat gs-stat-right' }, bestEl, movesEl)),
      h('div', { class: 'gw-board' }, grid),
      message,
      h('div', { class: 'gs-actions' }, hintBtn, newBtn),
      h('p', { class: 'hint', text: 'Tap a gem, then a neighbor to swap them. Three or more in a line clear, the gems fall, and a new line of matches scores more. Nothing here uses tokens or pays out.' }),
    ),
  );
  paint();
  return {
    unmount() {
      alive = false;
      offSpace();
      clearTimeout(hintTimer);
    },
  };
}
