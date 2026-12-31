// Twin Wheels: a red wheel of three sectors and a blue wheel of four. Press Deal, choose one of six bets on how they will land (a corner, a pair, a sum of five, red three, blue even, an odd sum), and watch both wheels stop.
// A bet that wins in w of the 12 equally likely outcomes pays 11.52 / w, so every bet returns exactly 96.0000% (tools/simulate-twinwheels.mjs). Shared with the player-favored Boost (js/games/twinwheels-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { OUTCOMES, BETS, COUNTS, PAYS, wheelsOf, wins as betWins, returnFor } from './twinwheels-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountTwin(root, ctx, { pays: PAYS, title: 'Twin Wheels', pct: 96 });
}

/** Shared by Twin Wheels (96%) and its Boost (102%): the same wheels, bigger pays for each bet. */
export function mountTwin(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const red = h('div', { class: 'twn-wheel twn-red', 'aria-live': 'polite', text: '?' });
  const blue = h('div', { class: 'twn-wheel twn-blue', text: '?' });
  const betBtns = BETS.map((b, i) => h('button', { class: 'twn-bet', 'data-bet': String(i), disabled: true, 'aria-label': `${b.name}: ${b.note}, wins ${COUNTS[i]} in 12, pays ${fmtX(pays[i])}`, onclick: () => pick(i) },
    h('span', { class: 'twn-name', text: b.name }), h('b', { text: fmtX(pays[i]) }), h('small', { text: `${COUNTS[i]} in 12` })));
  const board = h('div', { class: 'twn-board', role: 'group', 'aria-label': 'A red wheel of three and a blue wheel of four, and six bets' },
    h('div', { class: 'twn-row' }, red, blue), h('div', { class: 'twn-bets' }, betBtns));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose a bet.' });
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
    betBtns.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { red.textContent = '?'; blue.textContent = '?'; red.classList.remove('stop'); blue.classList.remove('stop'); betBtns.forEach((c) => c.classList.remove('picked', 'won', 'lost')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'bet', 'red', 'blue', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(OUTCOMES) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.outcome = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The wheels are ready. Choose the bet you want.';
    sfx('click');
    paint();
  }

  async function pick(i) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const { red: r, blue: b } = wheelsOf(n);
    betBtns[i].classList.add('picked');
    board.dataset.bet = String(i);
    const ret = returnFor(stake, n, i, pays);
    owe(ret);
    // the spin effect when the wheels start; a landing plays the stop effect. Under reduced motion or Turbo the old click plays instead.
    const quiet = reducedMotion() || store.turboOn();
    // the spin is 0.4 s long, so it ends before the first wheel lands (450 ms): one effect at a time
    if (!quiet) sfx('spin', 0.4);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 450, () => !dead);
    if (dead) return;
    red.textContent = String(r); red.dataset.v = String(r); red.classList.add('stop'); sfx(quiet ? 'click' : 'stop');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 450, () => !dead);
    if (dead) return;
    blue.textContent = String(b); blue.dataset.v = String(b); blue.classList.add('stop'); sfx(quiet ? 'click' : 'stop');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 300, () => !dead);
    if (dead) return;
    const win = betWins(n, i);
    owed.pay();
    board.classList.add('done');
    board.dataset.red = String(r);
    board.dataset.blue = String(b);
    board.dataset.win = win ? '1' : '0';
    betBtns[i].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `Red ${r}, blue ${b}. You chose ${BETS[i].name}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[i]) : 'No prize';
    const line = `Red ${r}, blue ${b}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(i === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(i === 0 ? 90 : 50);
      if (i === 0) winBanner('THE CORNER', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BETS.map((b, i) => h('tr', {}, h('td', { text: `${b.name} (${b.note})` }), h('td', { text: `${COUNTS[i]} of 12` }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A red wheel with 3 sectors (1 to 3) and a blue wheel with 4 (1 to 4) both stop at random: 12 equally likely pairs. After Deal you choose one of six bets, and win if the wheels fit it, as a multiple of your stake with the stake back inside it. A bet that fits fewer pairs pays more.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You bet' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every bet has exactly the same return: a bet that wins in w of the 12 pairs pays 11.52 divided by w.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever bet you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 12 equally likely pairs. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose a bet: the corner pays ${fmtX(pays[0])}, an even blue ${fmtX(pays[4])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game twinwheels' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the choice, the wheels' pay once it is made
      owed.close();
      round = null;
    },
  };
}
