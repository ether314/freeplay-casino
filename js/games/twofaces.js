// Two Faces: choose two faces of a die, roll one die. Either of your faces pays 1.88:1; anything else loses. Return 96%, exact over all
// pick pairs and rolls (tools/simulate-twofaces.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, inPicks, returnFor } from './twofaces-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: Two Faces at 96%. */
export function mount(root, ctx) {
  return mountTwoFaces(root, ctx, {
    pay: PAY,
    title: 'Two Faces',
    subtitle: 'One die · 96% return',
    note: 'Choose two faces of one die, then roll. If either of your faces comes up (2 in 6) it pays 1.88 to 1 on your stake, with the stake back. Any other face loses. The return is 96% on average.',
  });
}

/** Shared by Two Faces (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountTwoFaces(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let picks = [1, 2];
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => roll());

  const dieEl = h('div', { class: 'ck-die', text: FACES[0] });
  const faceBtns = [1, 2, 3, 4, 5, 6].map((n) => h('button', { class: 'ck-num' + (picks.includes(n) ? ' on' : ''), 'aria-pressed': String(picks.includes(n)), 'aria-label': `Face ${n}`, text: FACES[n - 1], onclick: () => toggle(n) }));
  const message = h('div', { class: 'dice-message', text: 'Choose two faces, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function toggle(n) {
    if (busy) return;
    if (picks.includes(n)) picks = picks.filter((x) => x !== n);
    else if (picks.length < 2) picks = [...picks, n].sort((a, b) => a - b);
    else picks = [picks[1], n];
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
    rollBtn.disabled = busy || bet < MIN_BET || picks.length !== 2;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    faceBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (picks.length !== 2) return toast('Choose two faces first.');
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
    const won = inPicks(mine, face);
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
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Rolled ${face}. Not one of yours. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Face ${face}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Face ${face}! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('TWO FACES', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game twofaces' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-picks', style: 'justify-content:center;flex-wrap:wrap;gap:8px' }, faceBtns),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, dieEl), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Either face comes up · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Other faces · lose' })),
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
