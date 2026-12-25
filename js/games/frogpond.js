// Frog Pond: a frog on the bank makes four hops of one or two pads each. Press Deal, choose a pad you think the frog will land on (pads 1, 2, 6, 7 or 8), and watch it hop. A pad landed on in w of the 16 equally likely hop sequences
// pays 15.36 / w, so every pad returns exactly 96.0000% (tools/simulate-frogpond.mjs); pads 3, 4 and 5 would not pay an exact hundredth, so no bet is taken on them. Shared with the player-favored Boost
// (js/games/frogpond-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SEQUENCES, PADS, OFFERED, COUNTS, PAYS, hopsOf, landingsOf, returnFor } from './frogpond-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountPond(root, ctx, { pays: PAYS, title: 'Frog Pond', pct: 96 });
}

/** Shared by Frog Pond (96%) and its Boost (102%): the same pond, bigger pays for each pad. */
export function mountPond(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const pads = Array.from({ length: PADS + 1 }, (_, k) => h('div', { class: 'frg-pad' + (k === 0 ? ' bank' : ''), 'data-pad': String(k), 'aria-hidden': 'true', text: k === 0 ? 'Bank' : String(k) }));
  const frog = h('i', { class: 'frg-frog', 'aria-hidden': 'true', text: '🐸' });
  const place = (k) => { frog.style.left = `calc((100% - ${PADS * 2}px) / ${PADS + 1} * ${k + 0.5} + ${k * 2}px - 17px)`; };
  place(0);
  const strip = h('div', { class: 'frg-strip', 'aria-hidden': 'true' }, pads, frog);
  const padBtns = OFFERED.map((k, i) => h('button', { class: 'frg-bet', 'data-pad': String(k), 'data-i': String(i), disabled: true, 'aria-label': `Pad ${k}: landed on in ${COUNTS[i]} of 16, pays ${fmtX(pays[i])}`, onclick: () => pick(i) },
    h('span', { class: 'frg-name', text: `Pad ${k}` }), h('b', { text: fmtX(pays[i]) }), h('small', { text: `${COUNTS[i]} in 16` })));
  const board = h('div', { class: 'frg-board', role: 'group', 'aria-label': 'A frog, eight lily pads and five bets' }, strip, h('div', { class: 'frg-bets' }, padBtns), h('p', { class: 'frg-note', text: 'Pads 3, 4 and 5 take no bets: their odds would pay part of a\u00a0cent.' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose a pad the frog will land on.' });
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
    padBtns.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { place(0); pads.forEach((p) => p.classList.remove('landed', 'chosen')); padBtns.forEach((c) => c.classList.remove('picked', 'won', 'lost')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['seq', 'pick', 'lands', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(SEQUENCES) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.seq = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The frog is on the bank. Choose a pad it will land on.';
    sfx('click');
    paint();
  }

  async function pick(i) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const lands = landingsOf(n);
    padBtns[i].classList.add('picked');
    pads[OFFERED[i]].classList.add('chosen');
    board.dataset.pick = String(OFFERED[i]);
    const ret = returnFor(stake, n, i, pays);
    owe(ret);
    for (const k of lands) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 330, () => !dead);
      if (dead) return;
      place(k);
      pads[k].classList.add('landed');
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 300, () => !dead);
    if (dead) return;
    const win = lands.includes(OFFERED[i]);
    owed.pay();
    board.classList.add('done');
    board.dataset.lands = lands.join(',');
    board.dataset.win = win ? '1' : '0';
    padBtns[i].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The frog landed on pads ${lands.join(', ')}. You chose pad ${OFFERED[i]}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[i]) : 'No prize';
    const line = `The frog landed on ${lands.join(', ')}${win ? `, your pad ${OFFERED[i]}` : `, not pad ${OFFERED[i]}`}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const big = OFFERED[i] >= 7;
      sfx(big ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(big ? 90 : 50);
      if (OFFERED[i] === 8) winBanner('THE FAR BANK', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = OFFERED.map((k, i) => h('tr', {}, h('td', { text: `Pad ${k}` }), h('td', { text: `${COUNTS[i]} of 16` }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A frog sits on the bank and makes four hops, each one pad or two pads, equally likely: 16 equally likely hop sequences. It lands on some of the pads 1 to 8. After Deal you choose a pad it will land on, and win if it does, as a multiple of your stake with the stake back inside it. The far pads are landed on rarely and pay most. Pads 3, 4 and 5 are landed on in 10, 11 and 10 of the 16, which would not pay a whole number of cents, so no bet is taken on them.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You choose' }), h('th', { text: 'Landed on in' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every pad has exactly the same return: a pad landed on in w of the 16 sequences pays 15.36 divided by w.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever pad you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 16 equally likely hop sequences. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose a pad: pad 8 pays ${fmtX(pays[4])}, pad 2 ${fmtX(pays[1])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game frogpond' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the choice, the hops' pay once it is made
      owed.close();
      round = null;
    },
  };
}
