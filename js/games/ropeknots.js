// Rope Knots: seven ropes in a bag, 14 ends. The ends are tied together in pairs at random, one knot at a time; tied end to end, the ropes close into loops. The game then names each loop and
// the number of loops pays; seven loops (every rope tied to itself) is a 1-in-135,135 jackpot. Return 96.0000%, exact over all 135,135 pairings (tools/simulate-ropeknots.mjs). Shared with
// the player-favored Boost (js/games/ropeknots-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { ROPES, ENDS, PAIRINGS, RADIX, COUNTS, PAYS, WILD_PAYS, pairingOf, loopsOf, returnFor } from './ropeknots-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/ropeknots.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const ROPE_COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95', '#d99ad8', '#ffb98a', '#9fe0d9'];
const endName = (e) => `${(e >> 1) + 1}${e % 2 ? 'b' : 'a'}`;

export function mount(root, ctx) {
  return mountKnots(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Rope Knots', pct: 96 });
}

/** Shared by Rope Knots (96%) and its Boost (102%): the same ropes and knots, bigger pays for the most loops. */
export function mountKnots(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.ropeknots.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const ropes = Array.from({ length: ROPES }, (_, i) => h('div', { class: 'rkn-rope', 'data-rope': String(i + 1), 'aria-hidden': 'true', style: `--rope:${ROPE_COLORS[i]}`, text: String(i + 1) }));
  const knots = Array.from({ length: ROPES }, (_, i) => h('div', { class: 'rkn-knot', 'data-i': String(i), 'aria-hidden': 'true', text: `Knot ${i + 1}` }));
  const loopsEl = h('div', { class: 'rkn-loops', 'aria-hidden': 'true' });
  const status = h('div', { class: 'rkn-status', 'aria-hidden': 'true', text: 'Knots: –' });
  const counter = h('div', { class: 'rkn-count', 'aria-hidden': 'true', text: 'Loops: –' });
  const board = h('div', { class: 'rkn-board', role: 'img', 'aria-label': 'Seven ropes in a bag, not tied yet' },
    h('div', { class: 'rkn-ropes' }, ropes), h('div', { class: 'rkn-knots' }, knots), status, loopsEl, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then tie the ropes. The number of loops pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rkn-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rkn-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearBoard = () => {
    knots.forEach((k, i) => { k.className = 'rkn-knot'; k.textContent = `Knot ${i + 1}`; delete k.dataset.tie; k.style.removeProperty('--ra'); k.style.removeProperty('--rb'); });
    loopsEl.replaceChildren();
    status.textContent = 'Knots: –';
    counter.textContent = 'Loops: –';
  };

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
    message.textContent = 'Tying knots…';
    board.classList.remove('done');
    ['choices', 'ties', 'loops'].forEach((k) => delete board.dataset[k]);
    clearBoard();
    const choices = RADIX.map((r) => randInt(r));
    const pair = pairingOf(choices);
    const { ties, loops } = loopsOf(pair);
    const pays = tables();
    const ret = returnFor(stake, choices, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < ties.length; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 70 : 520, () => !dead);
      if (dead) return;
      knots.forEach((k) => k.classList.remove('now'));
      const [a, b] = ties[i];
      knots[i].classList.add('now', 'tied');
      knots[i].textContent = `${endName(a)} – ${endName(b)}`;
      knots[i].dataset.tie = `${a}-${b}`;
      // the knot wears the two rope colors it joins (css/knotskin.css tints the rendered knot with them)
      knots[i].style.setProperty('--ra', ROPE_COLORS[a >> 1]);
      knots[i].style.setProperty('--rb', ROPE_COLORS[b >> 1]);
      status.textContent = `Tie ${endName(a)} to ${endName(b)}`;
      sfx('click');
    }
    knots.forEach((k) => k.classList.remove('now'));
    status.textContent = 'All tied';
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 300, () => !dead);
    if (dead) return;
    loops.forEach((lp, i) => {
      loopsEl.append(h('span', { class: 'rkn-loop', 'data-loop': lp.map((r) => r + 1).join(''), style: `--rope:${ROPE_COLORS[i % ROPE_COLORS.length]}`, text: `Loop ${i + 1}: ${lp.map((r) => r + 1).join(' › ')}` }));
    });
    const turned = loops.length;
    counter.textContent = `Loops: ${turned}`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 260, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.choices = choices.join(',');
    board.dataset.ties = ties.map(([x, y]) => `${x}-${y}`).join(' ');
    board.dataset.loops = String(turned);
    board.setAttribute('aria-label', `Seven ropes tied end to end in ${turned} loop${turned === 1 ? '' : 's'}: ${loops.map((lp) => lp.map((r) => r + 1).join(' ')).join('; ')}.`);
    const band = turned;
    const pay = pays[band];
    const line = turned === 7 ? 'Seven loops: every rope tied to itself' : `${turned} loop${turned === 1 ? '' : 's'}`;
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
      const top = turned >= 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (turned === 7) winBanner('SEVEN LOOPS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, t) => (t === 0 ? null : h('tr', {}, h('td', { text: String(t) }), h('td', { text: fmtX(calmPays[t]) }), h('td', { text: wildPays[t] === 0 ? 'Nothing' : fmtX(wildPays[t]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${PAIRINGS.toLocaleString('en-US')}` })))).filter(Boolean);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven ropes lie in a bag, each with two ends, 14 ends in all. The ends are tied together in pairs at random: all 135,135 ways to pair the 14 ends are equally likely. Tied end to end, the ropes close into loops (a rope tied to its own other end is a loop on its own). The number of loops pays, as a multiple of your stake with the stake back inside it. One loop is the commonest result; seven loops, every rope tied to itself, happens once in 135,135.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Loops' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Pairings' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for 1 or 2 loops.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 135,135 equally likely sets of lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven ropes, 14 ends tied in random pairs; the number of loops pays. ${risk === 'wild' ? 'Wild: 1 or 2 loops pay nothing, 7 loops pay ' + fmtX(tables()[7]) + '.' : 'Calm: 1 loop pays ' + fmtX(tables()[1]) + ', 7 loops pay ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  clearBoard();
  paint();
  root.append(
    h('section', { class: 'game ropeknots' },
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
