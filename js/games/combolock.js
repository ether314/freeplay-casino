// Combo Lock: three dials, each set to a digit 0 to 4 (the player's guess). Press Deal and a secret code is picked; the dials open one by one and each that matches the secret counts. One match pays 1.25x, two 2x and
// all three 36x on Calm (96.0000%, exact over the 125 codes for every guess: tools/simulate-combolock.mjs); the player can pick Wild, which pays nothing for one match. Shared with the player-favored Boost
// (js/games/combolock-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DIALS, DIGITS, CODES, HANDS, COUNTS, PAYS, WILD_PAYS, codeOf, matchesAt, handOf, returnFor } from './combolock-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountLock(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Combo Lock', pct: 96 });
}

/** Shared by Combo Lock (96%) and its Boost (102%): the same lock, bigger pays for the better matches. */
export function mountLock(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.combolock.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const guess = [1, 2, 3];
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const digitEls = guess.map((g, i) => h('output', { class: 'clk-digit', 'data-i': String(i), 'aria-label': `Dial ${i + 1}`, text: String(g) }));
  const stepBtn = (i, d) => h('button', { class: 'clk-step', 'data-i': String(i), 'data-d': String(d), 'aria-label': `Dial ${i + 1} ${d > 0 ? 'up' : 'down'}`, text: d > 0 ? '▲' : '▼', onclick: () => step(i, d) });
  const ups = guess.map((_, i) => stepBtn(i, 1));
  const downs = guess.map((_, i) => stepBtn(i, -1));
  const dials = guess.map((_, i) => h('div', { class: 'clk-dial' }, ups[i], digitEls[i], downs[i]));
  const secretEls = guess.map((_, i) => h('output', { class: 'clk-secret', 'data-i': String(i), 'aria-label': `Secret dial ${i + 1}`, text: '?' }));
  const secretRow = h('div', { class: 'clk-secrets' }, h('span', { class: 'clk-lab', text: 'Secret' }), secretEls);
  const handEl = h('div', { class: 'clk-hand', 'aria-live': 'polite', text: 'Set the dials, then Deal.' });
  const board = h('div', { class: 'clk-board', role: 'group', 'aria-label': 'A lock with three dials' }, h('div', { class: 'clk-row' }, dials), secretRow, handEl);
  const message = h('div', { class: 'dice-message', text: 'Set the three dials to your guess, then press Deal. Each dial that matches the secret code counts.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'clk-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'clk-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function step(i, d) {
    if (busy) return;
    guess[i] = (guess[i] + d + DIGITS) % DIGITS;
    digitEls[i].textContent = String(guess[i]);
    digitEls[i].classList.remove('hit', 'miss');
    secretEls.forEach((e) => { e.textContent = '?'; e.classList.remove('hit', 'miss'); });
    sfx('click');
  }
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
    [...ups, ...downs].forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const pays = tables();
    paint();
    message.className = 'dice-message';
    message.textContent = 'Opening the dials…';
    board.classList.remove('done');
    ['code', 'guess', 'hand', 'hits'].forEach((k) => delete board.dataset[k]);
    digitEls.forEach((e) => e.classList.remove('hit', 'miss'));
    secretEls.forEach((e) => { e.textContent = '?'; e.classList.remove('hit', 'miss'); });
    handEl.textContent = 'Opening…';
    const id = randInt(CODES);
    const secret = codeOf(id);
    const mine = guess.slice();
    const ret = returnFor(stake, mine, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < DIALS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 400, () => !dead);
      if (dead) return;
      secretEls[i].textContent = String(secret[i]);
      secretEls[i].classList.add(secret[i] === mine[i] ? 'hit' : 'miss');
      digitEls[i].classList.add(secret[i] === mine[i] ? 'hit' : 'miss');
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 300, () => !dead);
    if (dead) return;
    const hits = matchesAt(mine, secret);
    const hand = handOf(mine, secret);
    owed.pay();
    board.classList.add('done');
    board.dataset.code = String(id);
    board.dataset.guess = mine.join('');
    board.dataset.hand = String(hand);
    board.dataset.hits = hits.join(',');
    handEl.textContent = `Lock: ${HANDS[hand]}`;
    board.setAttribute('aria-label', `Your guess ${mine.join(' ')}, the secret ${secret.join(' ')}: ${HANDS[hand]}.`);
    const pay = pays[hand];
    const line = `Secret ${secret.join(' ')}: ${HANDS[hand].toLowerCase()} match`;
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
      const top = hand >= 2;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 3) winBanner('THE LOCK OPENS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: calmPays[i] === 0 ? 'Nothing' : fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i]} of ${CODES}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The lock has three dials, each a digit from 0 to 4. You set a guess for each dial. Deal picks a secret code, one of 125 equally likely, and opens the dials. Each dial that shows your digit counts, and the matches pay as a multiple of your stake with the stake back inside it. Whatever you guess, the chances are the same.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Matching' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Codes' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for one matching dial.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whatever you guess: on average ₿${pct} comes back for every ₿100 wagered, exact over all 125 equally likely codes. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Set your guess, then Deal. ${risk === 'wild' ? 'Wild: one match pays nothing, two pay ' + fmtX(tables()[2]) + ', all three ' + fmtX(tables()[3]) + '.' : 'Calm: one match pays ' + fmtX(tables()[1]) + ', two ' + fmtX(tables()[2]) + ', all three ' + fmtX(tables()[3]) + '.'} A ${pct}% return either way. Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game combolock' + (pct > 96 ? ' is-boost' : '') },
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
