// Sealed Bid: the house seals a rank from a six-rank deck. Press Deal, then bid a rank (2, 3 or 5): a higher bid wins, an equal bid is a tie that returns the stake, a lower bid loses. A win pays (0.96 - 1/6) x 6 / (b - 1)
// = 4.76 / (b - 1) (4.76x, 2.38x, 1.19x), so every bid returns exactly 96.0000% (tools/simulate-sealedbid.mjs). Shared with the player-favored Boost (js/games/sealedbid-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, BIDS, PAYS, houseOf, resultOf, returnFor } from './sealedbid-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const WINS = [1, 2, 4]; // house ranks each bid beats

export function mount(root, ctx) {
  return mountBid(root, ctx, { pays: PAYS, title: 'Sealed Bid', pct: 96 });
}

/** Shared by Sealed Bid (96%) and its Boost (102%): the same deck, bigger pays for each bid. */
export function mountBid(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const house = h('div', { class: 'sbd-card down', 'aria-live': 'polite', text: '?' });
  const mine = h('div', { class: 'sbd-card down', text: '?' });
  const bidBtns = BIDS.map((b, i) => h('button', { class: 'sbd-bid', 'data-bid': String(b), 'data-i': String(i), disabled: true, 'aria-label': `Bid ${b}: beats ${WINS[i]} of 6 house ranks and ties 1, a win pays ${fmtX(pays[i])}`, onclick: () => pick(i) },
    h('span', { class: 'sbd-name', text: `Bid ${b}` }), h('b', { text: fmtX(pays[i]) }), h('small', { text: `wins ${WINS[i]} in 6` })));
  const board = h('div', { class: 'sbd-board', role: 'group', 'aria-label': 'The house card, your bid and three bids' },
    h('div', { class: 'sbd-cards' }, h('div', { class: 'sbd-side' }, h('span', { class: 'sbd-lab', text: 'House' }), house), h('div', { class: 'sbd-side' }, h('span', { class: 'sbd-lab', text: 'You' }), mine)),
    h('div', { class: 'sbd-bids' }, bidBtns), h('p', { class: 'sbd-note', text: 'A tie returns your stake. Bids of 4 and 6 are not offered: their pays are not whole cents.' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. The house seals a rank; then place your bid.' });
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
    bidBtns.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { house.textContent = '?'; house.className = 'sbd-card down'; mine.textContent = '?'; mine.className = 'sbd-card down'; bidBtns.forEach((c) => c.classList.remove('picked', 'won', 'lost', 'tied')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'bid', 'house', 'result'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(RANKS) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.outcome = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The house has sealed its rank. Place your bid.';
    sfx('click');
    paint();
  }

  async function pick(i) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    bidBtns[i].classList.add('picked');
    board.dataset.bid = String(BIDS[i]);
    mine.textContent = String(BIDS[i]); mine.classList.remove('down'); mine.classList.add('up');
    const ret = returnFor(stake, i, n, pays);
    owe(ret);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 500, () => !dead);
    if (dead) return;
    const res = resultOf(i, n);
    house.textContent = String(houseOf(n)); house.classList.remove('down'); house.classList.add('up');
    owed.pay();
    board.classList.add('done');
    board.dataset.house = String(houseOf(n));
    board.dataset.result = res;
    bidBtns[i].classList.add(res === 'win' ? 'won' : res === 'tie' ? 'tied' : 'lost');
    board.setAttribute('aria-label', `You bid ${BIDS[i]}, the house had ${houseOf(n)}: ${res === 'win' ? 'a win' : res === 'tie' ? 'a tie, stake returned' : 'no win'}.`);
    const line = `You bid ${BIDS[i]}, the house had ${houseOf(n)}`;
    if (res === 'lose') {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. No prize. ${quietLine(ret, stake)}.`;
    } else if (res === 'tie') {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}: a tie. Your stake comes back. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. Pays ${fmtX(pays[i])}. ${quietLine(ret, stake)}.`;
    } else {
      const big = i === 0;
      sfx(big ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pays[i])}. You win ${fmt(ret - stake)}.`;
      coinShower(big ? 90 : 50);
      if (big) winBanner('A SHARP BID', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BIDS.map((b, i) => h('tr', {}, h('td', { text: `Bid ${b}` }), h('td', { text: `${WINS[i]} of 6` }), h('td', { text: '1 of 6' }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The house seals a rank from 1 to 6, all equally likely. After Deal you bid 2, 3 or 5. A higher bid than the house wins and pays as a multiple of your stake with the stake back inside it; an equal bid is a tie and returns your stake; a lower bid loses. A higher bid wins more often and pays less. Bids of 4 and 6 are not offered, because their pays would not be whole cents.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You bid' }), h('th', { text: 'Wins' }), h('th', { text: 'Ties' }), h('th', { text: 'Win pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every bid has exactly the same return: the win pay times the wins, plus the stake back on the one tie, makes 0.96 of six.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever bid you place: on average ₿${pct} comes back for every ₿100 wagered, exact over all 6 equally likely house ranks. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Bid 2 pays ${fmtX(pays[0])} when it wins, bid 5 ${fmtX(pays[2])}. A tie returns your stake. A ${pct}% return whichever you bid. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game sealedbid' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the bid, the bid's pay once it is placed
      owed.close();
      round = null;
    },
  };
}
