// Bridge Hands: five cards are dealt from a 52-card deck, one at a time; only the suits matter. The game tallies the suits and names the shape (how the five cards split among the four
// suits: 2-2-1-0, 2-1-1-1, 3-1-1-0, 3-2-0-0, 4-1-0-0 or 5-0-0-0, a flush). The shape pays; a flush is rare. Return 96.0000%, exact over all 2,598,960 hands
// (tools/simulate-bridgehands.mjs). Shared with the player-favored Boost (js/games/bridgehands-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { HAND, HANDS, SUITS, RANKS, SHAPES, COUNTS, PAYS, WILD_PAYS, suitOf, rankOf, suitCounts, shapeOf, returnFor } from './bridgehands-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/bridgehands.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountHands(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Bridge Hands', pct: 96 });
}

/** Shared by Bridge Hands (96%) and its Boost (102%): the same deal, bigger pays for the rarest shapes. */
export function mountHands(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.bridgehands.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: HAND }, (_, i) => h('div', { class: 'bhd-card empty', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const tally = h('div', { class: 'bhd-tally', 'aria-hidden': 'true' }, SUITS.map((su, i) => h('span', { class: 'bhd-suit s' + i, 'data-suit': su, text: `${su} 0` })));
  const counter = h('div', { class: 'bhd-count', 'aria-hidden': 'true', text: 'Shape: –' });
  const board = h('div', { class: 'bhd-board', role: 'img', 'aria-label': 'Five cards, not dealt yet' }, h('div', { class: 'bhd-row' }, tiles), tally, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five cards. How they split among the suits pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'bhd-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'bhd-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setCard(i, card) {
    const t = tiles[i];
    const su = suitOf(card);
    t.className = 'bhd-card s' + su;
    t.replaceChildren(h('b', { text: RANKS[rankOf(card)] }), h('span', { text: SUITS[su] }));
    t.dataset.card = String(card);
  }
  const clearCards = () => { tiles.forEach((t) => { t.className = 'bhd-card empty'; t.textContent = ''; delete t.dataset.card; }); SUITS.forEach((su, i) => { tally.children[i].textContent = `${su} 0`; tally.children[i].classList.remove('lit'); }); };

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
    message.textContent = 'Dealing…';
    board.classList.remove('done');
    ['hand', 'shape'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Shape: –';
    clearCards();
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 0; i < HAND; i++) { const j = i + randInt(52 - i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const hand = deck.slice(0, HAND);
    const pays = tables();
    const ret = returnFor(stake, hand, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < HAND; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 320, () => !dead);
      if (dead) return;
      setCard(i, hand[i]);
      const n = suitCounts(hand.slice(0, i + 1));
      SUITS.forEach((su, k) => { tally.children[k].textContent = `${su} ${n[k]}`; });
      sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 300, () => !dead);
    if (dead) return;
    const shape = shapeOf(hand);
    const final = suitCounts(hand);
    SUITS.forEach((su, k) => { if (final[k] === Math.max(...final)) tally.children[k].classList.add('lit'); });
    counter.textContent = `Shape: ${shape}`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 240, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.hand = hand.join(',');
    board.dataset.shape = shape;
    board.setAttribute('aria-label', `Hand ${hand.map((c) => RANKS[rankOf(c)] + SUITS[suitOf(c)]).join(' ')}. Shape ${shape}.`);
    const idx = SHAPES.indexOf(shape);
    const pay = pays[idx];
    const line = idx === 5 ? `Shape ${shape}: a flush` : `Shape ${shape}`;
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
      const top = idx >= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (idx === 5) winBanner('FLUSH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = SHAPES.map((sh, i) => h('tr', {}, h('td', { text: i === 5 ? '5-0-0-0 (flush)' : sh }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${HANDS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five cards are dealt from a 52-card deck: all 2,598,960 hands are equally likely. Only the suits matter. The shape is how the five cards split among the four suits, from the longest suit down: 3-1-1-0 means three of one suit, one each of two others and none of the fourth. The shape pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Shape' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Hands' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for a 2-2-1-0 hand.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 2,598,960 equally likely hands. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five cards dealt; the suit shape pays. ${risk === 'wild' ? 'Wild: a 2-2-1-0 hand pays nothing, a 5-0-0-0 flush pays ' + fmtX(tables()[5]) + '.' : 'Calm: a 2-2-1-0 hand pays ' + fmtX(tables()[0]) + ', a 5-0-0-0 flush pays ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game bridgehands' },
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
