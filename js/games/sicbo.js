// Sic Bo, Big or Small: roll three dice. Big (total 11 to 17) or Small (4 to 10) pays 1:1. Any triple loses both.
// The win rule and the return are checked in tools/simulate-sicbo.mjs: 97.2222% exactly.
import { h, fmt, sleep, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { wins, returnFor, isTriple, total } from './sicbo-math.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

export function mount(root, ctx) {
  const { store } = ctx;
  let bet = 500;
  let side = 'big';
  let busy = false;
  const offSpace = onSpace(() => roll());

  const diceEls = [0, 1, 2].map(() => h('div', { class: 'ck-die', text: FACES[0] }));
  const message = h('div', { class: 'dice-message', text: 'Pick Big or Small, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const sideBtns = [
    ['big', 'Big · 11 to 17'],
    ['small', 'Small · 4 to 10'],
  ].map(([s, label]) => h('button', { class: 'dice-mode' + (s === side ? ' on' : ''), 'aria-pressed': String(s === side), text: label, onclick: () => setSide(s) }));
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '$' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setSide(s) {
    if (busy) return;
    side = s;
    sideBtns.forEach((b, i) => {
      const on = (i === 0 ? 'big' : 'small') === s;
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
    if (!store.placeBet(bet)) return toast('Not enough dollar tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const dice = [randInt(6) + 1, randInt(6) + 1, randInt(6) + 1];
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        diceEls.forEach((d) => (d.textContent = FACES[randInt(6)]));
        sfx('tick');
        await sleep(ROLL_MS / 8);
      }
    }
    dice.forEach((f, i) => (diceEls[i].textContent = FACES[f - 1]));
    const won = wins(dice, side);
    const ret = returnFor(stake, won);
    if (ret > 0) store.payout(ret);
    store.finishRound();
    const label = `${dice.join(' · ')} = ${total(dice)}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = isTriple(dice) ? `${label}. A triple: Big and Small both lose.` : `${label}. Not ${side}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${side[0].toUpperCase() + side.slice(1)} wins! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 4) {
        coinShower(60);
        winBanner('BIG ROLL', ret - stake);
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
      { class: 'game sicbo' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Sic Bo' }), h('span', { class: 'muted small', text: 'Big or Small · 97.22% return' })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, diceEls), message),
      h('div', { class: 'dice-panel' }, h('div', { class: 'dice-modes' }, ...sideBtns)),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: 'Win · 1:1' }), h('span', { class: 'ck-pay', text: 'Triple · both lose' })),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn),
      ),
      h('p', { class: 'hint', text: 'Three dice. Big is a total of 11 to 17, Small 4 to 10. A triple (three alike) loses both, which is where the house edge comes from. The return is 97.22% on average. Play money.' }),
    ),
  );
  return {
    unmount() {
      offSpace();
    },
  };
}
