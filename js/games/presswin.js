// Press Your Win: a coin is flipped after Deal. Tails loses. Heads wins 1.92x, and then you choose: take it, press with a coin (heads again makes it 3.84x) or press with a die (a one makes it 11.52x). Every choice
// returns exactly 96.0000% (tools/simulate-presswin.mjs). Shared with the player-favored Boost (js/games/presswin-boost.js). Play money only. Leaving the screen while a head is waiting for its choice pays the
// take-it amount (a head was won), not the stake; leaving while a coin or die is in the air pays what it shows.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { OUTCOMES, CHOICES, PAYS, partsOf, pressWins, returnFor } from './presswin-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const SUB = ['keep it', 'heads, 1 in 2', 'a one, 1 in 6'];

export function mount(root, ctx) {
  return mountPress(root, ctx, { pays: PAYS, title: 'Press Your Win', pct: 96 });
}

/** Shared by Press Your Win (96%) and its Boost (102%): the same flips, bigger pays for each choice. */
export function mountPress(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | flip | choose | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const coin = h('div', { class: 'prw-coin', 'aria-live': 'polite', text: '?' });
  const second = h('div', { class: 'prw-coin prw-second', text: '' });
  const choiceBtns = CHOICES.map((name, c) => h('button', { class: 'prw-choice', 'data-choice': String(c), disabled: true, 'aria-label': `${name}, pays ${fmtX(pays[c])}`, onclick: () => choose(c) }, h('span', { class: 'prw-name', text: name }), h('b', { text: fmtX(pays[c]) }), h('small', { text: SUB[c] })));
  const board = h('div', { class: 'prw-board', role: 'group', 'aria-label': 'A coin flip, then a choice to take the win or press it' },
    h('div', { class: 'prw-row' }, coin, second), h('div', { class: 'prw-choices' }, choiceBtns));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Heads wins; then take it or press it.' });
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
  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    choiceBtns.forEach((b) => { b.disabled = phase !== 'choose'; b.classList.toggle('off', phase === 'idle' || phase === 'flip'); });
  }
  const reset = () => { coin.textContent = '?'; coin.className = 'prw-coin'; delete coin.dataset.face; second.textContent = ''; second.className = 'prw-coin prw-second'; delete second.dataset.face; choiceBtns.forEach((b) => b.classList.remove('picked', 'won', 'lost')); };

  function finish(ret, stake, line, big) {
    owed.pay();
    board.classList.add('done');
    const win = ret > 0;
    board.dataset.win = win ? '1' : '0';
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line} No prize. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line} ${quietLine(ret, stake)}.`;
    } else {
      sfx(big ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line} You win ${fmt(ret - stake)}.`;
      coinShower(big ? 90 : 50);
      if (big) winBanner('A PRESSED WIN', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  async function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'heads', 'choice', 'roll', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    const stake = bet;
    round = { stake, n: randInt(OUTCOMES) };
    board.dataset.outcome = String(round.n);
    // the flip is decided: from here to the choice, leaving takes it (a head pays the take-it amount)
    owe(returnFor(stake, round.n, 0, pays));
    const { heads } = partsOf(round.n);
    phase = 'flip';
    message.className = 'dice-message';
    message.textContent = 'The coin is in the air…';
    const blur = reducedMotion() || store.turboOn();
    if (!blur) sfx('flip');
    paint();
    coin.classList.add('air');
    // at normal speed the coin stays up until the toss effect, landing bell included, is over
    await sleepHere(reducedMotion() ? 0 : blur ? 30 : 1350, () => !dead);
    if (dead) return;
    coin.classList.remove('air');
    coin.dataset.face = heads ? 'h' : 't'; // the picture (css/presswin.css); the word stays for screen readers
    coin.textContent = heads ? 'Heads' : 'Tails';
    coin.classList.add(heads ? 'win' : 'lose');
    board.dataset.heads = String(heads);
    if (!heads) return finish(0, stake, 'Tails.', false);
    phase = 'choose';
    message.textContent = `Heads! Take ${fmtX(pays[0])}, or press it: a coin for ${fmtX(pays[1])} or a die for ${fmtX(pays[2])}.`;
    sfx('tier');
    paint();
  }

  async function choose(c) {
    if (phase !== 'choose' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const { roll } = partsOf(n);
    board.dataset.choice = String(c);
    choiceBtns[c].classList.add('picked');
    if (c === 0) {
      choiceBtns[0].classList.add('won');
      return finish(returnFor(stake, n, 0, pays), stake, `Heads, and you took it: ${fmtX(pays[0])}.`, false);
    }
    owe(returnFor(stake, n, c, pays));
    second.dataset.face = c === 1 ? 'spin' : 'roll';
    second.classList.add('air');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 500, () => !dead);
    if (dead) return;
    second.classList.remove('air');
    second.dataset.face = c === 1 ? (roll % 2 === 0 ? 'h' : 't') : 'd' + (roll + 1);
    const win = pressWins(c, roll);
    board.dataset.roll = String(roll);
    second.textContent = c === 1 ? (roll % 2 === 0 ? 'Heads' : 'Tails') : String(roll + 1);
    second.classList.add(win ? 'win' : 'lose');
    choiceBtns[c].classList.add(win ? 'won' : 'lost');
    const what = c === 1 ? (win ? 'Heads again' : 'Tails') : `The die shows ${roll + 1}`;
    board.setAttribute('aria-label', `${what}. You pressed with a ${c === 1 ? 'coin' : 'die'}: ${win ? 'a win' : 'no win'}.`);
    finish(returnFor(stake, n, c, pays), stake, `${what}${win ? `! Pays ${fmtX(pays[c])}.` : '.'}`, c === 2);
  }

  function showPaytable() {
    const rows = CHOICES.map((name, c) => h('tr', {}, h('td', { text: name }), h('td', { text: ['1 in 2', '1 in 4', '1 in 12'][c] }), h('td', { text: fmtX(pays[c]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'After Deal a coin is flipped. Tails loses. On heads you choose: take the win, press it with a coin (heads again), or press it with a die (a one). A press that fails loses everything; one that works pays more. The chance is counted from the deal, and the stake is back inside every pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You choose' }), h('th', { text: 'Wins from the deal' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every choice has exactly the same return: 1 in 2 at 1.92, 1 in 4 at 3.84 and 1 in 12 at 11.52 all come to 0.96.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever choice you make: on average ₿${pct} comes back for every ₿100 wagered, exact over all 12 equally likely outcomes. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Heads wins ${fmtX(pays[0])}. Take it, or press it for ${fmtX(pays[1])} or ${fmtX(pays[2])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game presswin' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round pays what is owed: the take-it amount with a head waiting for its choice, or what a press in the air shows
      owed.close();
      round = null;
    },
  };
}
