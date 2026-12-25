// Balloon Pump: a balloon pops on one of 24 pumps, all equally likely. Press Deal, choose how many pumps to go for (6, 12, 16, 18, 20 or 22), and the balloon is pumped: if it is still whole after your number of
// pumps you win, and the further you go the more it pays. Every target returns 96.0000%, exact over the 24 cases (tools/simulate-balloonpump.mjs). Shared with the player-favored Boost
// (js/games/balloonpump-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { POPS, TARGETS, PAYS, wins, returnFor } from './balloonpump-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountPump(root, ctx, { pays: PAYS, title: 'Balloon Pump', pct: 96 });
}

/** Shared by Balloon Pump (96%) and its Boost (102%): the same balloon, bigger pays for each target. */
export function mountPump(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | choose | wait
  let round = null; // { stake, pop }
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const balloon = h('div', { class: 'blp-balloon', 'aria-hidden': 'true' }, h('b', { text: '0' }));
  const counter = h('div', { class: 'blp-count', 'aria-hidden': 'true', text: 'Pumps: 0' });
  const targets = TARGETS.map((k, i) => h('button', { class: 'blp-target', 'data-target': String(i), 'aria-label': `Go for ${k} pumps, wins ${POPS - k} in 24, pays ${fmtX(pays[i])}`, disabled: true, onclick: () => choose(i) }, h('b', { text: String(k) }), h('small', { text: fmtX(pays[i]) })));
  const board = h('div', { class: 'blp-board', role: 'group', 'aria-label': 'A balloon and six pump targets' }, h('div', { class: 'blp-stage' }, balloon), counter, h('div', { class: 'blp-targets' }, targets));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose how many pumps to go for.' });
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
    targets.forEach((c) => (c.disabled = phase !== 'choose'));
  }
  const setPumps = (n) => {
    board.classList.toggle('stroke', n % 2 === 1); // the drawn pump's handle goes down and up (css/balloonpump.css)
    counter.textContent = `Pumps: ${n}`;
    balloon.querySelector('b').textContent = String(n);
    balloon.style.setProperty('--size', String(0.35 + 0.65 * (n / POPS)));
  };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['pop', 'target', 'pumps', 'win'].forEach((k) => delete board.dataset[k]);
    balloon.className = 'blp-balloon';
    targets.forEach((c) => c.classList.remove('picked', 'won', 'lost'));
    setPumps(0);
    round = { stake: bet, pop: 1 + randInt(POPS) };
    owe(round.stake); // nothing is shown until a target is picked: leaving gives the stake back
    board.dataset.pop = String(round.pop);
    phase = 'choose';
    message.className = 'dice-message';
    message.textContent = 'The balloon will pop on one of 24 pumps. Choose how many pumps to go for.';
    sfx('click');
    paint();
  }

  async function choose(t) {
    if (phase !== 'choose' || dead) return;
    phase = 'wait';
    paint();
    const { stake, pop } = round;
    const ret = returnFor(stake, pop, t, pays);
    owe(ret); // the target is picked: leaving now pays what the balloon does
    const k = TARGETS[t];
    targets[t].classList.add('picked');
    const last = Math.min(pop, k);
    for (let n = 1; n <= last; n++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 12 : 55, () => !dead);
      if (dead) return;
      setPumps(n);
      if (n % 4 === 0) sfx('click');
    }
    board.classList.remove('stroke');
    const win = wins(pop, t);
    if (!win) { balloon.classList.add('popped'); balloon.querySelector('b').textContent = 'POP'; counter.textContent = `Popped on pump ${pop}`; sfx('click'); }
    else { balloon.classList.add('whole'); counter.textContent = `Whole after ${k} pumps (it would have popped on ${pop})`; }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 60 : 350, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.target = String(k);
    board.dataset.pumps = String(last);
    board.dataset.win = win ? '1' : '0';
    targets[t].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The balloon popped on pump ${pop}. You went for ${k}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[t]) : 'No prize';
    const line = win ? `The balloon stayed whole for ${k} pumps` : `The balloon popped on pump ${pop}, before ${k}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(t >= 4 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(t >= 4 ? 90 : 50);
      if (t === TARGETS.length - 1) winBanner('SAFE TO 22 PUMPS', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = TARGETS.map((k, i) => h('tr', {}, h('td', { text: `${k} pumps` }), h('td', { text: `${POPS - k} in 24` }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The balloon pops on one of 24 pumps, each equally likely. You choose how many pumps to go for. If the balloon is still whole after that many pumps you win, and the pay is a multiple of your stake with the stake back inside it. The further you go, the less often it holds and the more it pays.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You go for' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every target has exactly the same return: a target of k pumps wins in 24 minus k of the 24 cases and pays 23.04 divided by that.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever target you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 24 equally likely pops. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose how many pumps to go for: 6 pays ${fmtX(pays[0])}, 22 pays ${fmtX(pays[5])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game balloonpump' + (pct > 96 ? ' is-boost' : '') },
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
      // the stake back before the choice, the drawn pay once it is made
      owed.close();
      round = null;
    },
  };
}
