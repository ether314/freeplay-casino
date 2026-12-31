// Track Pick: three runners race down a ten-step track. Press Deal, tap the runner you think will win, and watch each runner spin its own wheel for its distance (Turtle 0 to 4 steps, Fox 0 to 7, Falcon 0 to 9). The farthest wins;
// level at the front is a photo finish and nobody wins. A runner who wins w of the 400 equally likely outcomes pays 384 / w (12.80x Turtle, 3.20x Fox, 1.92x Falcon), so every choice returns 96.0000%, exact over the 400
// outcomes (tools/simulate-trackpick.mjs). Shared with the player-favored Boost (js/games/trackpick-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { OUTCOMES, RUNNERS, NAMES, SIZES, COUNTS, PAYS, raceOf, returnFor } from './trackpick-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountTrack(root, ctx, { pays: PAYS, title: 'Track Pick', pct: 96 });
}

/** Shared by Track Pick (96%) and its Boost (102%): the same race, bigger pays for each runner. */
export function mountTrack(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const runners = Array.from({ length: RUNNERS }, (_, k) => h('button', { class: 'trk-runner', 'data-runner': String(k), 'aria-label': `${NAMES[k]}, wheel of ${SIZES[k]}, wins ${COUNTS[k]} of 400, pays ${fmtX(pays[k])}`, disabled: true, onclick: () => pick(k) },
    h('span', { class: 'trk-name', text: NAMES[k] }), h('b', { text: fmtX(pays[k]) }), h('small', { text: `0 to ${SIZES[k] - 1} steps` })));
  const marks = Array.from({ length: RUNNERS }, (_, k) => h('i', { class: 'trk-mark', 'data-runner': String(k), 'aria-hidden': 'true' }));
  const dist = Array.from({ length: RUNNERS }, () => h('em', { class: 'trk-dist', text: '' }));
  const lanes = runners.map((r, k) => h('div', { class: 'trk-lane' }, r, h('div', { class: 'trk-track', 'aria-hidden': 'true' }, marks[k]), dist[k]));
  const board = h('div', { class: 'trk-board', role: 'group', 'aria-label': 'Three runners on a ten-step track' }, lanes);
  const place = (k, steps) => { marks[k].style.left = `calc(${steps} * (100% - 34px) / 9)`; }; // 34 px is the figure's width
  marks.forEach((_, k) => place(k, 0));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose the runner.' });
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
    runners.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { marks.forEach((_, k) => { place(k, 0); marks[k].classList.remove('lead'); dist[k].textContent = ''; }); runners.forEach((c) => c.classList.remove('picked', 'won', 'lost')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'pick', 'winner', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(OUTCOMES) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.outcome = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The runners are at the start. Choose the one you think will win.';
    sfx('click');
    paint();
  }

  async function pick(k) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const r = raceOf(n);
    runners[k].classList.add('picked');
    board.dataset.pick = String(k);
    const ret = returnFor(stake, n, k, pays);
    owe(ret);
    for (let i = 0; i < RUNNERS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 450, () => !dead);
      if (dead) return;
      place(i, r.d[i]);
      dist[i].textContent = String(r.d[i]);
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 350, () => !dead);
    if (dead) return;
    const win = r.winner === k;
    r.d.forEach((x, i) => { if (x === r.top) marks[i].classList.add('lead'); });
    owed.pay();
    board.classList.add('done');
    board.dataset.winner = String(r.winner);
    board.dataset.win = win ? '1' : '0';
    runners[k].classList.add(win ? 'won' : 'lost');
    const result = r.winner < 0 ? 'A photo finish: nobody wins' : `${NAMES[r.winner]} wins`;
    board.setAttribute('aria-label', `${result}. You chose ${NAMES[k]}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[k]) : 'No prize';
    const line = `${r.d.map((x, i) => `${NAMES[i]} ${x}`).join(', ')}. ${result}${win ? ', your runner' : ''}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(k === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(k === 0 ? 90 : 50);
      if (k === 0) winBanner('THE TURTLE WINS', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: NAMES[k] }), h('td', { text: `${c} of 400` }), h('td', { text: fmtX(pays[k]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three runners race down a ten-step track. Each spins its own wheel for its distance: Turtle 0 to 4 steps, Fox 0 to 7 and Falcon 0 to 9, all equally likely. The farthest runner wins. If the two farthest are level it is a photo finish and nobody wins (50 of the 400 outcomes). You choose the winner before the race, and win if your runner takes it, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You choose' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every runner has exactly the same return: a runner who wins w of the 400 outcomes pays 384 divided by w.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever runner you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 400 equally likely outcomes. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose the winner: Falcon is the favorite at ${fmtX(pays[2])}, Turtle the long shot at ${fmtX(pays[0])}. A level front is a photo finish. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game trackpick' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the choice, the race's pay once it is made
      owed.close();
      round = null;
    },
  };
}
