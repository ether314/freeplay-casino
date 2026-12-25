// Card Pair Draw: five cards are drawn, one at a time, and the roll is paid by the hand.
// The hand pays; the pairs are lit gold. Return 96.0000%, exact over all 792 rolls (tools/simulate-cardpair.mjs). Shared with the player-favored Boost
// (js/games/cardpair-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { DICE, HANDS_TOTAL as ROLLS, HANDS, COUNTS, PAYS, WILD_PAYS, handOf, scoringAt, rollOf, returnFor, rankOf, colorOf } from './cardpair-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountPair(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Card Pair Draw', pct: 96 });
}

/** Shared by Card Pair Draw (96%) and its Boost (102%): the same dice, bigger pays for the better hands. */
export function mountPair(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.cardpair.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const SUITS = ['♦', '♣'];
  const tiles = Array.from({ length: DICE }, (_, i) => h('div', { class: 'cpd-die empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('b', { text: '' }), h('small', { text: '' })));
  const handEl = h('div', { class: 'cpd-hand', 'aria-hidden': 'true', text: 'Hand: –' });
  const board = h('div', { class: 'cpd-board', role: 'img', 'aria-label': 'Five cards, not drawn yet' }, h('div', { class: 'cpd-row' }, tiles), handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw five cards. Pairs and a single color pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cpd-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cpd-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function show(i, face) {
    const t = tiles[i];
    t.className = 'cpd-die f' + colorOf(face);
    t.querySelector('b').textContent = String(rankOf(face));
    t.querySelector('small').textContent = SUITS[colorOf(face)];
    t.dataset.face = String(face);
  }
  const clearDice = () => { tiles.forEach((t) => { t.className = 'cpd-die empty'; t.querySelector('b').textContent = ''; t.querySelector('small').textContent = ''; delete t.dataset.face; }); handEl.textContent = 'Hand: –'; };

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
    message.textContent = 'Rolling…';
    board.classList.remove('done');
    ['roll', 'faces', 'hand', 'lit'].forEach((k) => delete board.dataset[k]);
    clearDice();
    const picks = [];
    while (picks.length < DICE) { const c = randInt(12); if (!picks.includes(c)) picks.push(c); }
    const id = picks.reduce((m, c) => m | (1 << c), 0);
    const dice = rollOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < DICE; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 300, () => !dead);
      if (dead) return;
      show(i, dice[i]);
      if (!reducedMotion() && !store.turboOn()) sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 320, () => !dead);
    if (dead) return;
    const hand = handOf(dice);
    const lit = scoringAt(dice);
    for (const i of lit) tiles[i].classList.add('scoring');
    handEl.textContent = `Hand: ${HANDS[hand]}`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 260, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.roll = String(id);
    board.dataset.faces = dice.join('');
    board.dataset.hand = String(hand);
    board.dataset.lit = lit.join(',');
    board.setAttribute('aria-label', `Dice ${dice.join(', ')}: ${HANDS[hand]}.`);
    const band = hand;
    const pay = pays[band];
    const line = HANDS[hand];
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = hand <= 1;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 0) winBanner('ALL ONE COLOR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${ROLLS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five cards are drawn: all 792 rolls are equally likely. Twelve cards (the numbers 1 to 6, each as a red diamond and a black club) are shuffled and five are drawn: all 792 hands are equally likely. The hand pays, as a multiple of your stake with the stake back inside it: all five of one color, two pairs, no pair, or one pair. The pairs, or all five cards for one color, are lit.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Hand' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rolls' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for one pair.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 792 equally likely rolls. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five cards drawn from twelve, and the hand pays. ${risk === 'wild' ? 'Wild: one pair pays nothing, two pairs pay ' + fmtX(tables()[1]) + '.' : 'Calm: one pair pays ' + fmtX(tables()[3]) + ', two pairs pay ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game cardpair' + (pct > 96 ? ' is-boost' : '') },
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
