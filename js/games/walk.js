// Random Walk: three fair steps of +1 or -1. Pick where the walk ends. Ending at -1 or +1 pays 1.56 to 1; ending at -3 or +3
// pays 6.68 to 1. Each pick returns 96.00%, exact (tools/simulate-walk.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { STEPS, PICKS, PAY, endOf, returnFor } from './walk-math.js';

const CHIPS = [100, 500, 1000, 5000];
const STEP_MS = 500;
// Step tiles are sized inline, because the tile styles in css/ belong to the other lanes.
const TILE = 'width:64px;height:64px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;';
const UP = TILE + 'background:#fffdf6;color:#1a6b3a;box-shadow:inset 0 0 0 2px #cdbb8a,0 8px 16px rgba(0,0,0,.4);';
const DOWN = TILE + 'background:#fffdf6;color:#b3261e;box-shadow:inset 0 0 0 2px #cdbb8a,0 8px 16px rgba(0,0,0,.4);';
const BLANK = TILE + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** A signed position as text: +1, -3, and so on. */
const signed = (x) => (x > 0 ? `+${x}` : `${x}`);

/** The base game: an end at ±1 pays 1.56 to 1, at ±3 6.68 to 1; a 96% return on every pick. */
export function mount(root, ctx) {
  return mountWalk(root, ctx, {
    pay: PAY,
    title: 'Random Walk',
    subtitle: 'Three steps · 96% return',
    note: 'Three fair steps, each +1 or -1 on a number line. Pick where the walk ends: -1 or +1 (three chances in eight) pays 1.56 to 1 on your stake, with the stake back; -3 or +3 (one chance in eight) pays 6.68 to 1. Any other end loses. Each pick returns 96.00% on average.',
  });
}

/** Shared by Random Walk (96%) and its player-favored variant: same steps and rule, different pays and labels. */
export function mountWalk(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let pick = 0; // 0 = no end chosen yet
  const offSpace = onSpace(() => walk());

  const tiles = Array.from({ length: STEPS }, () => h('div', { class: 'wk-step', style: BLANK, text: '?' }));
  const endEl = h('div', { class: 'wk-end muted', text: 'Ends at ?' });
  const pickBtns = PICKS.map((p) => h('button', { class: 'btn btn-ghost wk-pick', 'aria-label': `Walk ends at ${signed(p)}`, 'aria-pressed': 'false', text: signed(p), onclick: () => choose(p) }));
  const message = h('div', { class: 'dice-message', text: 'Pick where the walk ends, set your stake, then walk.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const walkBtn = h('button', { class: 'btn btn-primary big', text: 'Walk', disabled: true, onclick: () => walk() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(p) {
    if (busy) return;
    pick = p;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(PICKS[i] === p));
      b.classList.toggle('btn-primary', PICKS[i] === p);
    });
    message.className = 'dice-message';
    message.textContent = `Ends at ${signed(p)} chosen. Set your stake, then walk.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    walkBtn.disabled = busy || bet < MIN_BET || pick === 0;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function walk() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick === 0) return toast('Pick where the walk ends first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Walking…';
    endEl.textContent = 'Ends at ?';
    tiles.forEach((t) => {
      t.setAttribute('style', BLANK);
      t.textContent = '?';
    });
    const steps = Array.from({ length: STEPS }, () => randInt(2) === 1); // true = +1
    const end = endOf(steps);
    const won = end === chosen;
    const ret = returnFor(stake, won, pay, chosen);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < STEPS; i++) {
      if (!reducedMotion()) await sleepHere(STEP_MS / 2, () => !dead);
      if (dead) return;
      tiles[i].setAttribute('style', steps[i] ? UP : DOWN);
      tiles[i].textContent = steps[i] ? '+1' : '-1';
      sfx('flip');
    }
    endEl.textContent = `Ends at ${signed(end)}`;
    owed.pay();
    const path = steps.map((s) => (s ? '+1' : '-1')).join(', ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${path}. Ends at ${signed(end)}, not ${signed(chosen)}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${path}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${path}. Ends at ${signed(end)}! You win ${fmt(ret - stake)}.`;
      coinShower(60);
      if (ret >= 10 * stake) winBanner('RANDOM WALK', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game walk' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      // one board: as three loose rows each got its own dark backing, stacked with notched edges
      h('div', { class: 'wk-board' },
        h('div', { class: 'wk-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
        h('div', { class: 'wk-steps', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin:14px 0' }, tiles),
        h('div', { style: 'text-align:center' }, endEl)),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Ends at -1 or +1 · ${pay[1]}:1` }), h('span', { class: 'ck-pay', text: `Ends at -3 or +3 · ${pay[3]}:1` }), h('span', { class: 'ck-pay', text: 'Any other end · lose' })),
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
