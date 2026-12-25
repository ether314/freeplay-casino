// Over or Under Seven: roll two dice and back Over (8 to 12) or Under (2 to 6). A total of 7 loses both. A win pays 1.3:1,
// so the return is 95.83% on average (exact, tools/simulate-overunder.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { wins, returnFor, PAY } from './overunder-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** Shared by Over or Under Seven (95.83%) and its Boost (102.08%): same bets, different payout and labels. */
export function mountOverUnder(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let side = 'over';
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const diceEls = [0, 1].map(() => h('div', { class: 'ck-die', text: FACES[0] }));
  const message = h('div', { class: 'dice-message', text: 'Back Over or Under, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const sideBtns = [
    ['over', 'Over · 8 to 12'],
    ['under', 'Under · 2 to 6'],
  ].map(([s, label]) => h('button', { class: 'dice-mode' + (s === side ? ' on' : ''), 'aria-pressed': String(s === side), text: label, onclick: () => setSide(s) }));
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setSide(s) {
    if (busy) return;
    side = s;
    sideBtns.forEach((b, i) => {
      const on = (i === 0 ? 'over' : 'under') === s;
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
    sideBtns.forEach((b) => (b.disabled = busy));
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
    const faces = [randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const total = faces[0] + faces[1];
    const ret = returnFor(stake, total, side, pay);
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
    const won = wins(total, side);
    owed.pay();
    const label = `${faces.join(' · ')} = ${total}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = total === 7 ? `${label}. A seven loses both sides.` : `${label}. Not ${side}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${side[0].toUpperCase() + side.slice(1)} wins! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 2) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('BIG ROLL', ret - stake);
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
      { class: 'game overunder' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, diceEls), message),
      h('div', { class: 'dice-panel' }, h('div', { class: 'dice-modes' }, ...sideBtns)),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Win · ${pay + 1}:1 total` }), h('span', { class: 'ck-pay', text: 'A seven · both lose' })),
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
  return mountOverUnder(root, ctx, {
    pay: PAY,
    title: 'Over or Under Seven',
    subtitle: 'Two dice · 95.83% return',
    note: 'Two dice. Over wins on 8 to 12, Under on 2 to 6, and a total of 7 loses both. A win pays 1.3 to 1 on your stake, and the stake comes back. The return is 95.83% on average.',
  });
}
