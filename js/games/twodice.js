// Two Dice Total: pick a total from 2 to 12 and roll two dice. A right total pays its odds, so the return is 96%
// (95.97% to 96.00% by total, because payouts are rounded down to whole cents). Checked in tools/simulate-twodice.mjs.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TOTALS, returnFor, BOOST_NUM } from './twodice-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** Shared by Two Dice Total (96%) and Two Dice Total Boost (102%): same dice, different payout numerator and labels. */
export function mountTwoDice(root, ctx, { num, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 7;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => roll());

  const diceEls = [0, 1].map(() => h('div', { class: 'ck-die', text: FACES[0] }));
  const message = h('div', { class: 'dice-message', text: 'Pick a total, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const pickBtns = TOTALS.map((t) => h('button', { class: 'ck-num' + (t === pick ? ' on' : ''), 'aria-pressed': String(t === pick), text: String(t), onclick: () => setPick(t) }));
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payEl = h('strong', { class: 'cf-pay', text: '' });

  function setPick(t) {
    if (busy) return;
    pick = t;
    pickBtns.forEach((b, i) => {
      const on = TOTALS[i] === t;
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
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    payEl.textContent = fmt(returnFor(100, pick, num));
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
    const faces = [randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const total = faces[0] + faces[1];
    const won = total === pick;
    const ret = won ? returnFor(stake, total, num) : 0;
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
    // Pay on the stake, not the displayed figure: the payout is the exact integer return for the stake.
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${faces.join(' · ')} = ${total}. Not ${pick}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${faces.join(' · ')} = ${total}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${faces.join(' · ')} = ${total}! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 10) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('LUCKY TOTAL', ret - stake);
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
      { class: 'game twodice' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, diceEls), message),
      h('div', { class: 'ck-picks' }, h('span', { class: 'label', text: 'YOUR TOTAL' }), pickBtns),
      h('div', { class: 'dice-panel' }, h('div', { class: 'dice-stat' }, h('span', { class: 'label' }, h('span', { class: 'lbl-wide', text: 'PAYS ON A WIN (FOR A ₿1 STAKE)' }), h('span', { class: 'lbl-narrow', text: 'PAYS ON ₿1 WIN' })), payEl)),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn),
      ),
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
  return mountTwoDice(root, ctx, {
    num: 3456,
    title: 'Two Dice Total',
    subtitle: 'Pick a total · about 96% return',
    note: 'Two dice, total 2 to 12. A 7 is the most likely total (one roll in six), 2 and 12 the least. Each total pays its odds, so the return is 96% on average.',
  });
}
