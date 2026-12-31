// Face Pick: choose a face, roll one die. A match pays 4.76:1; anything else loses. Return 96%, exact over all 36 pick-and-roll pairs
// (tools/simulate-facepick.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, matchFace, returnFor } from './facepick-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** Shared by Face Pick (96%) and Face Pick Boost (102%): same die, different payout and labels. */
export function mountFacePick(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 1;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const dieEl = h('div', { class: 'ck-die', text: FACES[0] });
  const faceBtns = [1, 2, 3, 4, 5, 6].map((n) => h('button', { class: 'ck-num' + (n === pick ? ' on' : ''), 'aria-pressed': String(n === pick), 'aria-label': `Face ${n}`, text: FACES[n - 1], onclick: () => setPick(n) }));
  const message = h('div', { class: 'dice-message', text: 'Choose a face, set your stake, then roll the die.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setPick(n) {
    if (busy) return;
    pick = n;
    faceBtns.forEach((b, i) => {
      const on = i + 1 === n;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    faceBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const face = randInt(6) + 1;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = matchFace(chosen, face);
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
      message.textContent = `Rolled ${face}, you picked ${chosen}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Face ${face}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Face ${face}! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('MATCH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game facepick' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-picks', style: 'justify-content:center;flex-wrap:wrap;gap:8px' }, faceBtns),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, dieEl), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Your face comes up · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Any other face · lose' })),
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

export function mount(root, ctx) {
  return mountFacePick(root, ctx, {
    pay: PAY,
    title: 'Face Pick',
    subtitle: 'One die · 96% return',
    note: 'Choose one face of a die, then roll. If your face comes up (1 in 6) it pays 4.76\u00a0to\u00a01 on your stake, with the stake back. Any other face loses. The return is 96% on average.',
  });
}
