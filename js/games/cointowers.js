// Coin Towers: six coins are dropped one at a time onto six piles, then the towers play Bulgarian solitaire: one coin comes off every pile and the coins taken make a new pile, round after round,
// until the staircase 3-2-1 appears. The number of rounds it takes pays; a long wait or a very quick finish are rare. Return 96.0000%, exact over all 46,656 drops
// (tools/simulate-cointowers.mjs). Shared with the player-favored Boost (js/games/cointowers-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { COINS, PILES, DROPS, COUNTS, PAYS, WILD_PAYS, towersOf, play, returnFor } from './cointowers-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/cointowers.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const MAX_H = COINS;

export function mount(root, ctx) {
  return mountTowers(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Coin Towers', pct: 96 });
}

/** Shared by Coin Towers (96%) and its Boost (102%): the same towers and rounds, bigger pays for the rarest counts. */
export function mountTowers(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.cointowers.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const cols = Array.from({ length: PILES }, (_, i) => h('div', { class: 'cot-col', 'data-i': String(i), 'aria-hidden': 'true' }));
  const trail = h('div', { class: 'cot-trail', 'aria-hidden': 'true', text: 'Towers: –' });
  const counter = h('div', { class: 'cot-count', 'aria-hidden': 'true', text: 'Rounds: –' });
  const board = h('div', { class: 'cot-board', role: 'img', 'aria-label': 'Six piles, not dropped yet' }, h('div', { class: 'cot-cols' }, cols), trail, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then drop six coins. The rounds it takes to reach 3-2-1 pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cot-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cot-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Show a list of pile sizes (one per column, 0 = empty); `fresh` is the column of the pile made this round, if any. */
  function draw(sizes, fresh = -1) {
    cols.forEach((c, i) => {
      const n = sizes[i] || 0;
      c.replaceChildren(...Array.from({ length: n }, () => h('i', { class: 'cot-coin' })));
      c.className = 'cot-col' + (i === fresh ? ' fresh' : '');
      c.dataset.n = String(n);
    });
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
    message.textContent = 'Dropping coins…';
    board.classList.remove('done', 'idle');
    board.setAttribute('aria-label', 'Dropping six coins');
    ['drop', 'rounds', 'trace'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Rounds: –';
    trail.textContent = 'Towers: –';
    const drop = Array.from({ length: COINS }, () => randInt(PILES));
    const { states, rounds } = play(drop);
    const pays = tables();
    const ret = returnFor(stake, drop, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const sizes = new Array(PILES).fill(0);
    draw(sizes);
    for (const [i, p] of drop.entries()) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 260, () => !dead);
      if (dead) return;
      sizes[p]++;
      draw(sizes);
      if (!reducedMotion() && !store.turboOn()) sfx('coin'); // one per landing; in a blur the result's effect plays alone
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 400, () => !dead);
    if (dead) return;
    draw(states[0]);
    trail.textContent = `Towers: ${states[0].join('-')}`;
    for (let k = 1; k < states.length; k++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 90 : 650, () => !dead);
      if (dead) return;
      const st = states[k];
      const made = states[k - 1].length;
      draw(st, st.indexOf(made));
      trail.textContent = `Round ${k}: ${st.join('-')}`;
      counter.textContent = `Rounds: ${k}`;
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 260, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.drop = drop.join('');
    board.dataset.rounds = String(rounds);
    board.dataset.trace = states.map((st) => st.join('')).join('|');
    board.setAttribute('aria-label', `Six coins dropped on piles ${drop.map((p) => p + 1).join(', ')}: towers ${states[0].join('-')}. ${rounds} round${rounds === 1 ? '' : 's'} of Bulgarian solitaire to reach 3-2-1.`);
    counter.textContent = `Rounds: ${rounds}`;
    const pay = pays[rounds];
    const line = rounds === 0 ? 'Already 3-2-1' : `3-2-1 after ${rounds} round${rounds === 1 ? '' : 's'}`;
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
      const top = rounds === 1 || rounds === 4 || rounds === 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (rounds === 4 || rounds === 1) winBanner('STAIRCASE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, r) => h('tr', {}, h('td', { text: r === 0 ? '0 (already 3-2-1)' : String(r) }), h('td', { text: fmtX(calmPays[r]) }), h('td', { text: wildPays[r] === 0 ? 'Nothing' : fmtX(wildPays[r]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${DROPS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six coins are dropped one at a time, each onto one of six piles in a row, each pile with equal chance: all 46,656 drops are equally likely. The towers then play Bulgarian solitaire: take one coin from every pile, and the coins taken make a new pile; repeat. Six coins always end as the staircase 3-2-1 within 6 rounds, and it stays there. The number of rounds it takes pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Rounds' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Drops' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when it takes 6 rounds.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 46,656 equally likely drops. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six coins dropped on six piles, then Bulgarian solitaire to 3-2-1; the number of rounds pays. ${risk === 'wild' ? 'Wild: 6 rounds pays nothing, 3-2-1 after 4 rounds pays ' + fmtX(tables()[4]) + '.' : 'Calm: 6 rounds pays ' + fmtX(tables()[6]) + ', 4 rounds pays ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  // before the first play: one sample coin on each of the six piles, dimmed (idle) and labelled not dropped yet; the deal's draw replaces them
  draw([1, 1, 1, 1, 1, 1]);
  board.classList.add('idle');
  paint();
  root.append(
    h('section', { class: 'game cointowers' },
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
