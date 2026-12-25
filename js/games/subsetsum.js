// Subset Sum: six numbers 1 to 9 are drawn at random and the target is 10. Every subset of the tiles whose numbers add to exactly 10 is a hit and gets a chip. The number of hits
// (0 to 15) pays by band; many hits are rare and pay most. Return 96.0000%, exact over all 531,441 draws (tools/simulate-subsetsum.mjs). Shared with the player-favored Boost
// (js/games/subsetsum-boost.js). The player picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { NUMBERS, TARGET, DRAWS, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, hits, bandOf, returnFor } from './subsetsum-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/subsetsum.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const TONES = ['#ffd777', '#e8a86a', '#7fe0a8', '#86bdff', '#c9a3ff', '#ff8b95', '#ffb98a', '#9ad3d8', '#d7e87a']; // one tone per number

export function mount(root, ctx) {
  return mountSubset(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Subset Sum', pct: 96 });
}

/** Shared by Subset Sum (96%) and its Boost (102%): the same numbers and rule, bigger pays for many hits. */
export function mountSubset(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.subsetsum.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: NUMBERS }, () => h('div', { class: 'sb-tile empty', 'aria-hidden': 'true' }));
  const hitsEl = h('div', { class: 'sb-hits', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'sb-count', 'aria-hidden': 'true', text: `Target ${TARGET}: –` });
  const board = h('div', { class: 'sb-board', role: 'img', 'aria-label': 'Six numbers, not dealt yet' }, h('div', { class: 'sb-row' }, tiles), h('div', { class: 'sb-target', text: `Subsets that add to ${TARGET}` }), hitsEl, counter);
  const message = h('div', { class: 'dice-message', text: `Set your stake, then deal six numbers. Subsets adding to ${TARGET} pay.` });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sb-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sb-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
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
    message.textContent = 'Dealing…';
    board.classList.remove('done');
    ['nums', 'hits'].forEach((k) => delete board.dataset[k]);
    tiles.forEach((t) => { t.className = 'sb-tile empty'; t.textContent = ''; t.style.background = ''; delete t.dataset.n; });
    hitsEl.replaceChildren();
    counter.textContent = `Target ${TARGET}: –`;
    const nums = Array.from({ length: NUMBERS }, () => 1 + randInt(9));
    const pays = tables();
    const ret = returnFor(stake, nums, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < NUMBERS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 190);
      if (dead) return;
      tiles[i].className = 'sb-tile';
      tiles[i].style.background = TONES[nums[i] - 1];
      tiles[i].dataset.n = String(nums[i]);
      tiles[i].textContent = String(nums[i]);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 280);
    if (dead) return;
    const found = hits(nums);
    for (let k = 0; k < found.length; k++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 40 : 95);
      if (dead) return;
      hitsEl.append(h('span', { class: 'sb-hit', 'data-places': found[k].join('-'), text: found[k].map((i) => nums[i]).join('+') }));
      counter.textContent = `Target ${TARGET}: ${k + 1} hit${k === 0 ? '' : 's'}`;
      sfx('click');
    }
    if (!found.length) hitsEl.append(h('span', { class: 'sb-hit none', text: 'no subset adds to ' + TARGET }));
    const k = found.length;
    const band = bandOf(k);
    owed.pay();
    board.classList.add('done');
    board.dataset.nums = nums.join('');
    board.dataset.hits = found.map((p) => p.join('-')).join('|');
    board.setAttribute('aria-label', `Numbers ${nums.join(', ')}. ${k} subset${k === 1 ? '' : 's'} add to ${TARGET}.`);
    counter.textContent = `Target ${TARGET}: ${k} hit${k === 1 ? '' : 's'}`;
    const pay = pays[band];
    const line = `${k} subset${k === 1 ? '' : 's'} add to ${TARGET}`;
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
      const top = band >= 7;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 8) winBanner('SUBSET STORM', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${DRAWS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: `Six numbers, each from 1 to 9, are drawn on their own (all 531,441 draws equally likely, repeats allowed). The target is ${TARGET}. A subset is any choice of some of the six tiles; two equal numbers are two different tiles. Every subset whose numbers add to exactly ${TARGET} is a hit, and the number of hits, 0 to 15, pays by band, as a multiple of your stake with the stake back inside it.` }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Hits' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Draws' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for 0, 1 or 2 hits.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 531,441 equally likely draws. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six numbers; every subset that adds to ${TARGET} is a hit. ${risk === 'wild' ? 'Wild: 0 to 2 hits pay nothing, 10 or more pay ' + fmtX(tables()[8]) + '.' : 'Calm: 0 hits pay ' + fmtX(tables()[0]) + ', 10 or more ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game subsetsum' },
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
