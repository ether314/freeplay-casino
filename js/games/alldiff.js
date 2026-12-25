// All Different: roll three dice. Three different faces pay 0.73:1; anything else loses. Return 96.11%, exact over all 216 rolls
// (tools/simulate-alldiff.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, allDifferent, returnFor } from './alldiff-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: three different faces pay 0.73 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountAllDifferent(root, ctx, {
    pay: PAY,
    title: 'All Different',
    subtitle: 'Three dice · 96% return',
    note: 'Three dice. If all three faces are different, the bet pays 0.73 to 1 on your stake, with the stake back. Any match loses. 120 of the 216 rolls win. The return is 96.11% on average.',
  });
}

/** Shared by All Different (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountAllDifferent(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const diceEls = [0, 1, 2].map(() => h('div', { class: 'ck-die', text: FACES[0] }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then roll. Three different faces win.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const faces = [randInt(6) + 1, randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = allDifferent(faces[0], faces[1], faces[2]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        diceEls.forEach((d) => (d.textContent = FACES[randInt(6)]));
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    faces.forEach((f, i) => (diceEls[i].textContent = FACES[f - 1]));
    owed.pay();
    const label = faces.join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Some faces match. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. All different! You win ${fmt(ret - stake)}.`;
      if (faces.includes(6) && faces.includes(1) && faces.includes(3)) {
        coinShower(40);
        if (ret >= 10 * stake) winBanner('ALL DIFFERENT', ret - stake);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game alldiff' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, diceEls), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Three different faces · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Any match · lose' })),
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
