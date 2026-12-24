// Hint Shop: a die is rolled under a cup. Press Deal, then decide how much to be told: no hint (guess from six faces, pays 5.76x), odd or even (guess from three, 2.88x) or the pair of faces it is in (guess from two, 1.92x).
// Then see the hint, guess the face and lift the cup. A hint that leaves s faces pays 0.96 x s, so every strategy returns exactly 96.0000% (tools/simulate-hintshop.mjs). Shared with the player-favored Boost
// (js/games/hintshop-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, HINTS, PAYS, hintValue, candidates, returnFor } from './hintshop-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const PAIRS = ['1 or 2', '3 or 4', '5 or 6'];
const hintText = (hint, v) => (hint === 1 ? (v === 0 ? 'odd' : 'even') : hint === 2 ? PAIRS[v] : 'no hint');

export function mount(root, ctx) {
  return mountHint(root, ctx, { pays: PAYS, title: 'Hint Shop', pct: 96 });
}

/** Shared by Hint Shop (96%) and its Boost (102%): the same cup and hints, bigger pays. */
export function mountHint(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | hint | guess | wait
  let round = null; // { stake, face, hint }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const hintBtns = HINTS.map((hn, i) => h('button', { class: 'hnt-hint', 'data-hint': String(i), 'aria-label': `${hn.name}: guess from ${hn.size} faces, pays ${fmtX(pays[i])}`, disabled: true, onclick: () => buy(i) },
    h('span', { class: 'hnt-name', text: hn.name }), h('b', { text: fmtX(pays[i]) }), h('small', { text: `1 in ${hn.size}` })));
  const faceBtns = Array.from({ length: FACES }, (_, f) => h('button', { class: 'hnt-face', 'data-face': String(f), 'aria-label': `Guess ${f + 1}`, disabled: true, text: String(f + 1), onclick: () => guessFace(f) }));
  const cup = h('div', { class: 'hnt-cup', 'aria-live': 'polite', text: '?' });
  const board = h('div', { class: 'hnt-board', role: 'group', 'aria-label': 'A die under a cup, a row of hints and a row of faces to guess' },
    cup, h('div', { class: 'hnt-hints' }, hintBtns), h('div', { class: 'hnt-faces' }, faceBtns));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose how much of a hint to buy.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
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
  function paint(open = []) {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    hintBtns.forEach((c) => (c.disabled = phase !== 'hint'));
    faceBtns.forEach((c, f) => { c.disabled = phase !== 'guess' || !open.includes(f); c.classList.toggle('off', phase === 'guess' && !open.includes(f)); });
  }
  const reset = () => { cup.textContent = '?'; cup.className = 'hnt-cup'; delete cup.dataset.face; [...hintBtns, ...faceBtns].forEach((c) => c.classList.remove('picked', 'won', 'lost', 'off')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['face', 'hint', 'shown', 'guess', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, face: randInt(FACES), hint: -1 };
    owe(bet); // nothing is guessed yet: leaving gives the stake back (every hint pays the same return)
    board.dataset.face = String(round.face);
    phase = 'hint';
    message.className = 'dice-message';
    message.textContent = 'The die is under the cup. Choose how much of a hint to buy: the less you are told, the more a right guess pays.';
    sfx('click');
    paint();
  }

  function buy(i) {
    if (phase !== 'hint' || dead) return;
    round.hint = i;
    board.dataset.hint = String(i);
    hintBtns[i].classList.add('picked');
    const v = hintValue(i, round.face);
    board.dataset.shown = String(v);
    const open = candidates(i, v);
    cup.textContent = i === 0 ? 'any' : hintText(i, v);
    cup.classList.add('hint');
    phase = 'guess';
    message.textContent = i === 0 ? 'No hint. Guess any face from 1 to 6.' : `The hint says ${hintText(i, v)}. Guess the face.`;
    sfx('click');
    paint(open);
  }

  async function guessFace(g) {
    if (phase !== 'guess' || dead) return;
    phase = 'wait';
    paint();
    const { stake, face, hint } = round;
    faceBtns[g].classList.add('picked');
    board.dataset.guess = String(g);
    const ret = returnFor(stake, face, hint, g, pays);
    owe(ret);
    new Image().src = `assets/hintshop/cup-lifted-${face + 1}.webp`; // the reveal's picture, fetched during the pause
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 500, () => !dead);
    if (dead) return;
    const win = g === face;
    cup.textContent = String(face + 1);
    cup.dataset.face = String(face + 1);
    cup.classList.add('lifted');
    owed.pay();
    board.classList.add('done');
    board.dataset.win = win ? '1' : '0';
    faceBtns[g].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The die shows ${face + 1}. You guessed ${g + 1} with ${HINTS[hint].name.toLowerCase()}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[hint]) : 'No prize';
    const line = `The die shows ${face + 1}${win ? ', your guess' : ', not ' + (g + 1)}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(hint === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(hint === 0 ? 90 : 50);
      if (hint === 0) winBanner('A BLIND GUESS', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HINTS.map((hn, i) => h('tr', {}, h('td', { text: hn.name }), h('td', { text: `1 in ${hn.size}` }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A die is rolled under a cup. After Deal you choose how much of a hint to buy: none, odd or even, or the pair of faces it is in (1 or 2, 3 or 4, 5 or 6). The cup shows the hint, you guess the face, and a right guess pays as a multiple of your stake with the stake back inside it. A bigger hint makes the guess easier, so it pays less.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You buy' }), h('th', { text: 'Guess wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every hint has exactly the same return: a hint that leaves s faces pays 0.96 times s.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever hint you buy and however you guess: on average ₿${pct} comes back for every ₿100 wagered, exact over all 6 equally likely faces. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Buy a hint, then guess: no hint pays ${fmtX(pays[0])}, odd or even ${fmtX(pays[1])}, a pair ${fmtX(pays[2])}. A ${pct}% return whichever you buy. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game hintshop' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // leaving mid-round: the stake back before the guess, the guess's pay once it is made
      owed.close();
      round = null;
    },
  };
}
