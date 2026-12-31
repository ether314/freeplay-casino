// Dice Duel: you and the house each roll two dice. A higher total wins 0.91:1; a lower total loses; equal totals push.
// The return is 96.01% on average (exact over all 1,296 pairs of rolls, tools/simulate-diceduel.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, result, returnFor } from './diceduel-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: a higher total wins 0.91 to 1, and equal totals push, a 96% return. */
export function mount(root, ctx) {
  return mountDiceDuel(root, ctx, {
    pay: PAY,
    title: 'Dice Duel',
    subtitle: 'You vs the house · 96% return',
    note: 'You and the house each roll two dice. A higher total wins 0.91 to 1; a lower total loses; equal totals push and your stake comes back. The return is 96.01% on average.',
  });
}

/** Shared by Dice Duel (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountDiceDuel(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const yourDice = [0, 1].map(() => h('div', { class: 'ck-die', style: 'width:84px;height:84px;font-size:64px' }, FACES[0]));
  const houseDice = [0, 1].map(() => h('div', { class: 'ck-die', style: 'width:84px;height:84px;font-size:64px' }, FACES[0]));
  const yourTotal = h('strong', { class: 'cf-pay', text: '–' });
  const houseTotal = h('strong', { class: 'cf-pay', text: '–' });
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then roll against the house.' });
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

  const show = (dice, faces) => dice.forEach((d, i) => (d.textContent = FACES[faces[i] - 1]));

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
    const mine = [randInt(6) + 1, randInt(6) + 1];
    const theirs = [randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const myTotal = mine[0] + mine[1];
    const houseSum = theirs[0] + theirs[1];
    const res = result(myTotal, houseSum);
    const ret = returnFor(stake, res, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        yourDice.forEach((d) => (d.textContent = FACES[randInt(6)]));
        houseDice.forEach((d) => (d.textContent = FACES[randInt(6)]));
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    show(yourDice, mine);
    show(houseDice, theirs);
    yourTotal.textContent = String(myTotal);
    houseTotal.textContent = String(houseSum);
    owed.pay();
    if (res === 'push') {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${myTotal} each. A push: your stake comes back.`;
    } else if (res === 'lose') {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${myTotal} to ${houseSum}. The house wins.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${myTotal} to ${houseSum}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${myTotal} to ${houseSum}! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 1.9) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('DUEL WON', ret - stake);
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
      { class: 'game diceduel' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' },
        h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'YOU' }), yourTotal),
        h('div', { class: 'ck-dice' }, yourDice),
        h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'HOUSE' }), houseTotal),
        h('div', { class: 'ck-dice' }, houseDice),
        message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Higher\u00a0· ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Equal\u00a0· push' }), h('span', { class: 'ck-pay', text: 'Lower\u00a0· lose' })),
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
