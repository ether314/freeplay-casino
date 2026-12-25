// Yacht: five dice and three rolls. After the first and second roll, tap the dice to hold them and roll the rest; the final dice pay their best hand.
// The stake is taken at the first roll. Each roll's dice are drawn before they tumble, and a player who leaves mid-turn is paid for the dice as they
// lie, so the stake is never lost. Rules, pays and the solver are in yacht-math.js; tools/simulate-yacht.mjs checks the return.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace, isModalOpen } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine, isTurbo } from './playmode.js';
import { owedRound } from './owed.js';
import { HANDS, PAYS, handOf, payOf, returnFor, solve, bestHold } from './yacht-math.js';

const CHIPS = [100, 500, 1000, 5000];
const times = (p) => p.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';
/** The pips of a face, as cells of a 3 by 3 grid. */
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = () => 1 + randInt(6);

export function mount(root, ctx) {
  return mountYacht(root, ctx, {
    pays: PAYS,
    title: 'Yacht',
    subtitle: 'Hold and re-roll · 96% return with best play',
    note: 'Roll five dice, then tap the ones to hold and roll the rest, up to twice more. The final dice pay their best hand, stake included: Yacht (five alike) 10×, four of a kind 1.5×, a straight (1 to 5 or 2 to 6) 1.5×, a full house 0.75×. With best play the return is 96.04%; keeping the biggest group each time returns 93.80%. If you leave mid-turn, the dice as they lie are paid.',
  });
}

/** Shared with Yacht Boost: the same table with other pays and labels. */
export function mountYacht(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let dead = false;
  let playing = false;
  let busy = false;
  let dice = [2, 3, 4, 5, 6];
  let held = [false, false, false, false, false];
  let left = 0; // re-rolls left
  let stake = 0;
  let solved = null; // the solver's table, built the first time the best holds are wanted
  const owed = owedRound();
  const offSpace = onSpace(() => act());

  const faces = Array.from({ length: 5 }, (_, i) => h('button', { class: 'yht-die', type: 'button', 'aria-pressed': 'false', onclick: () => hold(i) }, h('span', { class: 'yht-face', 'aria-hidden': 'true' }, Array.from({ length: 9 }, () => h('i', {}))), h('span', { class: 'yht-tag', text: 'Hold' })));
  const stateEl = h('div', { class: 'yht-state', text: 'Three rolls a turn' });
  const stage = h('div', { class: 'yht-stage' }, h('div', { class: 'yht-row' }, faces), stateEl);
  const payEls = HANDS.map((hand) => h('div', { class: 'yht-pay', 'data-hand': hand.id, title: hand.what }, h('span', { text: hand.name }), h('b', { text: times(pays[hand.id]) })));
  const payRow = h('div', { class: 'yht-pays kit', 'aria-label': 'Pays' }, payEls);
  const message = h('div', { class: 'dice-message', role: 'status', text: 'Set your stake, then roll.' });
  const hintBox = h('input', { type: 'checkbox', onchange: () => markBest() });
  const hint = h('label', { class: 'yht-hint kit' }, hintBox, h('span', { text: 'Mark the best holds' }));

  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big yht-go', type: 'button', text: 'Roll', onclick: () => act() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (playing) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    stage.parentElement?.classList.toggle('playing', playing);
    rollBtn.disabled = busy || (!playing && bet < MIN_BET);
    rollBtn.textContent = !playing ? 'Roll' : held.every(Boolean) ? 'Stand' : `Roll again (${left})`;
    clearBtn.disabled = playing || bet === 0;
    halfBtn.disabled = playing || bet < MIN_BET * 2;
    dblBtn.disabled = playing || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = playing));
    faces.forEach((b, i) => {
      b.disabled = !playing || busy;
      b.classList.toggle('held', playing && held[i]);
      b.setAttribute('aria-pressed', String(playing && held[i]));
    });
    const now = handOf(dice);
    payEls.forEach((e) => e.classList.toggle('hit', !busy && !stage.classList.contains('idle') && e.dataset.hand === now));
  }

  function paintDie(i, face) {
    const pips = faces[i].querySelectorAll('.yht-face i');
    pips.forEach((p, k) => p.classList.toggle('on', PIPS[face].includes(k)));
    faces[i].dataset.face = String(face);
    faces[i].setAttribute('aria-label', `Die ${i + 1}: ${face}`);
  }

  function hold(i) {
    if (!playing || busy) return;
    held[i] = !held[i];
    sfx('click');
    paint();
  }

  function markBest() {
    faces.forEach((b) => b.classList.remove('best'));
    if (!hintBox.checked || !playing || busy || !left) return;
    solved ||= solve(pays);
    bestHold(solved, dice, left).forEach((keep, i) => faces[i].classList.toggle('best', keep));
  }

  function settle() {
    const ret = returnFor(stake, dice, pays);
    if (ret > 0) store.payout(ret);
    store.finishRound();
  }

  function act() {
    if (busy || dead) return;
    if (!playing) {
      if (!ctx.ensurePlayable()) return;
      if (bet < MIN_BET) return toast('Pick a bet first.');
      if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
      playing = true;
      stake = bet;
      held = [false, false, false, false, false];
      left = 2;
      owed.set(settle);
    } else {
      if (held.every(Boolean)) return finish();
      left -= 1;
    }
    throwDice();
  }

  async function throwDice() {
    busy = true;
    const rolling = faces.map((_, i) => !held[i]);
    // drawn before the tumble, so leaving while they roll pays these dice
    dice = dice.map((d, i) => (rolling[i] ? die() : d));
    stage.classList.remove('idle', 'done');
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    paint();
    markBest();
    if (!reducedMotion()) {
      faces.forEach((b, i) => { if (rolling[i]) { b.classList.add('rolling'); paintDie(i, die()); } });
      sfx('tick');
      await sleepHere(isTurbo() ? 200 : 450, () => !dead);
      if (dead) return;
      faces.forEach((b) => b.classList.remove('rolling'));
    }
    dice.forEach((d, i) => paintDie(i, d));
    sfx('card');
    busy = false;
    if (!left) return finish();
    const now = HANDS.find((x) => x.id === handOf(dice));
    stateEl.textContent = `${left} roll${left > 1 ? 's' : ''} left`;
    message.textContent = now ? `${now.name} so far. Tap dice to hold them.` : 'Tap dice to hold them, then roll again.';
    paint();
    markBest();
  }

  function finish() {
    owed.pay();
    playing = false;
    busy = false;
    left = 0;
    stage.classList.add('done');
    stage.dataset.dice = dice.join('');
    faces.forEach((b) => b.classList.remove('best'));
    paint();
    const hand = HANDS.find((x) => x.id === handOf(dice));
    const ret = returnFor(stake, dice, pays);
    const text = hand ? hand.name : 'No paying hand';
    stateEl.textContent = text;
    message.className = 'dice-message';
    if (ret <= 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text}. No win.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.textContent = `${text}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win', hand.id === 'yacht' ? 3 : 1);
      message.className = 'dice-message win';
      message.textContent = `${text}. You win ${fmt(ret - stake)}.`;
      if (payOf(dice, pays) >= 9) {
        coinShower(90);
        winBanner('YACHT!', ret - stake);
      }
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  // the number keys hold a die
  const onKey = (e) => {
    const i = '12345'.indexOf(e.key);
    if (i < 0 || e.ctrlKey || e.metaKey || e.altKey || isModalOpen() || e.target.closest?.('input, select, textarea')) return;
    hold(i);
  };
  document.addEventListener('keydown', onKey);

  stage.classList.add('idle');
  dice.forEach((d, i) => paintDie(i, d));
  paint();
  root.append(
    h(
      'section',
      { class: 'game yacht' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      stage,
      payRow,
      message,
      hint,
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
      offSpace();
      document.removeEventListener('keydown', onKey);
      owed.close();
    },
  };
}
