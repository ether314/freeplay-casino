// Edge Walk: a counter starts at 0 and moves on each fair flip, until it reaches +2 or -4. Pick the edge it reaches first. The walk
// is decided when it starts and shown one flip at a time. The chances are 2/3 and 1/3 (tools/simulate-edgewalk.mjs), and both picks
// pay exactly 96% on the base.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { winBanner } from '../fx.js';
import { coinFountain } from '../fx-fountain.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { UP_EDGE, DOWN_EDGE, PICKS, MULTIPLES, walk, returnFor } from './edgewalk-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const STEP_MS = 260;
// Track cells are sized inline, because the cell styles in css/ belong to the other lanes.
const CELL = 'width:44px;min-width:0;height:48px;padding:0 8px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:18px;font-weight:700;background:#2a2740;color:#b9b4d8;box-shadow:inset 0 0 0 2px #433e66;';
const EDGE = CELL + 'background:#3b2f10;color:#ffd76a;box-shadow:inset 0 0 0 2px #e0a92a;';
const HERE = CELL + 'background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const label = (p) => (p > 0 ? `+${p}` : `${p}`);
const LABEL = { up: `Reach +${UP_EDGE} first`, down: `Reach ${DOWN_EDGE} first` };

/** The base game: each pick returns exactly 96%. */
export function mount(root, ctx) {
  return mountEdgeWalk(root, ctx, {
    multiples: MULTIPLES,
    title: 'Edge Walk',
    subtitle: 'Walk from 0 · reach an edge first · 96% return',
    note: `The counter starts at 0 and moves one step on each fair flip: up on heads, down on tails. The walk ends at the first edge it reaches, +${UP_EDGE} or ${DOWN_EDGE}. Pick the edge it reaches first. Reaching +${UP_EDGE} first has chance 2 in 3 and pays 1.44 times the stake; reaching ${DOWN_EDGE} first has chance 1 in 3 and pays 2.88 times. Both return exactly 96%.`,
  });
}

/** Shared by Edge Walk (96%) and its player-favored variant: the same walk, with the pays from `multiples`. */
export function mountEdgeWalk(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = null;
  const offSpace = onSpace(() => walkNow());

  const cells = [];
  for (let p = DOWN_EDGE; p <= UP_EDGE; p++) {
    cells.push({ p, el: h('div', { class: 'ew-cell', style: p === UP_EDGE || p === DOWN_EDGE ? EDGE : CELL, text: label(p), 'aria-label': `Position ${label(p)}` }) });
  }
  const track = h('div', { class: 'ew-track', style: 'display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;margin:14px 0' }, cells.map((c) => c.el));
  const flipText = h('div', { class: 'muted small', style: 'text-align:center', text: 'Start at 0' });
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost ew-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': LABEL[k], text: `${LABEL[k]} · returns ${multiples[k]}×`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick the edge the walk reaches first, set your stake, then walk.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const walkBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Walk', disabled: true, onclick: () => walkNow() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(k) {
    if (busy) return;
    pick = k;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(PICKS[i] === k));
      b.classList.toggle('btn-primary', PICKS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${LABEL[k]} chosen. Set your stake, then walk.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    walkBtn.disabled = busy || bet < MIN_BET || pick === null;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  function mark(p) {
    for (const c of cells) {
      if (c.p === p) c.el.setAttribute('style', HERE);
      else c.el.setAttribute('style', c.p === UP_EDGE || c.p === DOWN_EDGE ? EDGE : CELL);
    }
  }

  async function walkNow() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick === null) return toast('Pick an edge first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Walking…';
    mark(0);
    flipText.textContent = 'Start at 0';

    // The whole walk is decided now and shown one flip at a time.
    const { steps, end } = walk(randInt);
    let pos = 0;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, end, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (const step of steps) {
      pos += step;
      if (!reducedMotion()) sfx('tick');
      mark(pos);
      flipText.textContent = `${step > 0 ? 'Heads' : 'Tails'}: now at ${label(pos)}`;
      await sleepHere(reducedMotion() ? 60 : STEP_MS, () => !dead);
    }

    const won = ret > 0;
    if (dead) return;
    owed.pay();
    const edge = end === UP_EDGE ? `+${UP_EDGE}` : `${DOWN_EDGE}`;
    const label0 = `Reached ${edge} after ${steps.length} flips`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label0}. Not this time.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label0}, as you picked. You win ${fmt(ret - stake)}.`;
      // the fountain rises under the result line and the balance, as Let It Ride's does; its coins never paint over the text
      coinFountain([message, document.querySelector('.bal-num')?.closest('.pill')], { count: 80, ms: 5200 });
      if (ret >= 10 * stake) winBanner('EDGE WALK', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  mark(0);
  paint();
  root.append(
    h(
      'section',
      { class: 'game edgewalk' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ew-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      track,
      flipText,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), walkBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
