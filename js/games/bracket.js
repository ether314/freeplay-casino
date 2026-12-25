// Bracket: eight teams, seeded 1 (strongest) to 8, are drawn into the eight slots of a knockout bracket. The round in which the two strongest seeds could meet
// decides the pay: round 1 (same first-round pair, 1 in 7) 3.12x, round 2 (same half, 2 in 7) 1x, the final (opposite halves, 4 in 7) 0.4x. Return 96.0000%,
// exact (tools/simulate-bracket.mjs). Shared with the player-favored Boost (js/games/bracket-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SLOTS, PAYS, WILD_PAYS, meetRound, returnFor } from './bracket-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const ROUND_NAME = { 1: 'round 1', 2: 'round 2', 3: 'the final' };
const WHO = { 1: '1 in 7', 2: '2 in 7', 3: '4 in 7' };
const SLOT_COUNT = { 1: 8, 2: 16, 3: 32 }; // of the 56 equally likely slot pairs, counted in tools/simulate-bracket.mjs

export function mount(root, ctx) {
  return mountBracket(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Bracket', pct: 96 });
}

/** Shared by Bracket (96%) and its Boost (102%): the same draw and rule, a bigger round-1 pay. */
export function mountBracket(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.bracket.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const slotEls = Array.from({ length: SLOTS }, () => h('div', { class: 'br-slot empty', 'aria-hidden': 'true' }, h('b', { text: '' })));
  // the three rounds drawn under the slots: round 1 joins pairs of slots, round 2 joins halves of four, round 3 joins all eight
  const bar = (round, span, start) => h('div', { class: 'br-bar', 'data-round': String(round), style: `grid-column:${start} / span ${span}` }, h('span', { text: round === 3 ? 'Final' : `R${round}` }));
  const rounds = h('div', { class: 'br-rounds', 'aria-hidden': 'true' },
    [0, 1, 2, 3].map((k) => bar(1, 2, k * 2 + 1)), [0, 1].map((k) => bar(2, 4, k * 4 + 1)), bar(3, 8, 1));
  const board = h('div', { class: 'br-board', role: 'img', 'aria-label': 'A knockout bracket with eight slots, not drawn yet' }, h('div', { class: 'br-slots' }, slotEls), rounds);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw the bracket. The earlier seeds 1 and 2 meet, the more it pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'br-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'br-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
  }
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
    riskBtns.forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing…';
    board.classList.remove('done');
    rounds.querySelectorAll('.br-bar').forEach((b) => b.classList.remove('meet'));
    slotEls.forEach((s) => { s.className = 'br-slot empty'; s.querySelector('b').textContent = ''; delete s.dataset.seed; });
    const order = shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < SLOTS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 60 : 150);
      if (dead) return;
      slotEls[i].className = 'br-slot' + (order[i] <= 2 ? ' top s' + order[i] : '');
      slotEls[i].dataset.seed = String(order[i]);
      slotEls[i].querySelector('b').textContent = String(order[i]);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const a = order.indexOf(1), b = order.indexOf(2);
    const round = meetRound(a, b);
    owed.pay();
    // light the one bar that joins the two strongest seeds: it is the round-th row, over the slots they share
    const bars = [...rounds.querySelectorAll(`.br-bar[data-round="${round}"]`)];
    const span = round === 1 ? 2 : round === 2 ? 4 : 8;
    bars[Math.floor(a / span)].classList.add('meet');
    board.classList.add('done');
    board.dataset.round = String(round);
    board.setAttribute('aria-label', `Bracket slots hold seeds ${order.join(', ')}. Seeds 1 and 2 meet in ${ROUND_NAME[round]}.`);
    const pay = pays[round];
    const line = `Seeds 1 and 2 meet in ${ROUND_NAME[round]}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(round === 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(round === 1 ? 90 : 50);
      if (round === 1) winBanner('EARLY CLASH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [1, 2, 3].map((r) => h('tr', {}, h('td', { text: { 1: 'Round 1 (same first-round pair)', 2: 'Round 2 (same half)', 3: 'The final (opposite halves)' }[r] }), h('td', { text: fmtX(calmPays[r]) }), h('td', { text: wildPays[r] === 0 ? 'Nothing' : fmtX(wildPays[r]) }), h('td', { text: `${WHO[r]} (${SLOT_COUNT[r]} of 56)` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Eight teams, seeded 1 (strongest) to 8, are drawn into the eight slots of a knockout bracket at random. Slots 1-2, 3-4, 5-6 and 7-8 play each other in round 1, the winners of each half of four meet in round 2, and the halves meet in the final. The two strongest teams, seeds 1 and 2, can only meet in one round, and the earlier it is, the more your bet pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Seeds 1 and 2 meet' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Chance' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'There are 56 equally likely pairs of slots for seeds 1 and 2 (8 slots times 7 left). Only where they sit matters; the other six teams are just along for the draw.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 56 equally likely slot pairs. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Eight teams drawn into a bracket. Seeds 1 and 2 meeting in round 1 pays ${fmtX(tables()[1])}, in round 2 ${fmtX(tables()[2])}, in the final ${tables()[3] === 0 ? 'nothing' : fmtX(tables()[3])}. A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game bracket' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
