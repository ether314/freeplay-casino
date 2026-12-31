// Five Faces: choose five faces of a die, roll one die. One of your five faces pays 0.15:1; anything else loses. Return 95.83%, exact
// over all choices and rolls (tools/simulate-fivefaces.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, inFive, returnFor } from './fivefaces-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: Five Faces at 96%. */
export function mount(root, ctx) {
  return mountFiveFaces(root, ctx, {
    pay: PAY,
    title: 'Five Faces',
    subtitle: 'One die · 95.83% return',
    note: 'Choose five faces of one die, then roll. If one of your five comes up (5 in 6) it pays 0.15 to 1 on your stake, with the stake back. The face you left out loses. The return is 95.83% on average.',
  });
}

/** Shared by Five Faces (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountFiveFaces(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let picks = [1, 2, 3, 4, 5];
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const dieEl = h('div', { class: 'ck-die', text: FACES[0] });
  const faceBtns = [1, 2, 3, 4, 5, 6].map((n) => h('button', { class: 'ck-num' + (picks.includes(n) ? ' on' : ''), 'aria-pressed': String(picks.includes(n)), 'aria-label': `Face ${n}`, text: FACES[n - 1], onclick: () => toggle(n) }));
  const message = h('div', { class: 'dice-message', text: 'Choose five faces, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function toggle(n) {
    if (busy) return;
    if (picks.includes(n)) picks = picks.filter((x) => x !== n);
    else if (picks.length < 5) picks = [...picks, n].sort((a, b) => a - b);
    faceBtns.forEach((b, i) => {
      const on = picks.includes(i + 1);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET || picks.length !== 5;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    faceBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (picks.length !== 5) return toast('Choose five faces first.');
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const mine = picks.slice();
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const face = randInt(6) + 1;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = inFive(mine, face);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        dieEl.textContent = FACES[randInt(6)];
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    dieEl.textContent = FACES[face - 1];
    if (dead) return;
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Rolled ${face}. The one you left out. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Face ${face}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Face ${face}! You win ${fmt(ret - stake)}.`;
      coinShower(20);
      if (ret >= 10 * stake) winBanner('FIVE FACES', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game fivefaces' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-picks', style: 'justify-content:center;flex-wrap:wrap;gap:8px' }, faceBtns),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, dieEl), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `One of your five · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'The one you left out · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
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
