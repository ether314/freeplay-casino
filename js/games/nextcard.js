// Next Card: a card from a four-rank deck (ranks 1 to 4, each put back after it is drawn) is turned face up after Deal. Call the next card higher, lower or the same. A call that wins on c of the four next ranks pays
// 3.84 / c (3.84x, 1.92x or 1.28x), so every call at every first card returns exactly 96.0000% (tools/simulate-nextcard.mjs). A call that cannot win is not offered. Shared with the player-favored Boost
// (js/games/nextcard-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, OUTCOMES, CALLS, PAY_BY_WINS, ranksOf, winsFor, calls, offered, payFor, returnFor } from './nextcard-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountNext(root, ctx, { table: PAY_BY_WINS, title: 'Next Card', pct: 96 });
}

/** Shared by Next Card (96%) and its Boost (102%): the same cards, bigger pays for each call. */
export function mountNext(root, ctx, { table, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | call | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const first = h('div', { class: 'nxc-card', 'aria-live': 'polite', text: '?' });
  const next = h('div', { class: 'nxc-card down', text: '?' });
  const callBtns = CALLS.map((name, c) => h('button', { class: 'nxc-call', 'data-call': String(c), disabled: true, onclick: () => call(c) }, h('span', { class: 'nxc-name', text: name }), h('b', { text: '—' }), h('small', { text: ' ' })));
  const board = h('div', { class: 'nxc-board', role: 'group', 'aria-label': 'Two cards from a four-rank deck and three calls' },
    h('div', { class: 'nxc-cards' }, first, next), h('div', { class: 'nxc-calls' }, callBtns));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. A card is turned over; then call the next one.' });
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
    const on = phase === 'call' && round ? offered(ranksOf(round.n).first) : [];
    callBtns.forEach((b, c) => { b.disabled = !on.includes(c); b.classList.toggle('off', phase === 'call' && !on.includes(c)); });
  }
  const reset = () => {
    first.textContent = '?'; first.className = 'nxc-card'; next.textContent = '?'; next.className = 'nxc-card down';
    callBtns.forEach((b) => { b.classList.remove('picked', 'won', 'lost', 'off'); b.querySelector('b').textContent = '—'; b.querySelector('small').textContent = ' '; b.setAttribute('aria-label', CALLS[+b.dataset.call]); });
  };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['first', 'call', 'next', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(OUTCOMES) };
    owe(bet); // every call pays the same return from this card: leaving before one gives the stake back
    const f = ranksOf(round.n).first;
    board.dataset.first = String(f);
    first.textContent = String(f + 1);
    first.classList.add('up');
    callBtns.forEach((b, c) => {
      const w = winsFor(f, c);
      if (w > 0) {
        b.querySelector('b').textContent = fmtX(payFor(f, c, table));
        b.querySelector('small').textContent = `${w} in ${RANKS}`;
        b.setAttribute('aria-label', `${CALLS[c]} than ${f + 1}: wins on ${w} of ${RANKS} cards, pays ${fmtX(payFor(f, c, table))}`.replace('Same than', 'Same as'));
      } else b.querySelector('small').textContent = 'none';
    });
    phase = 'call';
    message.className = 'dice-message';
    message.textContent = `The first card is ${f + 1}. Will the next card be higher, lower or the same?`;
    sfx('click');
    paint();
  }

  async function call(c) {
    if (phase !== 'call' || dead) return;
    phase = 'wait';
    const { stake, n } = round;
    const { first: f, next: nx } = ranksOf(n);
    callBtns[c].classList.add('picked');
    board.dataset.call = String(c);
    paint();
    const ret = returnFor(stake, n, c, table);
    owe(ret);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 500, () => !dead);
    if (dead) return;
    const win = calls(f, nx, c);
    next.textContent = String(nx + 1);
    next.classList.remove('down');
    next.classList.add('up');
    owed.pay();
    board.classList.add('done');
    board.dataset.next = String(nx);
    board.dataset.win = win ? '1' : '0';
    callBtns[c].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The cards were ${f + 1} then ${nx + 1}. You called ${CALLS[c].toLowerCase()}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(payFor(f, c, table)) : 'No prize';
    const line = `The cards: ${f + 1}, then ${nx + 1}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(winsFor(f, c) === 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(winsFor(f, c) === 1 ? 90 : 50);
      if (winsFor(f, c) === 1) winBanner('A SHARP CALL', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [1, 2, 3].map((c) => h('tr', {}, h('td', { text: `Wins on ${c} of 4 cards` }), h('td', { text: c === 1 ? 'Same, or the one rank above or below an end' : c === 2 ? 'Higher or lower from 2 or 3' : 'Higher from 1, lower from 4' }), h('td', { text: fmtX(table[c]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Cards run from 1 to 4, each equally likely, and each card is put back. After Deal the first card is turned over. You call the next card higher, lower or the same, and win as a multiple of your stake with the stake back inside it. A call that wins on more of the four ranks pays less. A call that cannot win is not offered.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'A call that' }), h('th', { text: 'Which is' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every call has exactly the same return: a call that wins on c of the 4 next ranks pays 3.84 divided by c.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever call you make at whatever first card: on average ₿${pct} comes back for every ₿100 wagered, exact over all 4 equally likely next cards. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Call the next card: a sure-looking call pays ${fmtX(table[3])}, a sharp one ${fmtX(table[1])}. A ${pct}% return whichever you call. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game nextcard' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the call, the call's pay once it is made
      owed.close();
      round = null;
    },
  };
}
