// Four Doors: a prize is behind one of four doors. Pick a door, the host opens two empty ones, then stay or switch. Staying wins 1 time in 4 and pays 3.84x; switching wins 3 times in 4 and pays 1.28x:
// both return 96.0000%, exact over all 48 cases (tools/simulate-fourdoors.mjs). Shared with the player-favored Boost (js/games/fourdoors-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { CASES, PAYS, CHOICES, prizeOf, openedFor, playOut, returnFor } from './fourdoors-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountFour(root, ctx, { pays: PAYS, title: 'Four Doors', pct: 96 });
}

/** Shared by Four Doors (96%) and its Boost (102%): the same doors, bigger pays for each choice. */
export function mountFour(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the reveal)
  let dead = false;
  let phase = 'idle'; // idle | pick | choose
  let round = null; // { stake, n, pick, opened }
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const doors = [0, 1, 2, 3].map((i) => h('button', { class: 'fdr-door', 'data-door': String(i), 'aria-label': `Door ${i + 1}`, disabled: true, onclick: () => pickDoor(i) }, h('b', { text: String(i + 1) }), h('small', { text: 'closed' })));
  const board = h('div', { class: 'fdr-board', role: 'group', 'aria-label': 'Four doors, one hides the prize' }, h('div', { class: 'fdr-row' }, doors));
  const stayBtn = h('button', { class: 'btn btn-primary fdr-choice', 'data-choice': '0', text: 'Stay', disabled: true, onclick: () => choose(0) });
  const switchBtn = h('button', { class: 'btn btn-primary fdr-choice', 'data-choice': '1', text: 'Switch', disabled: true, onclick: () => choose(1) });
  const choiceRow = h('div', { class: 'fdr-choices' }, stayBtn, switchBtn);
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then pick a door.' });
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
    doors.forEach((d) => (d.disabled = phase !== 'pick'));
    stayBtn.disabled = phase !== 'choose';
    switchBtn.disabled = phase !== 'choose';
  }
  const resetDoors = () => doors.forEach((d) => { d.className = 'fdr-door'; d.querySelector('small').textContent = 'closed'; });
  const reveal = (door, label, cls) => { doors[door].classList.add(cls); doors[door].querySelector('small').textContent = label; };

  async function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['case', 'pick', 'opened', 'choice', 'prize', 'final', 'win'].forEach((k) => delete board.dataset[k]);
    resetDoors();
    round = { stake: bet, n: randInt(CASES), pick: -1, opened: [] };
    owe(round.stake); // leaving before Stay or Switch gives the stake back (both are worth the same whatever opens)
    board.dataset.case = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The prize is hidden. Pick a door.';
    sfx('click');
    paint();
  }

  async function pickDoor(i) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    round.pick = i;
    paint();
    reveal(i, 'your pick', 'picked');
    sfx('click');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 450, () => !dead);
    if (dead) return;
    round.opened = openedFor(round.n, i);
    round.opened.forEach((d) => reveal(d, 'empty', 'opened'));
    board.dataset.pick = String(i);
    board.dataset.opened = round.opened.join(',');
    sfx('card');
    const other = [0, 1, 2, 3].find((d) => d !== i && !round.opened.includes(d));
    message.textContent = `Doors ${round.opened.map((d) => d + 1).join(' and ')} are empty. Stay on ${i + 1} (${fmtX(pays[0])}) or switch to ${other + 1} (${fmtX(pays[1])})?`;
    phase = 'choose';
    paint();
  }

  async function choose(choice) {
    if (phase !== 'choose' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n, pick } = round;
    const r = playOut(n, pick, choice);
    const ret = returnFor(stake, n, pick, choice, pays);
    owe(ret); // chosen: leaving now pays what the door holds
    board.dataset.choice = String(choice);
    reveal(r.finalDoor, choice === 1 ? 'you switched' : 'you stayed', 'final');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 500, () => !dead);
    if (dead) return;
    const prize = prizeOf(n);
    doors.forEach((d, i) => { if (i === prize) { d.classList.add('prize'); d.querySelector('small').textContent = 'prize'; } });
    owed.pay();
    board.classList.add('done');
    board.dataset.prize = String(prize);
    board.dataset.final = String(r.finalDoor);
    board.dataset.win = r.win ? '1' : '0';
    board.setAttribute('aria-label', `Prize behind door ${prize + 1}. You ${choice === 1 ? 'switched' : 'stayed'} on door ${r.finalDoor + 1}: ${r.win ? 'a win' : 'no win'}.`);
    const payText = r.win ? 'Pays ' + fmtX(pays[choice]) : 'No prize';
    const line = `The prize was behind door ${prize + 1}`;
    if (!r.win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(50);
      if (choice === 0) winBanner('YOU STAYED AND WON', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const wins = ['1 in 4 (12 of 48 cases)', '3 in 4 (36 of 48 cases)'];
    const rows = CHOICES.map((c, i) => h('tr', {}, h('td', { text: c }), h('td', { text: wins[i] }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The prize is behind one of four doors, all 48 cases (prize door, your pick and the host choice among three empty doors) equally likely. You pick a door and the host opens two empty ones, never your pick and never the prize. Then you stay or switch to the last closed door. A win pays a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Choice' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Staying wins less often and pays more; switching wins three times as often and pays a third as much. Both choices have exactly the same return.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% for both choices: on average ₿${pct} comes back for every ₿100 wagered, exact over all 48 equally likely cases. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Pick a door; the host opens two empty ones. Stay pays ${fmtX(pays[0])}, switch pays ${fmtX(pays[1])}: a ${pct}% return either way. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game fourdoors' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      choiceRow,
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
