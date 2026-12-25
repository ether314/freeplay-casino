// Coin Flip: call heads or tails. A right call pays 2.04× the stake, a 102% return (player-favored).
// Stakes are whole multiples of ₿1.00, so the payout stays a whole number of cents.
import { h, s, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';

export const RTP = 1.02;
export const PAYOUT_NUM = 204; // 2.04 in hundredths: 2 × RTP
const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 900;

/** Payout in units for a stake when the call is right. Exact for whole-token stakes. */
export const payoutFor = (stake) => Math.floor((stake * PAYOUT_NUM) / 100);

export function mount(root, ctx) {
  const { store } = ctx;
  let bet = 500;
  let call = 'heads';
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let spun = 0; // total degrees the coin has turned
  const offSpace = onSpace(() => flip());

  const coin = h('div', { class: 'coin3d' }, h('div', { class: 'coin-face front', text: 'H' }), h('div', { class: 'coin-face back', text: 'T' }));
  const message = h('div', { class: 'dice-message', text: 'Call it, set your stake, then flip.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const payEl = h('strong', { class: 'cf-pay', text: fmt(payoutFor(bet)) });
  const callBtns = ['heads', 'tails'].map((c) =>
    h('button', { class: 'dice-mode' + (c === call ? ' on' : ''), 'aria-pressed': String(c === call), text: c === 'heads' ? 'Heads' : 'Tails', onclick: () => setCall(c) }),
  );
  const flipBtn = h('button', { class: 'btn btn-primary big', text: 'Flip', onclick: () => flip() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setCall(c) {
    if (busy) return;
    call = c;
    callBtns.forEach((b, i) => {
      const on = (i === 0 ? 'heads' : 'tails') === c;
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
    payEl.textContent = fmt(payoutFor(bet));
    flipBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    callBtns.forEach((b) => (b.disabled = busy));
  }

  async function flip() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping…';
    const result = randInt(2) === 0 ? 'heads' : 'tails';
    sfx('flip');
    // Four full turns, then half a turn for tails: the coin always spins forward and lands on the drawn face.
    // Heads sits at 0° mod 360 and tails at 180°, so the target is rebuilt from the last whole turn each time.
    spun = Math.floor(spun / 360) * 360 + 4 * 360 + (result === 'tails' ? 180 : 0);
    coin.style.transition = reducedMotion() ? 'none' : `transform ${FLIP_MS}ms cubic-bezier(.2,.7,.2,1)`;
    coin.style.transform = `rotateX(${spun}deg)`;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = result === call;
    const ret = won ? payoutFor(stake) : 0;
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(FLIP_MS, () => !dead);

    owed.pay();
    resultGlow(root, ret, stake);
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `It landed ${result}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${result[0].toUpperCase() + result.slice(1)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${result[0].toUpperCase() + result.slice(1)}! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 2) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('NICE CALL', ret - stake);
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
      { class: 'game coinflip' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Coin Flip' }), h('span', { class: 'muted small', text: 'Right call pays 2.04× · 102% return' })),
      h('div', { class: 'cf-screen' }, coin, message),
      h('div', { class: 'dice-panel' }, h('div', { class: 'dice-modes' }, ...callBtns), h('div', { class: 'cf-readout' }, h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'PAYOUT ON A RIGHT CALL' }), payEl))),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), flipBtn),
      ),
      h('p', { class: 'hint', text: 'Player-favored: a right call returns 102% of the stake on average, so over time the house pays back more than it takes. Every flip is random from your browser’s crypto RNG. Limits still apply.' }),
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
